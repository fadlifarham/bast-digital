export default function Loading() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="h-8 w-48 bg-slate-200 rounded-full" />
      <div className="grid grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 bg-white border border-slate-200 rounded-2xl" />
        ))}
      </div>
      <div className="h-20 bg-white border border-slate-200 rounded-2xl" />
      <div className="h-96 bg-white border border-slate-200 rounded-2xl" />
    </div>
  );
}
