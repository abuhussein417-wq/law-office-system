export default function StatusBadge({ status, t }) {
  const styles = {
    new: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-900",
    active: "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border-blue-200 dark:border-blue-900",
    postponed: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 border-amber-200 dark:border-amber-900",
    judgment: "bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300 border-purple-200 dark:border-purple-900",
    closed: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300 border-gray-200 dark:border-gray-700",
  };

  const labels = {
    new: t("new") || "New",
    active: t("active") || "Active",
    postponed: t("postponed") || "Postponed",
    judgment: t("judgment") || "Judgment",
    closed: t("closed") || "Closed",
  };

  return (
    <span
      className={`inline-block rounded-full border px-3 py-1 text-xs font-bold ${styles[status] || styles.new}`}
    >
      {labels[status] || status || "New"}
    </span>
  );
}
