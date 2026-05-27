/**
 * Client-side search across chat metadata and messages.
 */
export function searchChats(chats, queryText) {
  const q = queryText.trim().toLowerCase();
  if (!q) return chats;

  return chats.filter((chat) => {
    const haystack = [
      chat.title,
      chat.preview,
      chat.lastMessage,
      chat.sourceCode,
      chat.language,
      ...(chat.messages || []).map((m) => m.content)
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return haystack.includes(q);
  });
}

/**
 * Group chats into pinned, today, yesterday, older buckets.
 */
export function groupChatsByDate(chats) {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfYesterday = new Date(startOfToday);
  startOfYesterday.setDate(startOfYesterday.getDate() - 1);

  const pinned = [];
  const today = [];
  const yesterday = [];
  const older = [];

  for (const chat of chats) {
    if (chat.pinned) {
      pinned.push(chat);
      continue;
    }
    const updated = chat.updatedAt?.toDate?.() || new Date(chat.updatedAt || 0);
    if (updated >= startOfToday) today.push(chat);
    else if (updated >= startOfYesterday) yesterday.push(chat);
    else older.push(chat);
  }

  return { pinned, today, yesterday, older };
}
