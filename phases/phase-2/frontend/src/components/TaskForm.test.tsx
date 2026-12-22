import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import TaskForm from "./TaskForm";
import type { Task } from "@/lib/types";

const createdTask: Task = {
  id: 1,
  title: "Buy groceries",
  description: "Milk and eggs",
  completed: false,
  created_at: "2026-08-05T10:00:00Z",
  updated_at: "2026-08-05T10:00:00Z",
};

vi.mock("@/lib/api", () => ({
  api: {
    post: vi.fn(async () => createdTask),
  },
}));

vi.mock("@/lib/LangContext", () => ({
  useLang: () => ({
    lang: "en",
    t: (key: string) => key,
  }),
}));

describe("TaskForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("disables submit until a title is entered", () => {
    render(<TaskForm onTaskCreated={vi.fn()} />);
    const submit = screen.getByRole("button", { name: "dashboard.add-task" });
    expect(submit).toBeDisabled();

    fireEvent.change(screen.getByPlaceholderText("task.title-placeholder"), {
      target: { value: "Buy groceries" },
    });
    expect(submit).toBeEnabled();
  });

  it("submits trimmed values, notifies the parent and resets the form", async () => {
    const onTaskCreated = vi.fn();
    const { api } = await import("@/lib/api");
    render(<TaskForm onTaskCreated={onTaskCreated} />);

    const titleInput = screen.getByPlaceholderText("task.title-placeholder");
    const descInput = screen.getByPlaceholderText("task.desc-placeholder");
    fireEvent.change(titleInput, { target: { value: "  Buy groceries  " } });
    fireEvent.change(descInput, { target: { value: "  Milk and eggs  " } });
    fireEvent.click(screen.getByRole("button", { name: "dashboard.add-task" }));

    await waitFor(() => {
      expect(onTaskCreated).toHaveBeenCalledWith(createdTask);
    });
    expect(api.post).toHaveBeenCalledWith("/api/tasks", {
      title: "Buy groceries",
      description: "Milk and eggs",
    });
    expect((titleInput as HTMLInputElement).value).toBe("");
    expect((descInput as HTMLTextAreaElement).value).toBe("");
  });

  it("does not call the API when the title is blank", () => {
    const onTaskCreated = vi.fn();
    render(<TaskForm onTaskCreated={onTaskCreated} />);
    fireEvent.click(screen.getByRole("button", { name: "dashboard.add-task" }));
    expect(onTaskCreated).not.toHaveBeenCalled();
  });
});
