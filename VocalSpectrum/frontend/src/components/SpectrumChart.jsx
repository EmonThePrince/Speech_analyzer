import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from "recharts";

export default function SpectrumChart({ spectrum, baseFrequency, harmonics }) {
  if (!spectrum) return null;

  // Limit display to 0-5000 Hz for clarity
  const maxFreq = 5000;
  const data = spectrum.frequency
    .map((f, i) => ({ freq: +f.toFixed(1), mag: +spectrum.magnitude[i].toFixed(6) }))
    .filter((d) => d.freq <= maxFreq);

  return (
    <div className="bg-slate-800/60 rounded-2xl p-4">
      <h3 className="text-sm font-semibold text-slate-300 mb-2">Frequency Spectrum</h3>
      <ResponsiveContainer width="100%" height={220}>
        <AreaChart data={data}>
          <defs>
            <linearGradient id="grad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#818cf8" stopOpacity={0.5} />
              <stop offset="100%" stopColor="#818cf8" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
          <XAxis dataKey="freq" tick={{ fontSize: 10, fill: "#94a3b8" }} label={{ value: "Frequency (Hz)", position: "insideBottom", offset: -2, fill: "#94a3b8", fontSize: 11 }} />
          <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} />
          <Tooltip contentStyle={{ backgroundColor: "#1e293b", border: "none", borderRadius: 8, fontSize: 12 }} />
          {baseFrequency && (
            <ReferenceLine x={+baseFrequency.toFixed(1)} stroke="#facc15" strokeDasharray="4 4" label={{ value: "F₀", fill: "#facc15", fontSize: 12, position: "top" }} />
          )}
          {harmonics?.map((h, i) => (
            <ReferenceLine key={i} x={+h.frequency.toFixed(1)} stroke="#f472b6" strokeDasharray="2 2" label={{ value: `H${i + 1}`, fill: "#f472b6", fontSize: 10, position: "top" }} />
          ))}
          <Area type="monotone" dataKey="mag" stroke="#818cf8" fill="url(#grad)" strokeWidth={1} dot={false} />
        </AreaChart>
      </ResponsiveContainer>
      <div className="flex gap-4 mt-2 text-xs text-slate-400">
        <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-yellow-400 inline-block" /> Base Freq (F₀)</span>
        <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-pink-400 inline-block" /> Harmonics</span>
      </div>
    </div>
  );
}
