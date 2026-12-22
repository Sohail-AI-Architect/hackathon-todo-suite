export interface User {
  id: string;
  email: string;
  created_at: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface Task {
  id: number;
  title: string;
  description: string | null;
  category: string | null;
  priority: string | null;
  due_date: string | null;
  recurrence: string | null;
  tags: string[] | null;
  completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateTaskPayload {
  title: string;
  description?: string;
  category?: string;
  priority?: string;
  due_date?: string;
  recurrence?: string;
  tags?: string[];
}

export interface UpdateTaskPayload {
  title?: string;
  description?: string;
  category?: string;
  priority?: string;
  due_date?: string;
  recurrence?: string;
  tags?: string[];
  completed?: boolean;
}

export interface ApiResponse<T> {
  data: T;
  error?: { message: string; code: string };
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface ChatRequest {
  message: string;
  conversation_id?: number | null;
  lang?: string;
}

export interface ChatResponse {
  reply: string;
  conversation_id: number;
}

export interface Conversation {
  id: number;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface SyncMessage {
  type: string;
  data: {
    id: number;
    user_id: string;
    title: string;
    completed: boolean;
    recurrence: string | null;
    priority: string | null;
    due_date: string | null;
  };
}
