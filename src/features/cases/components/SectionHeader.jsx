export default function SectionHeader({ title, icon }) {
  return (
    <div className="mt-2 flex items-center gap-2 border-b border-gray-100 pb-2 dark:border-gray-800 md:col-span-2">
      <span className="text-xl">{icon}</span>
      <h3 className="text-lg font-bold text-gray-900 dark:text-white">{title}</h3>
    </div>
  );
}
