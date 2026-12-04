export function EmptyState({ title, description }) {
  return <div className="rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center"><h2 className="font-semibold">{title}</h2>{description && <p className="mt-2 text-sm text-stone-500">{description}</p>}</div>;
}
