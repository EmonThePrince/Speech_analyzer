import { useRef, useState, useEffect, useCallback } from "react";
import WaveSurfer from "wavesurfer.js";

export default function AudioPlayer({ audioUrl }) {
  const containerRef = useRef(null);
  const wsRef = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [ready, setReady] = useState(false);

  // Create / recreate wavesurfer when the audio URL changes
  useEffect(() => {
    if (!audioUrl || !containerRef.current) return;

    // Destroy previous instance
    if (wsRef.current) {
      wsRef.current.destroy();
      wsRef.current = null;
    }

    setReady(false);
    setPlaying(false);
    setCurrentTime(0);
    setDuration(0);

    const ws = WaveSurfer.create({
      container: containerRef.current,
      waveColor: "#475569",
      progressColor: "#818cf8",
      cursorColor: "#facc15",
      cursorWidth: 2,
      barWidth: 2,
      barGap: 1,
      barRadius: 2,
      height: 100,
      normalize: true,
      dragToSeek: true,
      hideScrollbar: true,
      backend: "WebAudio",
    });

    ws.load(audioUrl);

    ws.on("ready", () => {
      setDuration(ws.getDuration());
      setReady(true);
    });

    ws.on("audioprocess", () => {
      setCurrentTime(ws.getCurrentTime());
    });

    ws.on("seeking", () => {
      setCurrentTime(ws.getCurrentTime());
    });

    ws.on("play", () => setPlaying(true));
    ws.on("pause", () => setPlaying(false));
    ws.on("finish", () => {
      setPlaying(false);
      setCurrentTime(0);
    });

    wsRef.current = ws;

    return () => {
      ws.destroy();
      wsRef.current = null;
    };
  }, [audioUrl]);

  const togglePlay = useCallback(() => {
    wsRef.current?.playPause();
  }, []);

  const fmt = (t) => {
    if (!t || !isFinite(t)) return "0:00";
    const m = Math.floor(t / 60);
    const s = Math.floor(t % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  };

  if (!audioUrl) return null;

  return (
    <div className="bg-slate-800/60 rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-300">Audio Playback</h3>
        <button
          onClick={togglePlay}
          disabled={!ready}
          className={`px-4 py-1.5 text-xs rounded-lg font-semibold transition cursor-pointer disabled:opacity-40 ${
            playing
              ? "bg-red-500 hover:bg-red-600 text-white"
              : "bg-indigo-600 hover:bg-indigo-700 text-white"
          }`}
        >
          {playing ? "Pause" : "Play"}
        </button>
      </div>

      {/* Wavesurfer waveform container */}
      <div
        ref={containerRef}
        className="w-full rounded-lg overflow-hidden bg-slate-900/50 cursor-pointer"
      />

      {/* Loading state */}
      {!ready && (
        <p className="text-xs text-slate-500 text-center animate-pulse">
          Loading waveform…
        </p>
      )}

      {/* Time display */}
      <div className="flex justify-between text-[11px] text-slate-400 px-0.5">
        <span>{fmt(currentTime)}</span>
        <span className="text-slate-500">Click or drag anywhere on the waveform to seek</span>
        <span>{fmt(duration)}</span>
      </div>
    </div>
  );
}
