import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";

export default function Modal({ open, onClose, title, children, maxWidth = "max-w-lg" }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className={`relative w-full ${maxWidth} bg-card-900 border border-line-700 rounded-xl shadow-soft max-h-[85vh] overflow-y-auto scrollbar-thin`}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-line-800 sticky top-0 bg-card-900 z-10">
              <h3 className="font-bold text-ink-0">{title}</h3>
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg hover:bg-card-800 text-muted-400 hover:text-ink-0 transition-colors"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            <div className="p-5">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
