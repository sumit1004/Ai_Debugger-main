import { memo, useState } from "react";
import { motion } from "framer-motion";
import { formatFullDate, formatRelativeTime } from "../../utils/formatDate";

function ChatItem({
  chat,
  isActive,
  onSelect,
  onDelete,
  onRename,
  onTogglePin,
  onExport
}) {
  const [editing, setEditing] = useState(false);
  const [titleDraft, setTitleDraft] = useState(chat.title || "");

  const commitRename = () => {
    const trimmed = titleDraft.trim();
    if (trimmed && trimmed !== chat.title) onRename(chat.id, trimmed);
    setEditing(false);
  };

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className={`chat-item ${isActive ? "chat-item--active" : ""}`}
      onClick={() => !editing && onSelect(chat)}
    >
      <div className="chat-item__main">
        {editing ? (
          <input
            className="chat-item__rename-input"
            value={titleDraft}
            onChange={(e) => setTitleDraft(e.target.value)}
            onBlur={commitRename}
            onKeyDown={(e) => {
              if (e.key === "Enter") commitRename();
              if (e.key === "Escape") setEditing(false);
            }}
            onClick={(e) => e.stopPropagation()}
            autoFocus
          />
        ) : (
          <h3 className="chat-item__title">
            {chat.pinned ? <span className="chat-item__pin">📌</span> : null}
            {chat.title || "Untitled"}
          </h3>
        )}
        <p className="chat-item__preview">{chat.preview || chat.lastMessage || "No preview"}</p>
        <div className="chat-item__meta">
          {chat.language ? <span className="chat-item__lang">{chat.language}</span> : null}
          <span title={formatFullDate(chat.updatedAt)}>
            {formatRelativeTime(chat.updatedAt)}
          </span>
          <span className="chat-item__created" title={formatFullDate(chat.createdAt)}>
            · {formatFullDate(chat.createdAt)}
          </span>
        </div>
      </div>

      <div className="chat-item__actions" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="chat-item__action" title="Rename" onClick={() => setEditing(true)}>
          ✎
        </button>
        <button
          type="button"
          className="chat-item__action"
          title={chat.pinned ? "Unpin" : "Pin"}
          onClick={() => onTogglePin(chat.id, !chat.pinned)}
        >
          {chat.pinned ? "★" : "☆"}
        </button>
        <button type="button" className="chat-item__action" title="Export" onClick={() => onExport(chat)}>
          ↓
        </button>
        <button
          type="button"
          className="chat-item__action chat-item__action--danger"
          title="Delete"
          onClick={() => onDelete(chat)}
        >
          ×
        </button>
      </div>
    </motion.article>
  );
}

export default memo(ChatItem);
