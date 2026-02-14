# VocalSpectrum

Audio frequency analyzer. Record or upload audio, extract the base frequency and dominant harmonics, visualize the waveform and spectrum, play back detected tones individually or as a chord.

**v1.0.1**

## Architecture

```
browser ──POST /analyze──▶ FastAPI backend ──▶ JSON response ──▶ React frontend renders charts
                           (librosa + numpy)
```

- **Backend** — Python / FastAPI. Single endpoint: `POST /analyze?duration=N`.
- **Frontend** — React (Vite) + Tailwind CSS + Recharts + wavesurfer.js.

## Analysis Pipeline

### 1. Audio Decoding

All uploads are normalized to **mono 22 050 Hz WAV** before analysis.

| Step | Method |
|------|--------|
| Direct read | `soundfile` (libsndfile) — handles WAV, FLAC, OGG-Vorbis |
| Fallback | `ffmpeg` subprocess via `imageio-ffmpeg` — handles WebM, MP3, MP4, Opus, M4A |

Browser recordings use `MediaRecorder` which produces `audio/webm`. This format is not supported by `soundfile`, so the ffmpeg fallback converts it to WAV before processing.

### 2. Base Frequency Estimation — pYIN

The fundamental frequency (F0) is estimated using **pYIN** (probabilistic YIN), a pitch-tracking algorithm from `librosa.pyin`.

**How pYIN works:**

1. **YIN autocorrelation** — For each analysis frame, computes a difference function between the signal and a delayed copy of itself. The lag at which the difference is minimized corresponds to the period of the fundamental.
2. **Probabilistic multi-pitch candidates** — Instead of picking a single lag per frame, pYIN maintains multiple pitch candidates with associated probabilities using a Beta distribution threshold.
3. **HMM smoothing** — A Hidden Markov Model transitions between pitch candidates across frames, enforcing temporal continuity and rejecting octave errors.
4. **Voiced/unvoiced classification** — Each frame is classified as voiced or unvoiced based on the aperiodicity measure.

Parameters used: `fmin=C2 (65.4 Hz)`, `fmax=C7 (2093 Hz)`, `sr=22050`.

The reported base frequency is the **median of all voiced frames**, which is robust to brief unvoiced segments.

### 3. Dominant Harmonics — FFT Peak Picking

A real-valued FFT (`numpy.fft.rfft`) is computed over the full analysis window.

**Peak extraction:**

1. Compute magnitude spectrum: `|FFT(y)| / N`.
2. Zero the DC component (index 0).
3. Iteratively pick the index of the global maximum.
4. After each pick, zero out a neighborhood of ±20 Hz to prevent picking the same spectral lobe twice.
5. Repeat for 5 peaks. Sort by frequency.

The 20 Hz exclusion zone is `min_gap = 20 * N / sr` bins, which guarantees at least 20 Hz separation between reported harmonics.

### 4. Chart Downsampling

Both waveform and spectrum arrays are downsampled to a maximum of **2 000 points** via uniform stride (`step = max(1, len / 2000)`). This keeps the JSON payload small and the frontend responsive without losing visible detail at chart resolution.

### 5. Frequency Playback — Web Audio API

Detected tones are played back using `OscillatorNode` instances routed through individual `GainNode` nodes into a shared master gain.

- **Solo mode** — single oscillator at the selected frequency.
- **Harmony mode** — one oscillator per selected tone, gain per-oscillator scaled as `min(0.6, 1/count)` to prevent clipping.
- **Wave types** — sine, triangle, square, sawtooth.

## Setup

### Backend

```
cd backend
python -m venv .venv
.venv\Scripts\activate        # Windows
pip install -r requirements.txt
uvicorn main:app --reload
```

Runs on `http://127.0.0.1:8000`.

### Frontend

```
cd frontend
npm install
npm run dev
```

Runs on `http://localhost:5173`. The Vite dev server proxies `/analyze` to the backend.

For production builds, set `VITE_API_URL` to the deployed backend URL:

```
VITE_API_URL=https://vocalspectrum-api.onrender.com npm run build
```

## Deploy (Render)

Both `backend/render.yaml` and `frontend/render.yaml` are included. Create two services on Render:

1. **vocalspectrum-api** — Python web service from `backend/`.
2. **vocalspectrum-ui** — Static site from `frontend/`. Set `VITE_API_URL` to the backend URL.

## Dependencies

### Backend

| Package | Purpose |
|---------|---------|
| fastapi | HTTP API |
| uvicorn | ASGI server |
| librosa | pYIN pitch estimation, resampling |
| numpy | FFT, array operations |
| soundfile | Audio I/O (libsndfile) |
| scipy | librosa dependency |
| imageio-ffmpeg | Bundled ffmpeg binary for format conversion |

### Frontend

| Package | Purpose |
|---------|---------|
| react | UI |
| recharts | Waveform and spectrum charts |
| wavesurfer.js | Audio playback with waveform visualization |
| axios | HTTP client |
| tailwindcss | Styling |

## License

MIT
