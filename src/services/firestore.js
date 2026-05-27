import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc
} from "firebase/firestore";
import { db } from "../firebase";

const CHATS_PAGE_SIZE = 50;

export function chatsRef(uid) {
  return collection(db, "users", uid, "chats");
}

export function chatDocRef(uid, chatId) {
  return doc(db, "users", uid, "chats", chatId);
}

/** Create a new chat document; returns the new chat id. */
export async function createChat(uid, payload) {
  const ref = await addDoc(chatsRef(uid), {
    title: payload.title || "Untitled",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    language: payload.language || "",
    messages: payload.messages || [],
    lastMessage: payload.lastMessage || "",
    preview: payload.preview || "",
    sourceCode: payload.sourceCode || "",
    geminiHistory: payload.geminiHistory || [],
    pinned: false
  });
  return ref.id;
}

/** Merge-update an existing chat (auto bumps updatedAt). */
export async function updateChat(uid, chatId, payload) {
  if (!chatId) return;
  await updateDoc(chatDocRef(uid, chatId), {
    ...payload,
    updatedAt: serverTimestamp()
  });
}

/** Fetch a single chat by id. */
export async function getChatById(uid, chatId) {
  const snap = await getDoc(chatDocRef(uid, chatId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() };
}

/** Permanently delete a chat. */
export async function deleteChat(uid, chatId) {
  await deleteDoc(chatDocRef(uid, chatId));
}

/** Real-time listener for user's chats, newest first. */
export function subscribeToChats(uid, onData, onError) {
  const q = query(chatsRef(uid), orderBy("updatedAt", "desc"), limit(CHATS_PAGE_SIZE));
  return onSnapshot(
    q,
    (snapshot) => {
      const chats = snapshot.docs.map((d) => ({
        id: d.id,
        ...d.data()
      }));
      onData(chats);
    },
    onError
  );
}

/** Persist full chat state after a message exchange. */
export async function saveChatState(uid, chatId, state) {
  await updateChat(uid, chatId, state);
}

/** Append-oriented helper used by context when updating messages. */
export async function addMessage(uid, chatId, message, meta) {
  await updateChat(uid, chatId, {
    messages: meta.messages,
    geminiHistory: meta.geminiHistory,
    sourceCode: meta.sourceCode,
    language: meta.language,
    lastMessage: message.content?.slice(0, 200) || "",
    preview: meta.preview,
    title: meta.title
  });
}
