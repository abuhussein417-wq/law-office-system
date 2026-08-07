export default function Modal({ open, title, onClose, children, maxWidth = "max-w-6xl" }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs">
      <div className={`flex max-h-[92vh] w-full ${maxWidth} flex-col overflow-hidden rounded-3xl border bg-white shadow-2xl dark:border-gray-800 dark:bg-gray-900`}>
        <div className="flex items-center justify-between border-b px-5 py-4 dark:border-gray-800">
          <h3 className="text-lg font-bold dark:text-white">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl px-2 text-xl font-bold text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
            aria-label="Close"
          >
            &times;
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5 md:p-8">{children}</div>
      </div>
    </div>
  );
}
