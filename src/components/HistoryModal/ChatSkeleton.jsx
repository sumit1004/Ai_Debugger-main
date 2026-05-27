export default function ChatSkeleton({ count = 5 }) {
  return (
    <div className="chat-skeleton-list">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="chat-skeleton">
          <div className="chat-skeleton__title" />
          <div className="chat-skeleton__meta" />
          <div className="chat-skeleton__preview" />
        </div>
      ))}
    </div>
  );
}
