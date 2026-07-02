import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { ChatRoom } from "@/types/chat";
import type { SelectedFaqCategory } from "@/types/faq";
import { useUserStore } from "./userStore";
import { authFetch, faqAnswerApi } from "@/lib/api";

const BASE_URL = import.meta.env.VITE_BACKEND_URL;

interface ChatState {
  chatRooms: ChatRoom[];
  activeChatId: string | null;

  viewMode: "all" | "faq-category" | "faq-list" | "chat";
  selectedFaqCategory: SelectedFaqCategory | null;

  resetToGuestMode: () => void;
  hydrateGuestChats: () => void;
  clearGuestLocal: () => void;

  showAll: () => void;
  showFaqCategory: () => void;
  showFaqList: (category: SelectedFaqCategory) => void;
  startFaqChat: (faqId: string, question: string, lang?: string) => Promise<void>;

  createNewChat: () => void;
  selectChat: (id: string) => void;
  syncChatRoomId: (tempId: string, realId: string) => void;
  addMessage: (
    content: string,
    role: "user" | "chatbot",
    files?: File[],
    link?: string | null,
  ) => string | undefined;
  updateMessage: (
    roomId: string,
    messageId: string,
    patch: Partial<ChatRoom["messages"][number]>,
  ) => void;

  migrateGuestChats: () => Promise<void>;
  fetchStudentChats: () => Promise<void>;
  deleteChat: (id: string) => Promise<void>;
  clearAllChats: () => Promise<void>;
}

type ChatRoomListResponse = {
  rooms?: Array<{
    id: string;
    title: string;
    createdAt: string | number;
    updatedAt: string | number;
    recentMessages?: Array<{
      id: string;
      sender: "AI" | "USER";
      content: string;
      link?: string | null;
    }>;
  }>;
};

function generateTitle(text: string, files?: File[]) {
  const cleaned = text.replace(/\s+/g, " ").trim();

  if (!cleaned) {
    if (!files || files.length === 0) return "새 채팅";
    if (files.length === 1) return files[0].name;
    return `${files[0].name} 외 ${files.length - 1}개`;
  }

  if (cleaned.includes("졸업")) return "졸업 학점 문의";
  if (cleaned.includes("기숙사")) return "기숙사 신청 문의";
  if (cleaned.includes("학점")) return "학점 관련 문의";
  if (cleaned.includes("수강신청")) return "수강신청 문의";

  const short = cleaned.split(" ").slice(0, 3).join(" ");
  return short.length > 15 ? short.slice(0, 15) + "..." : short;
}

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => ({
      chatRooms: [],
      activeChatId: null,
      viewMode: "all",
      selectedFaqCategory: null,

      resetToGuestMode: () =>
        set({
          chatRooms: [],
          activeChatId: null,
          viewMode: "all",
          selectedFaqCategory: null,
        }),

      hydrateGuestChats: () => {
        const stored = localStorage.getItem("guest-chat-storage");
        if (!stored) return;

        try {
          const parsed = JSON.parse(stored);
          const rooms = parsed?.state?.chatRooms ?? parsed?.chatRooms ?? [];

          set({
            chatRooms: rooms,
          });
        } catch (e) {
          console.error("guest hydrate 실패", e);
        }
      },

      clearGuestLocal: () => {
        localStorage.removeItem("guest-chat-storage");
      },

      showAll: () =>
        set({
          viewMode: "all",
          activeChatId: null,
          selectedFaqCategory: null,
        }),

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

      createNewChat: () =>
        set({
          activeChatId: null,
          viewMode: "chat",
        }),

      selectChat: (id) =>
        set({
          activeChatId: id,
          viewMode: "chat",
        }),

      syncChatRoomId: (tempId, realId) =>
        set((state) => ({
          chatRooms: state.chatRooms.map((room) =>
            room.id === tempId ? { ...room, id: realId, isSynced: true } : room,
          ),
          activeChatId: state.activeChatId === tempId ? realId : state.activeChatId,
        })),

      addMessage: (content, role, files, link) => {
        const { activeChatId, chatRooms } = get();
        const messageId = crypto.randomUUID();

        if (activeChatId === null) {
          const newId = crypto.randomUUID();

          const newRoom: ChatRoom = {
            id: newId,
            title: generateTitle(content, files),
            createdAt: Date.now(),
            updatedAt: Date.now(),
            isSynced: false,
            messages: [
              {
                id: messageId,
                role,
                content,
                link,
                files: files?.map((file) => ({
                  name: file.name,
                  type: file.type,
                  url: file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined,
                })),
              },
            ],
          };

          set({
            chatRooms: [newRoom, ...chatRooms],
            activeChatId: newId,
            viewMode: "chat",
          });

          return messageId;
        }

        const updatedRooms = chatRooms.map((room) =>
          room.id === activeChatId
            ? {
                ...room,
                updatedAt: Date.now(),
                messages: [
                  ...room.messages,
                  {
                    id: messageId,
                    role,
                    content,
                    link,
                    files: files?.map((file) => ({
                      name: file.name,
                      type: file.type,
                      url: file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined,
                    })),
                  },
                ],
              }
            : room,
        );

        const activeRoom = updatedRooms.find((room) => room.id === activeChatId);

        const otherRooms = updatedRooms.filter((room) => room.id !== activeChatId);

        set({
          chatRooms: activeRoom ? [activeRoom, ...otherRooms] : updatedRooms,
        });

        return messageId;
      },

      updateMessage: (roomId, messageId, patch) =>
        set((state) => ({
          chatRooms: state.chatRooms.map((room) =>
            room.id === roomId
              ? {
                  ...room,
                  updatedAt: Date.now(),
                  messages: room.messages.map((message) =>
                    message.id === messageId ? { ...message, ...patch } : message,
                  ),
                }
              : room,
          ),
        })),

      startFaqChat: async (faqId, question, lang) => {
        const newId = crypto.randomUUID();

        const pendingMessageId = crypto.randomUUID();
        const newRoom: ChatRoom = {
          id: newId,
          title: generateTitle(question),
          createdAt: Date.now(),
          updatedAt: Date.now(),
          isSynced: false,
          messages: [
            {
              id: crypto.randomUUID(),
              role: "user",
              content: question,
            },
            {
              id: pendingMessageId,
              role: "chatbot",
              content: "...",
              isPending: true,
            },
          ],
        };

        set((state) => ({
          chatRooms: [newRoom, ...state.chatRooms],
          activeChatId: newId,
          viewMode: "chat",
        }));

        let response = "해당 질문에 대한 답변을 찾을 수 없습니다.";

        let link: string | null = null;

        try {
          const data = await faqAnswerApi({ faqId, lang });
          response = typeof data?.answer === "string" ? data.answer : response;
          link = typeof data?.link === "string" ? data.link : null;
        } catch (e) {
          console.error("FAQ answer load failed", e);
        }

        get().updateMessage(newId, pendingMessageId, {
          content: response,
          link,
          isPending: false,
        });
      },

      migrateGuestChats: async () => {
        const { chatRooms } = get();
        if (chatRooms.length === 0) return;

        try {
          const res = await authFetch(`${BASE_URL}/api/chat/migrate`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ chatRooms }),
          });

          if (!res.ok) {
            throw new Error("마이그레이션 실패");
          }

          const data = await res.json().catch(() => null);
          if (!data?.ok) {
            throw new Error("게스트 채팅 마이그레이션 응답이 올바르지 않습니다.");
          }

          set({
            chatRooms: [],
            activeChatId: null,
            viewMode: "all",
          });
        } catch (err) {
          console.error("Guest → DB 마이그레이션 실패:", err);
        }
      },

      fetchStudentChats: async () => {
        try {
          const res = await authFetch(`${BASE_URL}/api/chat`, {
            method: "GET",
          });

          if (!res.ok) {
            throw new Error("채팅 조회 실패");
          }

          const data = (await res.json()) as ChatRoomListResponse;

          const rooms = Array.isArray(data?.rooms) ? data.rooms : [];

          const normalized: ChatRoom[] = rooms.map((room) => ({
            id: room.id,
            title: room.title,
            isSynced: true,
            createdAt:
              typeof room.createdAt === "string"
                ? new Date(room.createdAt).getTime()
                : room.createdAt,
            updatedAt:
              typeof room.updatedAt === "string"
                ? new Date(room.updatedAt).getTime()
                : room.updatedAt,
            messages: Array.isArray(room.recentMessages)
                ? room.recentMessages.map((message) => ({
                    id: message.id,
                    role: message.sender === "AI" ? "chatbot" : "user",
                    content: message.content,
                    link: message.link ?? null,
                  }))
              : [],
          }));

          if (normalized.length > 0) {
            const latest = [...normalized].sort((a, b) => b.updatedAt - a.updatedAt)[0];

            set({
              chatRooms: normalized,
              activeChatId: latest.id,
              viewMode: "chat",
            });
          } else {
            set({
              chatRooms: [],
              activeChatId: null,
              viewMode: "all",
            });
          }
        } catch (err) {
          console.error("DB 채팅 불러오기 실패", err);
        }
      },

      deleteChat: async (id: string) => {
        const { chatRooms, activeChatId } = get();
        const { isLoggedIn } = useUserStore.getState();
        const targetRoom = chatRooms.find((room) => room.id === id);

        if (isLoggedIn && targetRoom?.isSynced === true) {
          try {
            const res = await authFetch(`${BASE_URL}/api/chat/rooms/${id}`, {
              method: "DELETE",
            });

            if (!res.ok && res.status !== 404) {
              throw new Error("DB 삭제 실패");
            }
          } catch (err) {
            console.error("채팅 삭제 실패:", err);
            return;
          }
        }

        const filtered = chatRooms.filter((room) => room.id !== id);

        set({
          chatRooms: filtered,
          activeChatId: activeChatId === id ? null : activeChatId,
          viewMode: activeChatId === id ? "all" : get().viewMode,
        });
      },

      clearAllChats: async () => {
        const { chatRooms } = get();
        const { isLoggedIn } = useUserStore.getState();

        if (chatRooms.length === 0) return;

        if (isLoggedIn) {
          try {
            for (const room of chatRooms.filter((chatRoom) => chatRoom.isSynced === true)) {
              const res = await authFetch(`${BASE_URL}/api/chat/rooms/${room.id}`, {
                method: "DELETE",
              });

              if (!res.ok && res.status !== 404) {
                throw new Error("전체 채팅 삭제 실패");
              }
            }
          } catch (err) {
            console.error("전체 채팅 삭제 실패:", err);
            return;
          }
        }

        set({
          chatRooms: [],
          activeChatId: null,
          viewMode: "all",
        });
      },
    }),

    {
      name: "guest-chat-storage",

      partialize: (state) => ({
        chatRooms: state.chatRooms,
      }),
    },
  ),
);
