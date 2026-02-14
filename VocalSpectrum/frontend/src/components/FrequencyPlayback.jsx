import { useRef, useState, useEffect, useCallback } from "react";

const WAVE_TYPES = ["sine", "triangle", "square", "sawtooth"];

export default function FrequencyPlayback({ baseFrequency, harmonics = [] }) {
  const allTones = [];
  if (baseFrequency)
    allTones.push({ label: "F0", freq: baseFrequency, color: "yellow" });
  harmonics.forEach((h, i) =>
    allTones.push({ label: `H${i + 1}`, freq: h.frequency, color: "pink" })
  );

  const [customFreq, setCustomFreq] = useState(baseFrequency || 220);
  const [selected, setSelected] = useState(new Set());
  const [soloPlaying, setSoloPlaying] = useState(null);
  const [harmonyPlaying, setHarmonyPlaying] = useState(false);
  const [customPlaying, setCustomPlaying] = useState(false);
  const [volume, setVolume] = useState(0.3);
  const [waveType, setWaveType] = useState("sine");

  const ctxRef = useRef(null);
  const masterGainRef = useRef(null);
  const activeOscRef = useRef([]);

  useEffect(() => {
    if (baseFrequency) setCustomFreq(baseFrequency);
  }, [baseFrequency]);

  useEffect(() => {
    setSelected(new Set(allTones.map((_, i) => i)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseFrequency, harmonics.length]);

  const getCtx = useCallback(() => {
    if (!ctxRef.current) {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const master = ctx.createGain();
      master.gain.setValueAtTime(volume, ctx.currentTime);
      master.connect(ctx.destination);
      ctxRef.current = ctx;
      masterGainRef.current = master;
    }
    if (ctxRef.current.state === "suspended") ctxRef.current.resume();
    return { ctx: ctxRef.current, master: masterGainRef.current };
  }, [volume]);

  const startOscillators = useCallback(
    (freqs) => {
      stopAll();
      const { ctx, master } = getCtx();
      const perOscGain = Math.min(0.6, 1 / Math.max(freqs.length, 1));

      const nodes = freqs.map((f) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = waveType;
        osc.frequency.setValueAtTime(f, ctx.currentTime);
        gain.gain.setValueAtTime(perOscGain, ctx.currentTime);
        osc.connect(gain).connect(master);
        osc.start();
        return { osc, gain };
      });

      activeOscRef.current = nodes;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [getCtx, waveType]
  );

  const stopAll = useCallback(() => {
    activeOscRef.current.forEach(({ osc }) => {
      try { osc.stop(); } catch { /* already stopped */ }
    });
    activeOscRef.current = [];
    setSoloPlaying(null);
    setHarmonyPlaying(false);
    setCustomPlaying(false);
  }, []);

  useEffect(() => {
    if (masterGainRef.current && ctxRef.current) {
      masterGainRef.current.gain.setValueAtTime(volume, ctxRef.current.currentTime);
    }
  }, [volume]);

  useEffect(() => () => stopAll(), [stopAll]);

  const toggleSelected = (i) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(i) ? next.delete(i) : next.add(i);
      return next;
    });
  };

  const toggleSolo = (i) => {
    if (soloPlaying === i) {
      stopAll();
    } else {
      startOscillators([allTones[i].freq]);
      setSoloPlaying(i);
      setHarmonyPlaying(false);
      setCustomPlaying(false);
    }
  };

  const toggleHarmony = () => {
    if (harmonyPlaying) {
      stopAll();
    } else {
      const freqs = allTones.filter((_, i) => selected.has(i)).map((t) => t.freq);
      if (freqs.length === 0) return;
      startOscillators(freqs);
      setHarmonyPlaying(true);
      setSoloPlaying(null);
      setCustomPlaying(false);
    }
  };

  const toggleCustom = () => {
    if (customPlaying) {
      stopAll();
    } else {
      startOscillators([customFreq]);
      setCustomPlaying(true);
      setSoloPlaying(null);
      setHarmonyPlaying(false);
    }
  };

  return (
    <div className="bg-slate-800/60 rounded-2xl p-5 space-y-4">
      <h3 className="text-sm font-semibold text-slate-300">Frequency Playback</h3>

      <div className="flex flex-wrap items-center gap-3">
        <span className="text-[11px] text-slate-500 uppercase tracking-wider">Wave</span>
        {WAVE_TYPES.map((w) => (
          <button
            key={w}
            onClick={() => setWaveType(w)}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
              waveType === w
                ? "bg-indigo-600 text-white"
                : "bg-slate-700 text-slate-400 hover:bg-slate-600"
            }`}
          >
            {w}
          </button>
        ))}

        <span className="ml-auto text-[11px] text-slate-500 uppercase tracking-wider">Vol</span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.01}
          value={volume}
          onChange={(e) => setVolume(+e.target.value)}
          className="w-24 accent-indigo-500"
        />
        <span className="text-xs text-slate-400 w-8 text-right">
          {Math.round(volume * 100)}%
        </span>
      </div>

      {allTones.length > 0 && (
        <div className="space-y-2">
          <p className="text-[11px] text-slate-500 uppercase tracking-wider">
            Detected tones — select which to include in harmony
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {allTones.map((t, i) => {
              const isActive = soloPlaying === i;
              const colorClasses =
                t.color === "yellow"
                  ? "border-yellow-500/40 bg-yellow-500/5"
                  : "border-pink-500/40 bg-pink-500/5";

              return (
                <div
                  key={i}
                  className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 transition ${colorClasses}`}
                >
                  <input
                    type="checkbox"
                    checked={selected.has(i)}
                    onChange={() => toggleSelected(i)}
                    className="accent-indigo-500 cursor-pointer"
                  />

                  <span
                    className={`text-xs font-bold ${
                      t.color === "yellow" ? "text-yellow-400" : "text-pink-300"
                    }`}
                  >
                    {t.label}
                  </span>
                  <span className="text-sm text-slate-200 font-mono">{t.freq} Hz</span>

                  <button
                    onClick={() => toggleSolo(i)}
                    className={`ml-auto text-[11px] px-3 py-1 rounded-lg font-semibold transition cursor-pointer ${
                      isActive
                        ? "bg-red-500 text-white"
                        : "bg-slate-700 text-slate-300 hover:bg-slate-600"
                    }`}
                  >
                    {isActive ? "Stop" : "Play"}
                  </button>
                </div>
              );
            })}
          </div>

          <button
            onClick={toggleHarmony}
            disabled={selected.size === 0}
            className={`w-full py-2.5 rounded-xl font-semibold text-sm transition cursor-pointer ${
              harmonyPlaying
                ? "bg-red-500 hover:bg-red-600 text-white"
                : selected.size === 0
                ? "bg-slate-700 text-slate-500 cursor-not-allowed"
                : "bg-indigo-600 hover:bg-indigo-700 text-white"
            }`}
          >
            {harmonyPlaying
              ? `Stop Harmony (${selected.size} tones)`
              : `Play Harmony — ${selected.size} tone${selected.size !== 1 ? "s" : ""}`}
          </button>
        </div>
      )}

      <div className="border-t border-slate-700 pt-3 space-y-2">
        <p className="text-[11px] text-slate-500 uppercase tracking-wider">Custom frequency</p>
        <div className="flex items-center gap-3">
          <input
            type="number"
            min={20}
            max={8000}
            step={1}
            value={customFreq}
            onChange={(e) => setCustomFreq(+e.target.value)}
            className="w-28 bg-slate-700 text-white text-center rounded-lg px-3 py-2 text-sm outline-none
                       focus:ring-2 focus:ring-indigo-500"
          />
          <span className="text-xs text-slate-400">Hz</span>
          <button
            onClick={toggleCustom}
            className={`px-5 py-2 rounded-xl font-semibold text-white text-sm transition cursor-pointer ${
              customPlaying
                ? "bg-red-500 hover:bg-red-600"
                : "bg-emerald-600 hover:bg-emerald-700"
            }`}
          >
          {customPlaying ? "Stop" : "Play"}
          </button>
        </div>
      </div>
    </div>
  );
}
