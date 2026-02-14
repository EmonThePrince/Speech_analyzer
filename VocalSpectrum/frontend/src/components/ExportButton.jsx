import { exportTxt } from "../utils/exportTxt";

export default function ExportButton({ result }) {
  if (!result) return null;

  return (
    <button
      onClick={() => exportTxt(result)}
      className="px-5 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-slate-200
                 text-sm font-semibold transition cursor-pointer"
    >
      Export .txt
    </button>
  );
}
