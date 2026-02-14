import { useState } from "react";

export default function AudioRecorder({ onStart, onStop, loading }) {
  const [recording, setRecording] = useState(false);

  const toggle = async () => {
    if (recording) {
      setRecording(false);
      await onStop();
    } else {
      setRecording(true);
      await onStart();
    }
  };

  return (
    <button
      onClick={toggle}
      disabled={loading && !recording}
      className={`px-6 py-3 rounded-xl font-semibold text-white transition-all duration-200 cursor-pointer ${
        recording
          ? "bg-red-500 hover:bg-red-600 animate-pulse"
          : "bg-indigo-600 hover:bg-indigo-700"
      } disabled:opacity-40`}
    >
      {recording ? "Stop Recording" : "Record"}
    </button>
  );
}
