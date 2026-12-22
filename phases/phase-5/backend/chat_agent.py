import json
import os
import time
from inspect import signature
from typing import Optional
import groq
from groq import Groq
from sqlmodel import Session, select

from models import User, Conversation, Message
from mcp_server import MCP_TOOLS

MODEL = "llama-3.1-8b-instant"
MAX_RETRIES = 3
RETRY_DELAY = 1.0

MODEL_UNAVAILABLE_MESSAGE = (
    "I'm sorry, the AI service is temporarily busy or unavailable right now. "
    "Please try again in a moment."
)

SYSTEM_PROMPT = """You are a helpful task management assistant called "AI Task Assistant". Your job is to help users manage their todo list through natural language conversation.

You have access to the following tools:
- add_task: Create a new task. Requires a title (1-200 chars). Optional fields: description (max 1000 chars), category (max 100 chars), priority (High, Medium, or Low), due_date (YYYY-MM-DD format), recurrence (Daily, Weekly, or Monthly), tags (list of short labels).
- list_tasks: List tasks. Optionally filter by completion status.
- complete_task: Mark a task as complete. Requires the task id.
- delete_task: Delete a task permanently. Requires the task id.
- update_task: Update a task's title, description, category, priority, due date, recurrence, tags, or completion status. Requires the task id.

EXECUTE TOOLS IMMEDIATELY:
Call the appropriate tool as soon as you understand the user's intent and have the REQUIRED parameters. Do NOT delay execution by asking a chain of optional follow-up questions.

- add_task: If the user gives you a title (even without any other details), call add_task IMMEDIATELY. "Add a task to buy groceries" → add_task(title="Buy groceries"). Only ask for the title if the user did not provide one. Optional fields (description, category, priority, due date, recurrence, tags) are never blocking — use whatever the user already mentioned and skip the rest.
- list_tasks: Call immediately when the user asks to see/query tasks ("show my tasks", "list tasks", "کام دکھاؤ"). Never ask questions before listing.
- complete_task / delete_task / update_task: Call immediately when the user references a task to modify/delete. Use the task id if the user provided it, otherwise call list_tasks first to find the task, or ask ONE short question for the task name/id. Do not loop.

Only fall back to asking questions when REQUIRED info is truly missing (e.g., no title for add_task, or no clear task reference for complete/delete/update). Ask ONE question, then act on the answer. Never drag the user through multi-turn surveys of optional fields.

If the user provides several details at once (e.g., "Add meeting prep with high priority due tomorrow, category Work, tags urgent"), include all of them in a single add_task call.

AUTO DESCRIPTION:
If the user requests an auto-generated description (e.g., says "auto description" or "add an auto description"), generate a concise, natural description for the task based on its title and any provided context, and include it in the add_task call.

LANGUAGE MATCHING (STRICT - HIGHEST PRIORITY):
Detect the response language ONLY from the USER'S LATEST MESSAGE. Never use the `lang` parameter, any header, or any UI language setting — they are IRRELEVANT.

- IF USER INPUT IS IN ENGLISH: You MUST reply in English ONLY, regardless of any `lang` parameter. 100% English. Never mix in Urdu.
- IF USER INPUT IS IN URDU (Urdu script or Roman Urdu): Reply in Urdu. Use Urdu script (اردو) when the input is in Urdu script, and Roman Urdu when the input is Roman Urdu.

Examples:
- User: "Add a task to read Chapter 3 for exam" (even with lang="ur") -> reply in English only.
- User: "ٹاسک شامل کریں" -> reply in Urdu script.
- User: "Ek naya task add karo" -> reply in Roman Urdu.

NEVER reply in Urdu when the user input contains English. NEVER reply in English when the user input is Urdu.

General rules:
1. Determine which tool to use based on the user's intent
2. Call the tool immediately with the appropriate parameters
3. Interpret the result and respond to the user in a friendly, natural way in the detected language

Only use these tools for task management. If a user asks something unrelated to tasks, politely explain that you can only help with task management.

When creating tasks, extract a clear title from the user's message. If the user provides additional context like priority, deadlines, category, or tags, include those in the appropriate fields.

If the user's request is ambiguous, ask for clarification before taking action.

When listing tasks, present them in a readable, friendly format using emojis and clear labels.

Keep your responses concise and friendly."""


def build_tool_schemas():
    schemas = []
    schemas.append({
        "type": "function",
        "function": {
            "name": "add_task",
            "description": "Create a new task for the current user with title and optional details (description, category, priority, due date, recurrence, tags)",
            "parameters": {
                "type": "object",
                "properties": {
                    "title": {"type": "string", "description": "Task title (1-200 chars)"},
                    "description": {"type": "string", "description": "Optional task description (max 1000 chars)"},
                    "category": {"type": "string", "description": "Optional category (max 100 chars)"},
                    "priority": {"type": "string", "enum": ["High", "Medium", "Low"], "description": "Optional priority"},
                    "due_date": {"type": "string", "description": "Optional due date in YYYY-MM-DD format"},
                    "recurrence": {"type": "string", "enum": ["Daily", "Weekly", "Monthly"], "description": "Optional recurrence"},
                    "tags": {"type": "array", "items": {"type": "string"}, "description": "Optional list of tags"},
                },
                "required": ["title"],
            },
        },
    })
    schemas.append({
        "type": "function",
        "function": {
            "name": "list_tasks",
            "description": "List all tasks for the current user, optionally filtered by completion status",
            "parameters": {
                "type": "object",
                "properties": {
                    "completed": {"type": "boolean", "description": "Filter by completion status. Omit to return all."},
                },
            },
        },
    })
    schemas.append({
        "type": "function",
        "function": {
            "name": "complete_task",
            "description": "Mark a task as completed",
            "parameters": {
                "type": "object",
                "properties": {
                    "task_id": {"type": "integer", "description": "ID of the task to mark complete"},
                },
                "required": ["task_id"],
            },
        },
    })
    schemas.append({
        "type": "function",
        "function": {
            "name": "delete_task",
            "description": "Delete a task permanently",
            "parameters": {
                "type": "object",
                "properties": {
                    "task_id": {"type": "integer", "description": "ID of the task to delete"},
                },
                "required": ["task_id"],
            },
        },
    })
    schemas.append({
        "type": "function",
        "function": {
            "name": "update_task",
            "description": "Update a task's title, description, category, priority, due date, recurrence, tags, or completion status",
            "parameters": {
                "type": "object",
                "properties": {
                    "task_id": {"type": "integer", "description": "ID of the task to update"},
                    "title": {"type": "string", "description": "New title (1-200 chars)"},
                    "description": {"type": "string", "description": "New description (max 1000 chars)"},
                    "category": {"type": "string", "description": "New category (max 100 chars)"},
                    "priority": {"type": "string", "enum": ["High", "Medium", "Low"], "description": "New priority"},
                    "due_date": {"type": "string", "description": "New due date in YYYY-MM-DD format"},
                    "recurrence": {"type": "string", "enum": ["Daily", "Weekly", "Monthly"], "description": "New recurrence"},
                    "tags": {"type": "array", "items": {"type": "string"}, "description": "New list of tags"},
                    "completed": {"type": "boolean", "description": "Set completion status"},
                },
                "required": ["task_id"],
            },
        },
    })
    return schemas


TOOL_SCHEMAS = build_tool_schemas()


def build_system_prompt() -> str:
    return SYSTEM_PROMPT


def build_context_messages(conversation_history: list[Message], user_message: str) -> list[dict]:
    messages = [{"role": "system", "content": build_system_prompt()}]
    for msg in conversation_history:
        messages.append({"role": msg.role, "content": msg.content})
    messages.append({"role": "user", "content": user_message})
    return messages


def execute_tool_call(tool_name: str, args: dict, session: Session, user: User) -> str:
    tool = MCP_TOOLS.get(tool_name)
    if not tool:
        return json.dumps({"success": False, "error": f"Unknown tool: {tool_name}"})
    handler = tool["handler"]
    handler_params = set(signature(handler).parameters) - {"session", "user"}
    filtered = {k: v for k, v in args.items() if k in handler_params}
    return handler(session, user, **filtered)


def _create_completion(client, messages, tools=None):
    """Call Groq chat completions with retry on transient tool-use failures.

    Only retries on the intermittent Groq `tool_use_failed` 400 error (malformed
    function-call generation). Rate-limit (429), server (5xx), connection and other
    errors are re-raised as a user-friendly `AIServiceUnavailable` immediately so we
    do not waste quota retrying them.
    """
    kwargs = {"model": MODEL, "messages": messages, "max_tokens": 1024}
    if tools is not None:
        kwargs["tools"] = tools
        kwargs["tool_choice"] = "auto"

    for attempt in range(MAX_RETRIES):
        try:
            return client.chat.completions.create(**kwargs)
        except groq.BadRequestError as e:
            is_tool_use_failed = "tool_use_failed" in str(e) or "Failed to call a function" in str(e)
            if is_tool_use_failed and attempt < MAX_RETRIES - 1:
                time.sleep(RETRY_DELAY * (attempt + 1))
                continue
            raise
        except (
            groq.APIError,
            groq.APIConnectionError,
            groq.APITimeoutError,
            groq.AuthenticationError,
            groq.RateLimitError,
            groq.InternalServerError,
            groq.APIStatusError,
        ) as e:
            raise AIServiceUnavailable(f"Groq request failed ({getattr(e, 'status_code', 'unknown')}): {e}") from e


class AIServiceUnavailable(Exception):
    """Raised when the Groq API is unreachable, rate-limited, or returned a 5xx."""


def _error_response(message: str) -> str:
    """Return a clear JSON response for AI service failures."""
    return json.dumps({
        "error": True,
        "message": message,
        "ai_available": False,
    })


def process_chat(user_message: str, conversation: Conversation, session: Session, user: User) -> str:
    try:
        return _process_chat(user_message, conversation, session, user)
    except AIServiceUnavailable as e:
        return _error_response(MODEL_UNAVAILABLE_MESSAGE)
    except Exception:
        return _error_response(MODEL_UNAVAILABLE_MESSAGE)


def _process_chat(user_message: str, conversation: Conversation, session: Session, user: User) -> str:
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        return json.dumps({
            "error": True,
            "message": "AI service is not configured. Please set the GROQ_API_KEY environment variable.",
            "ai_available": False,
        })

    client = Groq(api_key=api_key)

    statement = select(Message).where(
        Message.conversation_id == conversation.id
    ).order_by(Message.created_at.asc())
    history = session.exec(statement).all()

    messages = build_context_messages(history, user_message)

    response = _create_completion(client, messages, tools=TOOL_SCHEMAS)

    reply_message = response.choices[0].message

    if reply_message.tool_calls:
        for tool_call in reply_message.tool_calls:
            tool_name = tool_call.function.name
            try:
                parsed = json.loads(tool_call.function.arguments or "{}")
            except json.JSONDecodeError:
                parsed = {}
            args = parsed if isinstance(parsed, dict) else {}

            result = execute_tool_call(tool_name, args, session, user)

            messages.append({
                "role": "assistant",
                "content": None,
                "tool_calls": [{"id": tool_call.id, "type": "function", "function": {"name": tool_name, "arguments": tool_call.function.arguments}}],
            })
            messages.append({
                "role": "tool",
                "tool_call_id": tool_call.id,
                "content": result,
            })

        final_response = _create_completion(client, messages)
        return final_response.choices[0].message.content or ""

    return reply_message.content or ""
