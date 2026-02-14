export default function SummaryCard({ baseFrequency, harmonics }) {
  if (baseFrequency == null) return null;

  return (
    <div className="bg-slate-800/60 rounded-2xl p-5 space-y-3">
      <h3 className="text-sm font-semibold text-slate-300">Analysis Summary</h3>
      <div className="flex items-baseline gap-2">
        <span className="text-3xl font-bold text-yellow-400">{baseFrequency} Hz</span>
        <span className="text-xs text-slate-400">Base Frequency (F₀)</span>
      </div>
      {harmonics?.length > 0 && (
        <div>
          <p className="text-xs text-slate-400 mb-1">Top {harmonics.length} Dominant Harmonics</p>
          <div className="flex flex-wrap gap-2">
            {harmonics.map((h, i) => (
              <span
                key={i}
                className="bg-pink-500/20 text-pink-300 text-xs px-3 py-1 rounded-full"
              >
                H{i + 1}: {h.frequency} Hz
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
