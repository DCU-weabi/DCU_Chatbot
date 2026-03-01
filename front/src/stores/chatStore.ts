import { create } from "zustand";
import type { ChatRoom } from "@/types/chat";

interface ChatState {
  chatRooms: ChatRoom[];
  activeChatId: number | null;

  viewMode: "all" | "faq-category" | "faq-list" | "chat";

  selectedFaqCategory: string | null;

  showAll: () => void;
  showFaqCategory: () => void;
  showFaqList: (category: string) => void;
  startFaqChat: (question: string) => Promise<void>;

  createNewChat: () => void;
  selectChat: (id: number) => void;
  addMessage: (content: string, role: "user" | "chatbot") => void;
}

function generateTitle(text: string) {
  const cleaned = text.replace(/\s+/g, " ").trim();

  if (cleaned.includes("졸업")) return "졸업 학점 문의";
  if (cleaned.includes("기숙사")) return "기숙사 신청 문의";
  if (cleaned.includes("학점")) return "학점 관련 문의";
  if (cleaned.includes("수강신청")) return "수강신청 문의";

  const words = cleaned.split(" ");
  const short = words.slice(0, 3).join(" ");

  return short.length > 15 ? short.slice(0, 15) + "..." : short;
}

export const useChatStore = create<ChatState>((set, get) => ({
  chatRooms: [],
  activeChatId: null,

  viewMode: "all",
  selectedFaqCategory: null,
  startFaqChat: async (question) => {
    const newId = Date.now();

    const newRoom: ChatRoom = {
      id: newId,
      title: generateTitle(question),
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: [
        {
          id: Date.now(),
          role: "user",
          content: question,
        },
      ],
    };

    set((state) => ({
      chatRooms: [newRoom, ...state.chatRooms],
      activeChatId: newId,
      viewMode: "chat",
    }));

    try {
      const response = await new Promise<string>((resolve) =>
        setTimeout(
          () => resolve("해당 질문에 대한 답변입니다."),
          800
        )
      );

      set((state) => ({
        chatRooms: state.chatRooms.map((room) =>
          room.id === newId
            ? {
              ...room,
              messages: [
                ...room.messages,
                {
                  id: Date.now() + 1,
                  role: "chatbot",
                  content: response,
                },
              ],
            }
            : room
        ),
      }));
    } catch (err) {
      console.error("FAQ 답변 불러오기 실패", err);
    }
  },

  showAll: () => {
    set({
      viewMode: "all",
      activeChatId: null,
      selectedFaqCategory: null,
    });
  },

  showFaqCategory: () =>
    set({
      viewMode: "faq-category",
      activeChatId: null,
      selectedFaqCategory: null,
    }),

  showFaqList: (category) =>
    set({
      viewMode: "faq-list",
      selectedFaqCategory: category,
    }),

  createNewChat: () => {
    set({
      activeChatId: null,
      viewMode: "chat",
    });
  },

  selectChat: (id) => {
    set({
      activeChatId: id,
      viewMode: "chat",
    });
  },

  addMessage: (content, role) => {
    const { activeChatId, chatRooms } = get();

    if (activeChatId === null) {
      const newId = Date.now();

      const newRoom: ChatRoom = {
        id: newId,
        title: generateTitle(content),
        createdAt: Date.now(),
        updatedAt: Date.now(),
        messages: [
          {
            id: Date.now(),
            role,
            content,
          },
        ],
      };

      set({
        chatRooms: [newRoom, ...chatRooms],
        activeChatId: newId,
        viewMode: "chat",
      });

      return;
    }

    const updatedRooms = chatRooms.map((room) =>
      room.id === activeChatId
        ? {
          ...room,
          updatedAt: Date.now(),
          messages: [
            ...room.messages,
            {
              id: Date.now(),
              role,
              content,
            },
          ],
        }
        : room
    );

    const activeRoom = updatedRooms.find(
      (room) => room.id === activeChatId
    );

    const otherRooms = updatedRooms.filter(
      (room) => room.id !== activeChatId
    );

    set({
      chatRooms: activeRoom
        ? [activeRoom, ...otherRooms]
        : updatedRooms,
    });
  },
}));