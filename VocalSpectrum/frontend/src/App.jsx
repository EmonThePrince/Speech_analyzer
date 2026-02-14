import useAudioAnalysis from "./hooks/useAudioAnalysis";
import AudioRecorder from "./components/AudioRecorder";
import FileUploader from "./components/FileUploader";
import AudioPlayer from "./components/AudioPlayer";
import WaveformChart from "./components/WaveformChart";
import SpectrumChart from "./components/SpectrumChart";
import SummaryCard from "./components/SummaryCard";
import FrequencyPlayback from "./components/FrequencyPlayback";
import ExportButton from "./components/ExportButton";

const DURATION_OPTIONS = [
  { value: 10, label: "10 s", note: "Fast" },
  { value: 30, label: "30 s", note: "Slower" },
  { value: 60, label: "60 s", note: "Detailed" },
];

function App() {
  const {
    result, loading, error, audioUrl,
    duration, setDuration,
    analyzeFile, startRecording, stopRecording,
  } = useAudioAnalysis();

  return (
    <div className="min-h-screen bg-slate-950 text-white font-sans relative">
      <div className="glow-bg" />

      <header className="pt-10 pb-6 text-center relative z-10 fade-in">
        <h1 className="text-4xl font-extrabold tracking-tight bg-linear-to-r from-indigo-400 to-pink-400 bg-clip-text text-transparent drop-shadow-sm">
          VocalSpectrum
        </h1>
        <p className="text-slate-400 text-sm mt-1">
          Analyze your voice &mdash; frequencies, harmonics &amp; more
        </p>
        <div className="mx-auto mt-4 w-24 h-px bg-linear-to-r from-transparent via-slate-600 to-transparent" />
      </header>

      <main className="max-w-3xl mx-auto px-4 pb-16 space-y-6 relative z-10">
        <section className="bg-slate-800/40 rounded-2xl p-4 space-y-2">
          <p className="text-xs text-slate-400">
            Analysis window &mdash; only the first <strong>{duration}s</strong> of audio will be processed.
          </p>
          <div className="flex gap-2">
            {DURATION_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setDuration(opt.value)}
                className={`px-4 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                  duration === opt.value
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-700 text-slate-300 hover:bg-slate-600"
                }`}
              >
                {opt.label}
                <span className="ml-1 text-slate-400 text-[10px]">({opt.note})</span>
              </button>
            ))}
          </div>
          {duration > 10 && (
            <p className="text-[11px] text-amber-400">
              Analyzing more than 10 s is more accurate but significantly slower.
            </p>
          )}
        </section>

        <section className="flex flex-col sm:flex-row items-center gap-4">
          <AudioRecorder onStart={startRecording} onStop={stopRecording} loading={loading} />
          <span className="text-slate-500 text-xs">or</span>
          <div className="flex-1 w-full">
            <FileUploader onFile={(f) => analyzeFile(f)} loading={loading} />
          </div>
        </section>

        {loading && (
          <p className="text-center text-indigo-400 animate-pulse text-sm">
            Analyzing{duration > 10 ? ` ${duration}s of` : ""} audio{duration > 10 ? " — this may take a moment" : ""}...
          </p>
        )}
        {error && <p className="text-center text-red-400 text-sm">{error}</p>}

        {result && (
          <>
            <div className="text-xs text-slate-400 bg-slate-800/40 rounded-xl px-4 py-2 text-center fade-in fade-in-d1">
              Analyzed <strong className="text-slate-200">{result.duration_analyzed}s</strong> of{" "}
              <strong className="text-slate-200">{result.total_duration}s</strong> total audio.
              {result.total_duration > result.duration_analyzed && (
                <span className="text-indigo-400 ml-1">
                  Select a longer window above and re-upload to analyze more.
                </span>
              )}
            </div>

            <div className="fade-in fade-in-d2">
              <SummaryCard
                baseFrequency={result.base_frequency}
                harmonics={result.dominant_harmonics}
              />
            </div>

            <div className="fade-in fade-in-d3">
              <AudioPlayer audioUrl={audioUrl} />
            </div>

            <div className="grid gap-4 md:grid-cols-2 fade-in fade-in-d4">
              <WaveformChart waveform={result.waveform} />
              <SpectrumChart
                spectrum={result.spectrum}
                baseFrequency={result.base_frequency}
                harmonics={result.dominant_harmonics}
              />
            </div>

            <div className="fade-in fade-in-d5">
              <FrequencyPlayback
                baseFrequency={result.base_frequency}
                harmonics={result.dominant_harmonics}
              />
            </div>

            <div className="text-center fade-in fade-in-d6">
              <ExportButton result={result} />
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default App;
