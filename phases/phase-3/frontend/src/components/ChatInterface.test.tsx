import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import ChatInterface from "./ChatInterface";

vi.mock("@/lib/api", () => ({
  getToken: () => "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1c2VyLTEifQ.signature",
  sendChatMessage: vi.fn(async () => ({
    reply: "Task 'Buy groceries' created successfully.",
    conversation_id: 1,
  })),
  listConversations: vi.fn(async () => ({ conversations: [] })),
  getConversation: vi.fn(async () => ({ conversation_id: 1, title: "New Chat", messages: [] })),
  api: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock("@/lib/LangContext", () => ({
  useLang: () => ({
    lang: "en",
    t: (key: string) => key,
  }),
}));

describe("ChatInterface", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders the AI Task Assistant title and quick action chips", () => {
    render(<ChatInterface />);
    expect(screen.getByText("chat.title")).toBeInTheDocument();
    expect(screen.getByText("chip.add-task")).toBeInTheDocument();
    expect(screen.getByText("chip.all-tasks")).toBeInTheDocument();
    expect(screen.getByText("chip.completed")).toBeInTheDocument();
    expect(screen.getByText("chip.incomplete")).toBeInTheDocument();
    expect(screen.getByText("chip.auto-desc")).toBeInTheDocument();
    expect(screen.getByText(/chat\.new/)).toBeInTheDocument();
  });

  it("sends a message and displays the assistant reply", async () => {
    render(<ChatInterface />);
    const input = screen.getByPlaceholderText("chat.placeholder");
    fireEvent.change(input, { target: { value: "Add a task to buy groceries" } });
    fireEvent.click(screen.getByText("chat.send"));

    await waitFor(() => {
      expect(screen.getByText("Task 'Buy groceries' created successfully.")).toBeInTheDocument();
    });
  });

  it("triggers the All tasks quick action", async () => {
    render(<ChatInterface />);
    fireEvent.click(screen.getByText("chip.all-tasks"));

    await waitFor(() => {
      expect(screen.getByText("Task 'Buy groceries' created successfully.")).toBeInTheDocument();
    });
  });
});
