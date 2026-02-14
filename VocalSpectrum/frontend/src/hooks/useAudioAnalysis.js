import { useState, useRef, useCallback } from "react";
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "";

export default function useAudioAnalysis() {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);
  const [duration, setDuration] = useState(10);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);

  const analyzeFile = useCallback(async (file, dur) => {
    setLoading(true);
    setError(null);
    // Create a playback URL for the uploaded/recorded file
    setAudioUrl(URL.createObjectURL(file));
    try {
      const useDur = dur ?? duration;
      const form = new FormData();
      form.append("file", file);
      const { data } = await axios.post(
        `${API_URL}/analyze?duration=${useDur}`,
        form,
        { headers: { "Content-Type": "multipart/form-data" } }
      );
      setResult(data);
    } catch (err) {
      setError(err?.response?.data?.detail || "Analysis failed.");
    } finally {
      setLoading(false);
    }
  }, [duration]);

  const startRecording = useCallback(async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream, { mimeType: "audio/webm" });
      chunksRef.current = [];
      recorder.ondataavailable = (e) => chunksRef.current.push(e.data);
      recorder.start();
      mediaRecorderRef.current = recorder;
    } catch {
      setError("Microphone access denied.");
    }
  }, []);

  const stopRecording = useCallback(async () => {
    return new Promise((resolve) => {
      const recorder = mediaRecorderRef.current;
      if (!recorder) return resolve();
      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const file = new File([blob], "recording.webm", { type: "audio/webm" });
        recorder.stream.getTracks().forEach((t) => t.stop());
        await analyzeFile(file);
        resolve();
      };
      recorder.stop();
    });
  }, [analyzeFile]);

  return {
    result, loading, error, audioUrl,
    duration, setDuration,
    analyzeFile, startRecording, stopRecording,
  };
}
