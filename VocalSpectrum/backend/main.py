import io
import os
import subprocess
import tempfile
import datetime
import numpy as np
import soundfile as sf
import librosa
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

_ffmpeg_exe = None
try:
    import imageio_ffmpeg
    _ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
except Exception:
    _ffmpeg_exe = "ffmpeg"

app = FastAPI(title="VocalSpectrum API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

MAX_DURATION_DEFAULT = 10
MAX_DURATION_LIMIT = 60
TARGET_SR = 22050

EXT_MAP = {
    "audio/webm": ".webm",
    "audio/ogg": ".ogg",
    "audio/mpeg": ".mp3",
    "audio/mp3": ".mp3",
    "audio/wav": ".wav",
    "audio/x-wav": ".wav",
    "audio/mp4": ".mp4",
    "audio/x-m4a": ".m4a",
    "application/octet-stream": ".webm",
}


def _ffmpeg_to_wav(audio_bytes: bytes, input_ext: str = ".webm") -> bytes:
    if not _ffmpeg_exe:
        raise RuntimeError("ffmpeg not found")

    in_path = out_path = None
    try:
        fd_in, in_path = tempfile.mkstemp(suffix=input_ext)
        os.write(fd_in, audio_bytes)
        os.close(fd_in)

        fd_out, out_path = tempfile.mkstemp(suffix=".wav")
        os.close(fd_out)

        cmd = [
            _ffmpeg_exe, "-y",
            "-i", in_path,
            "-ac", "1",
            "-ar", str(TARGET_SR),
            "-sample_fmt", "s16",
            out_path,
        ]
        result = subprocess.run(cmd, capture_output=True, timeout=30)
        if result.returncode != 0:
            raise RuntimeError(result.stderr.decode(errors="replace"))

        with open(out_path, "rb") as f:
            return f.read()
    finally:
        if in_path and os.path.exists(in_path):
            os.unlink(in_path)
        if out_path and os.path.exists(out_path):
            os.unlink(out_path)


def _load_audio(audio_bytes: bytes, content_type: str | None) -> tuple[np.ndarray, int]:
    try:
        y, sr = sf.read(io.BytesIO(audio_bytes), dtype="float32")
        if y.ndim > 1:
            y = np.mean(y, axis=1)
        if sr != TARGET_SR:
            y = librosa.resample(y, orig_sr=sr, target_sr=TARGET_SR)
        return y, TARGET_SR
    except Exception:
        pass

    ext = EXT_MAP.get(content_type, ".webm")
    try:
        wav_bytes = _ffmpeg_to_wav(audio_bytes, input_ext=ext)
        y, sr = sf.read(io.BytesIO(wav_bytes), dtype="float32")
        if y.ndim > 1:
            y = np.mean(y, axis=1)
        if sr != TARGET_SR:
            y = librosa.resample(y, orig_sr=sr, target_sr=TARGET_SR)
        return y, TARGET_SR
    except Exception:
        pass

    raise HTTPException(
        status_code=400,
        detail="Unable to decode audio file.",
    )


def process_audio(audio_bytes: bytes, content_type: str | None, duration: int = 10) -> dict:
    y, sr = _load_audio(audio_bytes, content_type)

    max_dur = min(duration, MAX_DURATION_LIMIT)
    total_duration = round(len(y) / sr, 2)
    max_samples = sr * max_dur
    if len(y) > max_samples:
        y = y[:max_samples]
    analyzed_duration = round(len(y) / sr, 2)

    f0, voiced_flag, _ = librosa.pyin(
        y, fmin=librosa.note_to_hz("C2"), fmax=librosa.note_to_hz("C7"), sr=sr
    )
    voiced_f0 = f0[voiced_flag] if voiced_flag is not None else f0[~np.isnan(f0)]
    base_frequency = float(np.nanmedian(voiced_f0)) if len(voiced_f0) > 0 else None

    N = len(y)
    yf = np.fft.rfft(y)
    magnitudes = np.abs(yf) / N
    frequencies = np.fft.rfftfreq(N, d=1.0 / sr)

    mag_copy = magnitudes.copy()
    mag_copy[0] = 0
    min_gap = int(20 * N / sr)

    dominant_harmonics = []
    for _ in range(5):
        idx = int(np.argmax(mag_copy))
        if mag_copy[idx] == 0:
            break
        dominant_harmonics.append({
            "frequency": round(float(frequencies[idx]), 2),
            "magnitude": round(float(magnitudes[idx]), 6),
        })
        lo = max(0, idx - min_gap)
        hi = min(len(mag_copy), idx + min_gap)
        mag_copy[lo:hi] = 0

    dominant_harmonics.sort(key=lambda h: h["frequency"])

    max_points = 2000
    step_time = max(1, len(y) // max_points)
    step_freq = max(1, len(frequencies) // max_points)

    return {
        "timestamp": datetime.datetime.utcnow().isoformat() + "Z",
        "duration_analyzed": analyzed_duration,
        "total_duration": total_duration,
        "base_frequency": round(base_frequency, 2) if base_frequency else None,
        "dominant_harmonics": dominant_harmonics,
        "waveform": {
            "time": (np.arange(0, len(y), step_time) / sr).tolist(),
            "amplitude": y[::step_time].tolist(),
        },
        "spectrum": {
            "frequency": frequencies[::step_freq].tolist(),
            "magnitude": magnitudes[::step_freq].tolist(),
        },
    }


@app.get("/")
async def health():
    return {"status": "ok", "service": "VocalSpectrum API"}


@app.post("/analyze")
async def analyze(file: UploadFile = File(...), duration: int = MAX_DURATION_DEFAULT):
    if file.content_type and not any(
        t in file.content_type for t in ["audio", "octet-stream", "mpeg", "wav", "webm", "ogg"]
    ):
        raise HTTPException(status_code=400, detail=f"Unsupported content type: {file.content_type}")

    audio_bytes = await file.read()
    if len(audio_bytes) == 0:
        raise HTTPException(status_code=400, detail="Empty file received.")

    return JSONResponse(content=process_audio(audio_bytes, file.content_type, duration=duration))
