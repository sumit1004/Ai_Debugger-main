import { motion } from "framer-motion";

export default function HistoryButton({ onClick, active }) {
  return (
    <motion.button
      type="button"
      className={`history-btn ${active ? "history-btn--active" : ""}`}
      onClick={onClick}
      whileHover={{ scale: 1.04 }}
      whileTap={{ scale: 0.97 }}
      aria-label="Chat history"
      title="Chat history"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
        <path d="M3 12a9 9 0 1 0 3-6.7" />
        <path d="M3 3v6h6" />
        <path d="M12 7v5l4 2" />
      </svg>
      <span className="history-btn__label">History</span>
    </motion.button>
  );
}
