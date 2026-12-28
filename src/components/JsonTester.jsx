// src/components/JsonTester.jsx
import React, { useState, useEffect } from 'react';
import { EMPTY_JSON, INVALID_JSON, generateVeryLongJson } from '../data/testPresets';

export default function JsonTester({ rawJson, onApply, onResetDefault }) {
  const [draft, setDraft] = useState(rawJson);

  useEffect(() => {
    setDraft(rawJson);
  }, [rawJson]);

  function handleFileUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      setDraft(text);
      onApply(text);
    };
    reader.readAsText(file);
  }

  return (
    <section
      id="json-tester"
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Custom JSON &amp; Edge-Case Tester</h2>
          <p className="text-xs text-slate-500">
            Paste any filings JSON, upload a file, or click a preset to test error and scale handling.
          </p>
        </div>

        <label className="cursor-pointer self-start rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
          Upload .json
          <input type="file" accept=".json,application/json" onChange={handleFileUpload} className="hidden" />
        </label>
      </div>

      {/* Quick Edge-Case Buttons */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onResetDefault}
          className="rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800"
        >
          Reset to Default
        </button>
        <button
          type="button"
          onClick={() => onApply(EMPTY_JSON)}
          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Test: Empty
        </button>
        <button
          type="button"
          onClick={() => onApply(INVALID_JSON)}
          className="rounded-md border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-800 hover:bg-rose-100"
        >
          Test: Invalid JSON
        </button>
        <button
          type="button"
          onClick={() => onApply(generateVeryLongJson())}
          className="rounded-md border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100"
        >
          Test: Very Long Input (121 filings)
        </button>
      </div>

      <textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        rows={8}
        spellCheck={false}
        placeholder="Paste company filings JSON here..."
        className="w-full rounded-lg border border-slate-300 bg-slate-50 p-3 font-mono text-xs text-slate-800 focus:border-slate-900 focus:bg-white focus:outline-none"
      />

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => onApply(draft)}
          className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 transition"
        >
          Apply JSON
        </button>
      </div>
    </section>
  );
}