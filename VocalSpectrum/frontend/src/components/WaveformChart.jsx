import { useMemo } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

export default function WaveformChart({ waveform }) {
  if (!waveform) return null;

  const data = useMemo(
    () =>
      waveform.time.map((t, i) => ({
        time: +t.toFixed(4),
        amp: +waveform.amplitude[i].toFixed(4),
      })),
    [waveform]
  );

  return (
    <div className="bg-slate-800/60 rounded-2xl p-4">
      <h3 className="text-sm font-semibold text-slate-300 mb-2">Waveform (Time Domain)</h3>
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
          <XAxis
            dataKey="time"
            tick={{ fontSize: 10, fill: "#94a3b8" }}
            label={{ value: "Time (s)", position: "insideBottom", offset: -2, fill: "#94a3b8", fontSize: 11 }}
          />
          <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} />
          <Tooltip contentStyle={{ backgroundColor: "#1e293b", border: "none", borderRadius: 8, fontSize: 12 }} />
          <Line type="monotone" dataKey="amp" stroke="#818cf8" dot={false} strokeWidth={1} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
