import { useCallback } from "react";

export default function FileUploader({ onFile, loading }) {
  const handleDrop = useCallback(
    (e) => {
      e.preventDefault();
      const file = e.dataTransfer?.files?.[0];
      if (file) onFile(file);
    },
    [onFile]
  );

  const handleChange = (e) => {
    const file = e.target.files?.[0];
    if (file) onFile(file);
  };

  return (
    <div
      onDrop={handleDrop}
      onDragOver={(e) => e.preventDefault()}
      className="relative border-2 border-dashed border-slate-500 rounded-xl p-8 text-center
                 hover:border-indigo-400 transition-colors cursor-pointer"
    >
      <input
        type="file"
        accept="audio/*"
        onChange={handleChange}
        disabled={loading}
        className="absolute inset-0 opacity-0 cursor-pointer"
      />
      <p className="text-slate-400 text-sm">
        Drag &amp; drop an audio file here, or <span className="text-indigo-400 underline">browse</span>
      </p>
      <p className="text-slate-500 text-xs mt-1">MP3, WAV, WEBM supported</p>
    </div>
  );
}
