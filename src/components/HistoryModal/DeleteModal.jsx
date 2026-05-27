import { AnimatePresence, motion } from "framer-motion";

export default function DeleteModal({ chat, onConfirm, onCancel, deleting }) {
  if (!chat) return null;

  return (
    <AnimatePresence>
      <motion.div
        className="delete-modal-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onCancel}
      >
        <motion.div
          className="delete-modal"
          initial={{ scale: 0.92, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.92, opacity: 0 }}
          onClick={(e) => e.stopPropagation()}
        >
          <h3>Delete chat?</h3>
          <p>
            This will permanently remove <strong>{chat.title}</strong> and all messages.
          </p>
          <div className="delete-modal__actions">
            <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={deleting}>
              Cancel
            </button>
            <button type="button" className="btn btn-danger" onClick={onConfirm} disabled={deleting}>
              {deleting ? "Deleting..." : "Delete"}
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
