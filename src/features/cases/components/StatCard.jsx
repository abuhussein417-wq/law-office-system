export default function StatCard({ title, value, icon, color }) {
  const colorClasses = {
    blue: "bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border-blue-100 dark:border-blue-900/50",
    purple: "bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 border-purple-100 dark:border-purple-900/50",
    green: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-900/50",
    yellow: "bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border-amber-100 dark:border-amber-900/50",
  };

  return (
    <div
      className={`flex items-center justify-between rounded-3xl border p-6 shadow-sm ${colorClasses[color] || colorClasses.blue}`}
    >
      <div>
        <p className="mb-1 text-sm font-semibold opacity-80">{title}</p>
        <h3 className="text-3xl font-extrabold tracking-tight">{value}</h3>
      </div>
      <span className="text-4xl">{icon}</span>
    </div>
  );
}
