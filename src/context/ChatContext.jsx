import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { queryGemini } from "../services/gemini";
import {
  createChat,
  deleteChat,
  saveChatState,
  subscribeToChats,
  updateChat
} from "../services/firestore";
import { detectLanguage } from "../utils/detectLanguage";
import { generateTitle } from "../utils/generateTitle";

const DEFAULT_SOURCE = `#include <stdio.h>
int main() {
  int a, b, sum;
  printf("Enter first number: ");
  scanf("%d", &a);
  printf("Enter second number: ");
  scanf("%d", &b);
  sum = a + b;
  printf("Sum = %d\\n", sum);
  return 0;
}`;

const ChatContext = createContext(null);

function toUiMessage(msg) {
  return {
    role: msg.role === "assistant" ? "ai" : msg.role === "ai" ? "ai" : "user",
    text: msg.content ?? msg.text ?? ""
  };
}

function toFirestoreMessage(msg) {
  return {
    role: msg.role === "ai" ? "assistant" : msg.role,
    content: msg.text ?? msg.content ?? "",
    timestamp: msg.timestamp || new Date().toISOString()
  };
}

export function ChatProvider({ user, children }) {
  const uid = user.uid;

  const [chats, setChats] = useState([]);
  const [chatsLoading, setChatsLoading] = useState(true);
  const [chatsError, setChatsError] = useState("");

  const [currentChatId, setCurrentChatId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [sourceCode, setSourceCode] = useState(DEFAULT_SOURCE);
  const [geminiHistory, setGeminiHistory] = useState([]);
  const [language, setLanguage] = useState("");
  const [chatTitle, setChatTitle] = useState("");

  const [aiLoading, setAiLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);

  const persistLock = useRef(false);
  const draftSaveTimer = useRef(null);
  const creatingChatRef = useRef(null);

  // Real-time chat list sync
  useEffect(() => {
    setChatsLoading(true);
    const unsub = subscribeToChats(
      uid,
      (list) => {
        setChats(list);
        setChatsLoading(false);
        setChatsError("");
      },
      (err) => {
        setChatsError(err.message);
        setChatsLoading(false);
      }
    );
    return () => unsub();
  }, [uid]);

  const buildPreview = useCallback((msgs, code) => {
    const lastUser = [...msgs].reverse().find((m) => m.role === "user");
    if (lastUser?.text) return lastUser.text.slice(0, 120);
    return code?.trim().slice(0, 120) || "";
  }, []);

  const persistChat = useCallback(
    async (chatId, payload) => {
      if (!chatId || persistLock.current) return;
      persistLock.current = true;
      setSaving(true);
      try {
        await saveChatState(uid, chatId, payload);
      } finally {
        persistLock.current = false;
        setSaving(false);
      }
    },
    [uid]
  );

  const startNewChat = useCallback(() => {
    setCurrentChatId(null);
    setMessages([]);
    setGeminiHistory([]);
    setSourceCode(DEFAULT_SOURCE);
    setLanguage("");
    setChatTitle("");
    setHistoryOpen(false);
  }, []);

  const restoreChat = useCallback((chat) => {
    if (!chat) return;
    setCurrentChatId(chat.id);
    setMessages((chat.messages || []).map(toUiMessage));
    setGeminiHistory(chat.geminiHistory || []);
    setSourceCode(chat.sourceCode ?? DEFAULT_SOURCE);
    setLanguage(chat.language || detectLanguage(chat.sourceCode || ""));
    setChatTitle(chat.title || "");
    setHistoryOpen(false);
  }, []);

  const ensureChatExists = useCallback(
    async ({ prompt, displayText, code }) => {
      if (currentChatId) return currentChatId;

      // Prevent duplicate chat docs on rapid double-send
      if (creatingChatRef.current) return creatingChatRef.current;

      creatingChatRef.current = (async () => {
        const lang = detectLanguage(code);
        const title = generateTitle({ prompt, sourceCode: code, displayText });
        const id = await createChat(uid, {
          title,
          language: lang,
          sourceCode: code,
          messages: [],
          preview: displayText.slice(0, 120),
          lastMessage: displayText.slice(0, 200)
        });
        setCurrentChatId(id);
        setChatTitle(title);
        setLanguage(lang);
        return id;
      })();

      try {
        return await creatingChatRef.current;
      } finally {
        creatingChatRef.current = null;
      }
    },
    [currentChatId, uid]
  );

  const sendPrompt = useCallback(
    async (prompt, displayText) => {
      const code = sourceCode;
      const chatId = await ensureChatExists({ prompt, displayText, code });

      const userUi = { role: "user", text: displayText };
      const userFs = toFirestoreMessage(userUi);
      const nextMessages = [...messages, userUi];
      const nextGemini = [...geminiHistory, { role: "user", parts: [{ text: prompt }] }];

      setMessages(nextMessages);
      setGeminiHistory(nextGemini);
      setAiLoading(true);

      try {
        const aiText = await queryGemini(nextGemini);
        const aiUi = { role: "ai", text: aiText };
        const aiFs = toFirestoreMessage(aiUi);
        const finalMessages = [...nextMessages, aiUi];
        const finalGemini = [...nextGemini, { role: "model", parts: [{ text: aiText }] }];
        const lang = language || detectLanguage(code);
        const title =
          chatTitle ||
          generateTitle({ prompt, sourceCode: code, displayText });

        setMessages(finalMessages);
        setGeminiHistory(finalGemini);
        if (!chatTitle) setChatTitle(title);

        const fsMessages = finalMessages.map(toFirestoreMessage);
        await persistChat(chatId, {
          title,
          language: lang,
          sourceCode: code,
          messages: fsMessages,
          geminiHistory: finalGemini,
          lastMessage: aiText.slice(0, 200),
          preview: buildPreview(finalMessages, code)
        });
      } catch (error) {
        const errUi = { role: "ai", text: `Error: ${error.message}` };
        const finalMessages = [...nextMessages, errUi];
        setMessages(finalMessages);
        await persistChat(chatId, {
          messages: finalMessages.map(toFirestoreMessage),
          geminiHistory: nextGemini,
          sourceCode: code,
          lastMessage: error.message,
          preview: buildPreview(finalMessages, code)
        });
      } finally {
        setAiLoading(false);
      }
    },
    [
      sourceCode,
      messages,
      geminiHistory,
      language,
      chatTitle,
      ensureChatExists,
      persistChat,
      buildPreview
    ]
  );

  // Auto-save draft source code while typing (debounced)
  useEffect(() => {
    if (!currentChatId) return;
    clearTimeout(draftSaveTimer.current);
    draftSaveTimer.current = setTimeout(() => {
      const lang = detectLanguage(sourceCode);
      if (lang !== language) setLanguage(lang);
      persistChat(currentChatId, {
        sourceCode,
        language: lang,
        title: chatTitle,
        messages: messages.map(toFirestoreMessage),
        geminiHistory,
        preview: buildPreview(messages, sourceCode),
        lastMessage: messages.at(-1)?.text?.slice(0, 200) || ""
      });
    }, 1500);
    return () => clearTimeout(draftSaveTimer.current);
  }, [sourceCode, currentChatId]); // eslint-disable-line react-hooks/exhaustive-deps

  const removeChat = useCallback(
    async (chatId) => {
      await deleteChat(uid, chatId);
      if (currentChatId === chatId) startNewChat();
    },
    [uid, currentChatId, startNewChat]
  );

  const renameChat = useCallback(
    async (chatId, newTitle) => {
      await updateChat(uid, chatId, { title: newTitle });
      if (currentChatId === chatId) setChatTitle(newTitle);
    },
    [uid, currentChatId]
  );

  const togglePinChat = useCallback(
    async (chatId, pinned) => {
      await updateChat(uid, chatId, { pinned });
    },
    [uid]
  );

  const exportChat = useCallback((chat) => {
    const blob = new Blob([JSON.stringify(chat, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(chat.title || "chat").replace(/\s+/g, "_")}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const selectedChat = useMemo(
    () => chats.find((c) => c.id === currentChatId) || null,
    [chats, currentChatId]
  );

  const value = useMemo(
    () => ({
      user,
      chats,
      chatsLoading,
      chatsError,
      currentChatId,
      selectedChat,
      messages,
      sourceCode,
      setSourceCode,
      language,
      chatTitle,
      aiLoading,
      saving,
      historyOpen,
      setHistoryOpen,
      startNewChat,
      restoreChat,
      sendPrompt,
      removeChat,
      renameChat,
      togglePinChat,
      exportChat
    }),
    [
      user,
      chats,
      chatsLoading,
      chatsError,
      currentChatId,
      selectedChat,
      messages,
      sourceCode,
      language,
      chatTitle,
      aiLoading,
      saving,
      historyOpen,
      startNewChat,
      restoreChat,
      sendPrompt,
      removeChat,
      renameChat,
      togglePinChat,
      exportChat
    ]
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChat() {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error("useChat must be used within ChatProvider");
  return ctx;
}
