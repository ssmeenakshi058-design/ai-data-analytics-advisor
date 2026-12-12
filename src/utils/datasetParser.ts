import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import type { ParsedDataset } from '../types/analytics';

const ALLOWED_EXTENSIONS = new Set(['csv', 'xls', 'xlsx']);
const MAX_FILE_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB client-side safety guard

const RESERVED_OBJECT_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function sanitizeHeaderName(raw: unknown, index: number, used: Set<string>): string {
  const rawBase = String(raw ?? '').trim() || `Column_${index + 1}`;
  const base = RESERVED_OBJECT_KEYS.has(rawBase.toLowerCase()) ? `Field_${rawBase}` : rawBase;
  let candidate = base;
  let suffix = 2;
  while (used.has(candidate)) {
    candidate = `${base}_${suffix}`;
    suffix += 1;
  }
  used.add(candidate);
  return candidate;
}

function normalizeRowsFromMatrix(
  matrix: unknown[][]
): { headers: string[]; rows: Record<string, unknown>[] } {
  // Drop completely empty leading rows
  let headerRowIdx = 0;
  while (
    headerRowIdx < matrix.length &&
    matrix[headerRowIdx].every(
      (cell) => cell === null || cell === undefined || String(cell).trim() === ''
    )
  ) {
    headerRowIdx += 1;
  }

  if (headerRowIdx >= matrix.length) {
    throw new Error('The uploaded file appears to be empty. Please upload a dataset with headers and rows.');
  }

  const rawHeaders = matrix[headerRowIdx];
  const colCount = Math.max(
    rawHeaders.length,
    ...matrix.slice(headerRowIdx + 1, headerRowIdx + 50).map((r) => (Array.isArray(r) ? r.length : 0))
  );

  if (colCount === 0) {
    throw new Error('No columns could be detected in the uploaded file.');
  }

  const usedHeaders = new Set<string>();
  const headers: string[] = [];
  for (let c = 0; c < colCount; c += 1) {
    headers.push(sanitizeHeaderName(rawHeaders[c], c, usedHeaders));
  }

  const rows: Record<string, unknown>[] = [];
  for (let r = headerRowIdx + 1; r < matrix.length; r += 1) {
    const rawRow = matrix[r];
    if (!Array.isArray(rawRow)) continue;

    let hasAnyValue = false;
    const record: Record<string, unknown> = {};
    for (let c = 0; c < headers.length; c += 1) {
      const val = c < rawRow.length ? rawRow[c] : null;
      if (val !== null && val !== undefined && String(val).trim() !== '') {
        hasAnyValue = true;
      }
      record[headers[c]] = val === undefined ? null : val;
    }

    if (hasAnyValue) {
      rows.push(record);
    }
  }

  if (rows.length === 0) {
    throw new Error('Headers were detected, but no data rows were found in this sheet.');
  }

  return { headers, rows };
}

export function parseExcelWorkbookBuffer(
  buffer: ArrayBuffer,
  fileName: string,
  fileFormat: string,
  fileSizeBytes: number,
  requestedSheetName?: string
): ParsedDataset {
  const workbook = XLSX.read(buffer, {
    type: 'array',
    cellDates: true,
    raw: false,
  });

  const availableSheets = workbook.SheetNames;
  if (!availableSheets || availableSheets.length === 0) {
    throw new Error('The Excel workbook contains no readable worksheets.');
  }

  const selectedSheet =
    requestedSheetName && availableSheets.includes(requestedSheetName)
      ? requestedSheetName
      : availableSheets[0];

  const sheet = workbook.Sheets[selectedSheet];
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: null,
    blankrows: false,
    raw: false,
  });

  const { headers, rows } = normalizeRowsFromMatrix(matrix);

  return {
    fileName,
    fileFormat,
    fileSizeBytes,
    sheetName: selectedSheet,
    availableSheets,
    headers,
    rows,
    rawWorkbookBuffer: buffer,
  };
}

export async function parseDatasetFile(file: File): Promise<ParsedDataset> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    throw new Error(
      `Unsupported file format ".${ext || 'unknown'}". Please upload a CSV (.csv) or Excel (.xls, .xlsx) file.`
    );
  }

  if (file.size === 0) {
    throw new Error('The selected file is 0 bytes. Please choose a valid dataset file.');
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new Error('File exceeds the 50 MB client processing limit. Please upload a smaller file.');
  }

  if (ext === 'csv') {
    const text = await file.text();
    const parsed = Papa.parse<unknown[]>(text, {
      header: false,
      skipEmptyLines: 'greedy',
      dynamicTyping: false,
    });

    if (parsed.errors.length > 0 && (!parsed.data || parsed.data.length === 0)) {
      throw new Error(`Could not parse CSV: ${parsed.errors[0].message}`);
    }

    const { headers, rows } = normalizeRowsFromMatrix(parsed.data);
    return {
      fileName: file.name,
      fileFormat: 'CSV',
      fileSizeBytes: file.size,
      headers,
      rows,
    };
  }

  const buffer = await file.arrayBuffer();
  return parseExcelWorkbookBuffer(
    buffer,
    file.name,
    ext.toUpperCase(),
    file.size
  );
}
