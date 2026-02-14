export function exportTxt(result) {
  if (!result) return;
  const lines = [
    `VocalSpectrum Analysis Report`,
    `=============================`,
    `Timestamp : ${result.timestamp}`,
    `Base Frequency : ${result.base_frequency ? result.base_frequency + " Hz" : "N/A"}`,
    ``,
    `Dominant Harmonics:`,
    ...result.dominant_harmonics.map(
      (h, i) => `  ${i + 1}. ${h.frequency} Hz  (magnitude: ${h.magnitude})`
    ),
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `vocalspectrum_${Date.now()}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}
