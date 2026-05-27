export default function ChatSearch({ value, onChange }) {
  return (
    <div className="history-search">
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="11" cy="11" r="8" />
        <path d="m21 21-4.3-4.3" />
      </svg>
      <input
        type="search"
        placeholder="Search chats, code, errors..."
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Search chat history"
      />
    </div>
  );
}
