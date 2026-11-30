import Papa from "papaparse";

export interface ParsedCsv {
  headers: string[];
  rows: Record<string, string>[];
  /** Parser-level problems (malformed quotes, ragged rows...). */
  errors: string[];
}

export const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB: far above a typical monthly export
export const MAX_ROWS = 20_000;

export class CsvInputError extends Error {}

/** Parse CSV text entirely in memory (browser or Node). Never executes cell content. */
export function parseCsvText(text: string): ParsedCsv {
  if (text.length > MAX_FILE_BYTES) {
    throw new CsvInputError("This file is larger than 5 MB. Export a shorter date range and try again.");
  }
  const clean = text.replace(/^﻿/, "");
  if (clean.trim() === "") throw new CsvInputError("This file is empty.");

  const result = Papa.parse<Record<string, string>>(clean, {
    header: true,
    skipEmptyLines: "greedy",
    transformHeader: (h) => h.trim(),
    transform: (v) => (typeof v === "string" ? v.trim() : v),
  });

  const headers = (result.meta.fields ?? []).filter((h) => h !== "");
  if (headers.length < 2) {
    throw new CsvInputError(
      "We couldn't find column headers. Make sure the first row of the CSV contains column names.",
    );
  }
  const dupes = headers.filter((h, i) => headers.indexOf(h) !== i);
  const errors = result.errors.slice(0, 20).map((e) => {
    const row = typeof e.row === "number" ? ` (row ${e.row + 1})` : "";
    return `${e.message}${row}`;
  });
  if (dupes.length) errors.push(`Duplicate column names: ${[...new Set(dupes)].join(", ")}`);

  const rows = result.data.filter((r) => Object.values(r).some((v) => typeof v === "string" && v !== ""));
  if (rows.length > MAX_ROWS) {
    throw new CsvInputError(`This file has more than ${MAX_ROWS.toLocaleString("en-US")} rows. Split it by date range.`);
  }
  if (rows.length === 0) throw new CsvInputError("The file has headers but no data rows.");
  return { headers, rows, errors };
}
