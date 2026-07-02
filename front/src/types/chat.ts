export type MessageRole = "user" | "chatbot";

export interface ChatFile {
  name: string;
  url?: string;
  type: string;
}

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  link?: string | null;
  isPending?: boolean;
  files?: ChatFile[];
}

export interface ChatRoom {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
  isSynced?: boolean;
}
