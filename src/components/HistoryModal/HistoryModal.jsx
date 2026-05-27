import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useChat } from "../../context/ChatContext";
import { useDebounce } from "../../hooks/useDebounce";
import { groupChatsByDate, searchChats } from "../../utils/searchChats";
import ChatItem from "./ChatItem";
import ChatSearch from "./ChatSearch";
import ChatSkeleton from "./ChatSkeleton";
import DeleteModal from "./DeleteModal";

function ChatGroup({ label, chats, currentChatId, handlers }) {
  if (!chats.length) return null;
  return (
    <div className="history-group">
      <p className="history-group__label">{label}</p>
      {chats.map((chat) => (
        <ChatItem
          key={chat.id}
          chat={chat}
          isActive={chat.id === currentChatId}
          onSelect={handlers.onSelect}
          onDelete={handlers.onDelete}
          onRename={handlers.onRename}
          onTogglePin={handlers.onTogglePin}
          onExport={handlers.onExport}
        />
      ))}
    </div>
  );
}

export default function HistoryModal() {
  const {
    historyOpen,
    setHistoryOpen,
    chats,
    chatsLoading,
    chatsError,
    currentChatId,
    startNewChat,
    restoreChat,
    removeChat,
    renameChat,
    togglePinChat,
    exportChat
  } = useChat();

  const [search, setSearch] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const debouncedSearch = useDebounce(search, 250);

  const filtered = useMemo(
    () => searchChats(chats, debouncedSearch),
    [chats, debouncedSearch]
  );

  const grouped = useMemo(() => groupChatsByDate(filtered), [filtered]);

  const handlers = {
    onSelect: restoreChat,
    onDelete: setDeleteTarget,
    onRename: renameChat,
    onTogglePin: togglePinChat,
    onExport: exportChat
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await removeChat(deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AnimatePresence>
      {historyOpen ? (
        <>
          <motion.div
            className="history-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setHistoryOpen(false)}
          />
          <motion.aside
            className="history-panel"
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 40 }}
            transition={{ type: "spring", damping: 28, stiffness: 320 }}
          >
            <header className="history-panel__header">
              <div>
                <h2>Chat History</h2>
                <p className="subtle">{chats.length} conversation{chats.length !== 1 ? "s" : ""}</p>
              </div>
              <button type="button" className="icon-btn history-close" onClick={() => setHistoryOpen(false)}>
                ×
              </button>
            </header>

            <div className="history-panel__toolbar">
              <ChatSearch value={search} onChange={setSearch} />
              <button
                type="button"
                className="btn btn-primary history-new-btn"
                onClick={startNewChat}
              >
                + New Chat
              </button>
            </div>

            <div className="history-panel__list">
              {chatsLoading ? <ChatSkeleton /> : null}
              {!chatsLoading && chatsError ? (
                <p className="history-empty history-empty--error">{chatsError}</p>
              ) : null}
              {!chatsLoading && !chatsError && filtered.length === 0 ? (
                <div className="history-empty">
                  <p>{search ? "No chats match your search." : "No chats yet."}</p>
                  <p className="subtle">Analyze code to start your first conversation.</p>
                </div>
              ) : null}
              {!chatsLoading && !chatsError && filtered.length > 0 ? (
                <>
                  <ChatGroup label="Pinned" chats={grouped.pinned} currentChatId={currentChatId} handlers={handlers} />
                  <ChatGroup label="Today" chats={grouped.today} currentChatId={currentChatId} handlers={handlers} />
                  <ChatGroup label="Yesterday" chats={grouped.yesterday} currentChatId={currentChatId} handlers={handlers} />
                  <ChatGroup label="Older" chats={grouped.older} currentChatId={currentChatId} handlers={handlers} />
                </>
              ) : null}
            </div>
          </motion.aside>
        </>
      ) : null}

      <DeleteModal
        chat={deleteTarget}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
        deleting={deleting}
      />
    </AnimatePresence>
  );
}
