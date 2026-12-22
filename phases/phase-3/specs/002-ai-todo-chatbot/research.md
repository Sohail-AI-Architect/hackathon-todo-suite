# Research & Decisions: AI-Powered Todo Chatbot

**Created**: 2026-07-30 | **Feature**: 002-ai-todo-chatbot

## Decisions

### Chat UI Component Library

**Decision**: Build a custom chat interface using Tailwind CSS (existing dependency) — no additional chat UI library.

**Rationale**: The project already uses Tailwind CSS. A chat interface for this use case is relatively simple (message list + input field). Adding a dependency like @microsoft/chatkit or chatscope introduces bundle size overhead, limited customization, and potential version conflicts with Next.js 14.2.2 / React 18. A custom component keeps full control over styling, accessibility, and behavior while aligning with existing patterns.

**Alternatives considered**:
- @microsoft/chatkit: Heavy dependency, requires specific React version compatibility, limited Tailwind integration.
- chatscope/chat-ui-kit-react: Larger bundle, opinionated styling that conflicts with existing Tailwind theme.
- react-chat-elements: Limited maintenance, outdated React support.
- Custom Tailwind component: Zero additional dependencies, full control, aligns with existing codebase patterns.

### Groq API Integration Pattern

**Decision**: Use the official `groq` Python SDK directly from the FastAPI backend (chat_agent.py). The SDK handles HTTP transport, rate limiting, and error handling. The LLM agent uses Groq's chat completions endpoint with tool/function calling enabled.

**Rationale**: The `groq` SDK is the officially supported client, well-maintained, and provides typed responses. Direct integration (rather than a separate service) keeps the architecture simple — the chat endpoint calls the SDK synchronously within the request-response cycle (with async support via httpx if needed). Tool calling (function calling) is enabled to let the LLM decide when to invoke MCP tools.

**Alternatives considered**:
- Direct httpx calls to Groq REST API: More boilerplate, need to handle auth, rate limits, retries manually.
- Separate LLM service: Over-engineered for a single endpoint use case.
- LangChain/LlamaIndex: Heavy abstractions that add complexity. The MCP SDK + direct Groq SDK is lighter.

**Groq Model Selection**:
- Default model: `llama3-70b-8192` — good balance of speed, accuracy, and tool-calling capability.
- Fallback: `mixtral-8x7b-32768` if 70B latency is too high.
- Both support function calling (tool use) needed for MCP integration.

### MCP Server Architecture

**Decision**: Implement a single MCP server (backend/mcp_server.py) that exposes 5 task tools. The MCP server runs in the same Python process as FastAPI (in-process via `FastMCP` or spawned as a subprocess with stdio transport). Tool implementations directly use the existing SQLModel session and Task model from the backend.

**Rationale**: The official `mcp` Python SDK supports both stdio and SSE transports. For this use case, in-process integration is simplest — the chat agent imports and calls tool functions directly rather than going through MCP transport, while still exposing the same tools via MCP protocol for extensibility. This avoids subprocess overhead and keeps the codebase simple.

**Alternatives considered**:
- Separate MCP server process with stdio transport: Cleaner separation but adds complexity of process management, serialization overhead.
- SSE transport: Useful for remote MCP clients, over-engineered for same-process use.
- Direct function calls without MCP SDK: Loses the standard protocol benefits; MCP SDK provides a clean contract that could be reused by other MCP clients.

### Conversation History Management

**Decision**: Store all messages in the database (Conversation + Message models). When processing a chat request, load the full conversation history from the DB and include it in the LLM context window. For very long conversations exceeding context limits, include only the most recent N messages (discoverable via testing the model's context window).

**Rationale**: Database persistence ensures history survives server restarts. The spec says the endpoint is "stateless" meaning each request carries its own context — but that context is reconstructed from the database rather than from server-side session state. This gives fault tolerance and enables conversation resumption across sessions.

**Context window considerations**:
- Groq's llama3-70b supports 8192 tokens; mixtral supports 32768 tokens.
- A reasonable limit of ~50 most recent messages per conversation maintains responsive UX while fitting within context limits.
- Older messages are retained in the DB but truncated from LLM context to prevent token overflow.

## Dependencies & Compatibility

| Dependency | Version | Purpose | Compatible With |
|------------|---------|---------|-----------------|
| `groq` | latest | Groq API client | Python 3.12+ |
| `mcp` | latest | Official MCP SDK for tool definitions | Python 3.12+ |
| `httpx` | latest | Async HTTP for Groq API (alternative to SDK) | Python 3.12+ |

All existing dependencies (FastAPI, SQLModel, psycopg2-binary) remain unchanged.

## Security & Isolation

- User ID from JWT token is used to scope all Conversation and Message queries.
- The MCP tools receive the authenticated user context and scope all operations to that user.
- The user_id path parameter is verified against the JWT token to prevent impersonation.
- AI service API key stored in environment variable (not hardcoded).
