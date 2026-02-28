export type MessageRole = "user" | "chatbot";

export interface ChatMessageType {
  id: number;
  role: MessageRole;
  content: string;
}