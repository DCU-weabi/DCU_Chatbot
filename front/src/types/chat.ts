export type MessageRole = "user" | "chatbot";

export interface ChatMessage {
  id: number;
  role: MessageRole;
  content: string;
}

export interface ChatRoom {
  id: number;
  title: string;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
}