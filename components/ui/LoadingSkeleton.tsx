export function KPISkeleton() {
  return (
    <div className="animate-pulse bg-gray-800/80 rounded-2xl p-5 border border-gray-700/50 h-28">
      <div className="flex items-center justify-between mb-3">
        <div className="w-8 h-8 rounded-lg bg-gray-700" />
        <div className="w-16 h-4 rounded bg-gray-700" />
      </div>
      <div className="w-24 h-7 rounded bg-gray-700 mb-2" />
      <div className="w-32 h-3 rounded bg-gray-700" />
    </div>
  );
}

export function ChartSkeleton() {
  return (
    <div className="animate-pulse bg-gray-800/80 rounded-2xl border border-gray-700/50 overflow-hidden">
      <div className="p-5 border-b border-gray-700/50">
        <div className="w-48 h-5 rounded bg-gray-700 mb-2" />
        <div className="w-64 h-3 rounded bg-gray-700" />
      </div>
      <div className="p-5 h-64 flex items-end gap-2">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="flex-1 bg-gray-700 rounded-t"
            style={{ height: `${30 + Math.random() * 60}%` }}
          />
        ))}
      </div>
    </div>
  );
}

export function MessageSkeleton() {
  return (
    <div className="flex gap-3 animate-pulse">
      <div className="w-8 h-8 rounded-full bg-gray-700 flex-shrink-0" />
      <div className="flex-1 space-y-2">
        <div className="w-3/4 h-4 rounded bg-gray-700" />
        <div className="w-1/2 h-4 rounded bg-gray-700" />
      </div>
    </div>
  );
}
