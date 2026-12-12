import type {
  CategoryFrequency,
  ColumnDataType,
  ColumnProfile,
  CorrelationPair,
  DataQualityIssue,
  DatasetProfile,
  DistributionBin,
  ParsedDataset,
} from '../types/analytics';

const MISSING_TOKENS = new Set([
  '',
  'na',
  'n/a',
  'null',
  'none',
  'nan',
  'nil',
  'undefined',
  '-',
  '--',
  '?',
]);

const BOOLEAN_TOKENS = new Set([
  'true',
  'false',
  'yes',
  'no',
  'y',
  'n',
  '0',
  '1',
]);

const STRICT_BOOLEAN_TOKENS = new Set(['true', 'false', 'yes', 'no']);

function isMissingValue(val: unknown): boolean {
  if (val === null || val === undefined) return true;
  if (typeof val === 'number') return Number.isNaN(val);
  const trimmed = String(val).trim();
  return MISSING_TOKENS.has(trimmed.toLowerCase());
}

function parseNumericValue(val: unknown): number | null {
  if (typeof val === 'number') {
    return Number.isFinite(val) ? val : null;
  }
  const str = String(val).trim();
  if (!str) return null;
  // Reject strings that look like ISO dates or slash dates
  if (/^\d{4}[-/]\d{1,2}[-/]\d{1,2}/.test(str) || /^\d{1,2}\/\d{1,2}\/\d{2,4}/.test(str)) {
    return null;
  }
  // Strip currency symbols, thousands commas, and trailing percent signs
  const cleaned = str.replace(/^[$€£¥₹\s]+/, '').replace(/,/g, '').replace(/%$/, '').trim();
  if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(cleaned)) {
    return null;
  }
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function parseDateValue(val: unknown): Date | null {
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return val;
  }
  const str = String(val).trim();
  if (str.length < 6 || str.length > 35) return null;
  // Require date-like separators or month names so plain numbers aren't parsed as dates
  const hasDatePattern =
    /^\d{4}[-/.]\d{1,2}[-/.]\d{1,2}/.test(str) ||
    /^\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}/.test(str) ||
    /^[A-Za-z]{3,9}\s+\d{1,2},?\s+\d{4}/.test(str) ||
    /^\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4}/.test(str);

  if (!hasDatePattern) return null;
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return null;
  const year = parsed.getFullYear();
  if (year < 1900 || year > 2150) return null;
  return parsed;
}

function quantile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];
  const idx = (sorted.length - 1) * p;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  const weight = idx - lo;
  return sorted[lo] * (1 - weight) + sorted[hi] * weight;
}

function roundTo(val: number, decimals = 4): number {
  const factor = 10 ** decimals;
  return Math.round(val * factor) / factor;
}

function formatCompactNumber(n: number): string {
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (Math.abs(n) >= 10_000) return `${(n / 1_000).toFixed(1)}k`;
  if (Number.isInteger(n)) return String(n);
  return n.toFixed(2);
}

function buildNumericHistogram(values: number[], binCount = 10): DistributionBin[] {
  if (values.length === 0) return [];
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (min === max) {
    return [{ label: formatCompactNumber(min), count: values.length, percentage: 100 }];
  }

  const effectiveBins = Math.min(binCount, Math.max(4, Math.ceil(Math.sqrt(values.length))));
  const step = (max - min) / effectiveBins;
  const counts = new Array<number>(effectiveBins).fill(0);

  for (const v of values) {
    let idx = Math.floor((v - min) / step);
    if (idx >= effectiveBins) idx = effectiveBins - 1;
    if (idx < 0) idx = 0;
    counts[idx] += 1;
  }

  return counts.map((count, i) => {
    const start = min + i * step;
    const end = min + (i + 1) * step;
    return {
      label: `${formatCompactNumber(start)}–${formatCompactNumber(end)}`,
      count,
      percentage: roundTo((count / values.length) * 100, 1),
    };
  });
}

function buildDateTimelineBins(dates: Date[]): DistributionBin[] {
  if (dates.length === 0) return [];
  const sorted = [...dates].sort((a, b) => a.getTime() - b.getTime());
  const spanDays =
    (sorted[sorted.length - 1].getTime() - sorted[0].getTime()) / (1000 * 60 * 60 * 24);

  const buckets = new Map<string, number>();
  for (const d of sorted) {
    let key: string;
    if (spanDays > 730) {
      key = String(d.getFullYear());
    } else if (spanDays > 60) {
      key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    } else {
      key = d.toISOString().slice(0, 10);
    }
    buckets.set(key, (buckets.get(key) ?? 0) + 1);
  }

  const entries = Array.from(buckets.entries());
  const sliced = entries.length > 14 ? entries.slice(0, 14) : entries;
  return sliced.map(([label, count]) => ({
    label,
    count,
    percentage: roundTo((count / dates.length) * 100, 1),
  }));
}

function computePearsonCorrelation(
  rows: Record<string, unknown>[],
  colA: string,
  colB: string
): number | null {
  let n = 0;
  let sumX = 0;
  let sumY = 0;
  let sumXX = 0;
  let sumYY = 0;
  let sumXY = 0;

  for (const row of rows) {
    const rawA = row[colA];
    const rawB = row[colB];
    if (isMissingValue(rawA) || isMissingValue(rawB)) continue;
    const x = parseNumericValue(rawA);
    const y = parseNumericValue(rawB);
    if (x === null || y === null) continue;
    n += 1;
    sumX += x;
    sumY += y;
    sumXX += x * x;
    sumYY += y * y;
    sumXY += x * y;
  }

  if (n < 5) return null;
  const numerator = n * sumXY - sumX * sumY;
  const denomA = n * sumXX - sumX * sumX;
  const denomB = n * sumYY - sumY * sumY;
  if (denomA <= 0 || denomB <= 0) return null;

  const r = numerator / Math.sqrt(denomA * denomB);
  return Number.isFinite(r) ? roundTo(r, 3) : null;
}

function selectRepresentativeSample(
  rows: Record<string, unknown>[],
  headers: string[],
  maxRows = 12
): Record<string, string | number | boolean | null>[] {
  if (rows.length === 0) return [];
  const count = Math.min(maxRows, rows.length);
  const indices = new Set<number>();

  if (rows.length <= count) {
    for (let i = 0; i < rows.length; i += 1) indices.add(i);
  } else {
    // Evenly spaced sample across the entire dataset for representative coverage
    for (let i = 0; i < count; i += 1) {
      const idx = Math.floor((i * (rows.length - 1)) / (count - 1));
      indices.add(idx);
    }
  }

  return Array.from(indices)
    .sort((a, b) => a - b)
    .map((idx) => {
      const row = rows[idx];
      const clean: Record<string, string | number | boolean | null> = {};
      for (const h of headers) {
        const val = row[h];
        if (isMissingValue(val)) {
          clean[h] = null;
        } else if (typeof val === 'number' || typeof val === 'boolean') {
          clean[h] = val;
        } else {
          const s = String(val).trim();
          clean[h] = s.length > 140 ? `${s.slice(0, 140)}…` : s;
        }
      }
      return clean;
    });
}

export function profileDataset(parsed: ParsedDataset): DatasetProfile {
  const { headers, rows } = parsed;
  const rowCount = rows.length;
  const columnCount = headers.length;
  const totalCells = rowCount * columnCount;

  // Duplicate row detection over the full dataset
  const seenSignatures = new Set<string>();
  let duplicateRowCount = 0;
  for (const row of rows) {
    const signature = headers
      .map((h) => {
        const v = row[h];
        return isMissingValue(v) ? '__NULL__' : String(v).trim();
      })
      .join('\u001F');
    if (seenSignatures.has(signature)) {
      duplicateRowCount += 1;
    } else {
      seenSignatures.add(signature);
    }
  }

  let totalMissingCells = 0;
  const typeSummary: Record<ColumnDataType, number> = {
    numerical: 0,
    categorical: 0,
    date: 0,
    text: 0,
    boolean: 0,
    mixed: 0,
  };

  const columns: ColumnProfile[] = headers.map((name, index) => {
    let missingCount = 0;
    const rawNonNullStrings: string[] = [];
    const exactValueCounts = new Map<string, number>();
    const normalizedValueSet = new Set<string>();
    let hasLeadingOrTrailingSpace = false;

    const numericValues: number[] = [];
    const dateValues: Date[] = [];
    let strictBoolCount = 0;
    let looseBoolCount = 0;
    let pureTextCount = 0;

    for (const row of rows) {
      const val = row[name];
      if (isMissingValue(val)) {
        missingCount += 1;
        continue;
      }

      const rawStr = String(val);
      const trimmed = rawStr.trim();
      if (rawStr !== trimmed) {
        hasLeadingOrTrailingSpace = true;
      }

      rawNonNullStrings.push(trimmed);
      exactValueCounts.set(trimmed, (exactValueCounts.get(trimmed) ?? 0) + 1);
      normalizedValueSet.add(trimmed.toLowerCase());

      const lower = trimmed.toLowerCase();
      if (STRICT_BOOLEAN_TOKENS.has(lower)) {
        strictBoolCount += 1;
      }
      if (BOOLEAN_TOKENS.has(lower)) {
        looseBoolCount += 1;
      }

      const num = parseNumericValue(val);
      if (num !== null) {
        numericValues.push(num);
      } else {
        const dt = parseDateValue(val);
        if (dt !== null) {
          dateValues.push(dt);
        } else if (!STRICT_BOOLEAN_TOKENS.has(lower)) {
          pureTextCount += 1;
        }
      }
    }

    totalMissingCells += missingCount;
    const nonNullCount = rowCount - missingCount;
    const missingPercentage = rowCount > 0 ? roundTo((missingCount / rowCount) * 100, 2) : 0;
    const uniqueCount = exactValueCounts.size;
    const uniquePercentage = nonNullCount > 0 ? roundTo((uniqueCount / nonNullCount) * 100, 2) : 0;
    const hasWhitespaceOrCaseInconsistency =
      hasLeadingOrTrailingSpace || normalizedValueSet.size < exactValueCounts.size;

    const numericRatio = nonNullCount > 0 ? numericValues.length / nonNullCount : 0;
    const dateRatio = nonNullCount > 0 ? dateValues.length / nonNullCount : 0;
    const strictBoolRatio = nonNullCount > 0 ? strictBoolCount / nonNullCount : 0;
    const looseBoolRatio = nonNullCount > 0 ? looseBoolCount / nonNullCount : 0;

    // Infer column data type
    let dataType: ColumnDataType = 'categorical';
    if (nonNullCount === 0) {
      dataType = 'categorical';
    } else if (strictBoolRatio >= 0.95 || (looseBoolRatio === 1 && uniqueCount <= 2 && numericValues.length < nonNullCount)) {
      dataType = 'boolean';
    } else if (numericRatio >= 0.92) {
      dataType = 'numerical';
    } else if (dateRatio >= 0.9) {
      dataType = 'date';
    } else if (
      (numericRatio >= 0.15 && numericRatio < 0.92) ||
      (dateRatio >= 0.15 && dateRatio < 0.9) ||
      (strictBoolRatio >= 0.15 && strictBoolRatio < 0.95)
    ) {
      dataType = 'mixed';
    } else {
      const avgLength =
        rawNonNullStrings.reduce((acc, s) => acc + s.length, 0) / Math.max(1, nonNullCount);
      const avgWords =
        rawNonNullStrings.reduce((acc, s) => acc + s.split(/\s+/).filter(Boolean).length, 0) /
        Math.max(1, nonNullCount);

      if (avgLength >= 32 || (avgWords >= 4 && uniquePercentage > 40) || (uniquePercentage > 85 && avgLength > 18)) {
        dataType = 'text';
      } else {
        dataType = 'categorical';
      }
    }

    typeSummary[dataType] += 1;

    const lowerName = name.toLowerCase();
    const isLikelyId =
      nonNullCount > 10 &&
      uniquePercentage >= 96 &&
      (dataType === 'categorical' || dataType === 'text' || dataType === 'numerical') &&
      (/(^id$|_id$|id$|^uuid|^guid|code$|number$|no$|email|phone|ssn|account)/.test(lowerName) ||
        (uniqueCount === nonNullCount && dataType !== 'numerical'));

    const isConstant = nonNullCount > 1 && uniqueCount <= 1;

    const sampleValues = Array.from(exactValueCounts.keys()).slice(0, 5);

    const profile: ColumnProfile = {
      name,
      index,
      dataType,
      nonNullCount,
      missingCount,
      missingPercentage,
      uniqueCount,
      uniquePercentage,
      isLikelyId,
      isConstant,
      hasWhitespaceOrCaseInconsistency,
      sampleValues,
      distribution: [],
    };

    if (dataType === 'numerical' && numericValues.length > 0) {
      const sorted = [...numericValues].sort((a, b) => a - b);
      const n = sorted.length;
      const sum = sorted.reduce((acc, v) => acc + v, 0);
      const mean = sum / n;
      const variance = sorted.reduce((acc, v) => acc + (v - mean) ** 2, 0) / n;
      const stdDev = Math.sqrt(variance);
      const q1 = quantile(sorted, 0.25);
      const median = quantile(sorted, 0.5);
      const q3 = quantile(sorted, 0.75);
      const iqr = q3 - q1;
      const lowerBound = q1 - 1.5 * iqr;
      const upperBound = q3 + 1.5 * iqr;

      let outlierCount = 0;
      let zeroCount = 0;
      let negativeCount = 0;
      let m3 = 0;
      for (const v of sorted) {
        if (iqr > 0 && (v < lowerBound || v > upperBound)) outlierCount += 1;
        if (v === 0) zeroCount += 1;
        if (v < 0) negativeCount += 1;
        m3 += (v - mean) ** 3;
      }
      const skewness = stdDev > 0 ? m3 / n / stdDev ** 3 : 0;

      profile.numericStats = {
        min: roundTo(sorted[0], 4),
        q1: roundTo(q1, 4),
        median: roundTo(median, 4),
        mean: roundTo(mean, 4),
        q3: roundTo(q3, 4),
        max: roundTo(sorted[n - 1], 4),
        stdDev: roundTo(stdDev, 4),
        iqr: roundTo(iqr, 4),
        skewness: roundTo(skewness, 3),
        zeroCount,
        negativeCount,
        outlierCount,
        outlierLowerBound: roundTo(lowerBound, 4),
        outlierUpperBound: roundTo(upperBound, 4),
      };
      profile.distribution = buildNumericHistogram(sorted);
    } else if (dataType === 'date' && dateValues.length > 0) {
      const sortedDates = [...dateValues].sort((a, b) => a.getTime() - b.getTime());
      const earliest = sortedDates[0];
      const latest = sortedDates[sortedDates.length - 1];
      const spanDays = Math.round(
        (latest.getTime() - earliest.getTime()) / (1000 * 60 * 60 * 24)
      );
      profile.dateStats = {
        earliest: earliest.toISOString().slice(0, 10),
        latest: latest.toISOString().slice(0, 10),
        spanDays,
      };
      profile.distribution = buildDateTimelineBins(sortedDates);
    } else if (dataType === 'text' && rawNonNullStrings.length > 0) {
      const lengths = rawNonNullStrings.map((s) => s.length);
      const wordCounts = rawNonNullStrings.map((s) => s.split(/\s+/).filter(Boolean).length);
      profile.textStats = {
        minLength: Math.min(...lengths),
        maxLength: Math.max(...lengths),
        avgLength: roundTo(lengths.reduce((a, b) => a + b, 0) / lengths.length, 1),
        avgWordCount: roundTo(wordCounts.reduce((a, b) => a + b, 0) / wordCounts.length, 1),
      };
      profile.distribution = buildNumericHistogram(lengths, 8);
    } else {
      const sortedFreqs: CategoryFrequency[] = Array.from(exactValueCounts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([value, count]) => ({
          value,
          count,
          percentage: nonNullCount > 0 ? roundTo((count / nonNullCount) * 100, 1) : 0,
        }));
      profile.topCategories = sortedFreqs;
      profile.distribution = sortedFreqs.map((item) => ({
        label: item.value.length > 22 ? `${item.value.slice(0, 22)}…` : item.value,
        count: item.count,
        percentage: item.percentage,
      }));
    }

    if (dataType === 'mixed') {
      profile.mixedTypeBreakdown = {
        numericCount: numericValues.length,
        dateCount: dateValues.length,
        booleanCount: strictBoolCount,
        textCount: pureTextCount,
      };
    }

    return profile;
  });

  // Compute Pearson correlations across numerical columns (non-ID, non-constant)
  const numericCols = columns.filter(
    (c) => c.dataType === 'numerical' && !c.isLikelyId && !c.isConstant
  );
  const correlations: CorrelationPair[] = [];
  const maxCorrCols = Math.min(numericCols.length, 16);
  for (let i = 0; i < maxCorrCols; i += 1) {
    for (let j = i + 1; j < maxCorrCols; j += 1) {
      const r = computePearsonCorrelation(rows, numericCols[i].name, numericCols[j].name);
      if (r !== null) {
        correlations.push({
          colA: numericCols[i].name,
          colB: numericCols[j].name,
          correlation: r,
        });
      }
    }
  }
  const topCorrelations = correlations
    .sort((a, b) => Math.abs(b.correlation) - Math.abs(a.correlation))
    .slice(0, 12);

  // Build Data Quality Issues Report
  const qualityIssues: DataQualityIssue[] = [];
  let issueIdx = 1;

  const highMissingCols = columns.filter((c) => c.missingPercentage >= 20);
  const moderateMissingCols = columns.filter(
    (c) => c.missingPercentage > 0 && c.missingPercentage < 20
  );

  if (highMissingCols.length > 0) {
    qualityIssues.push({
      id: `dq-${issueIdx++}`,
      severity: 'Critical',
      category: 'Missing Data',
      title: 'Severe missing values detected in key columns',
      affectedColumns: highMissingCols.map((c) => c.name),
      metric: `Up to ${Math.max(...highMissingCols.map((c) => c.missingPercentage)).toFixed(1)}% missing`,
      description: `${highMissingCols.length} column(s) exceed 20% missing data. Dropping or applying domain-aware imputation is required before modeling.`,
    });
  }

  if (moderateMissingCols.length > 0) {
    qualityIssues.push({
      id: `dq-${issueIdx++}`,
      severity: 'Warning',
      category: 'Missing Data',
      title: 'Moderate missing values across dataset fields',
      affectedColumns: moderateMissingCols.map((c) => c.name),
      metric: `${moderateMissingCols.length} column(s) with 0.1%–19.9% missing`,
      description: `Missing values exist in ${moderateMissingCols.length} column(s). Median, mode, or model-based imputation should be applied consistently inside preprocessing pipelines.`,
    });
  }

  if (duplicateRowCount > 0) {
    const dupPct = roundTo((duplicateRowCount / Math.max(1, rowCount)) * 100, 2);
    qualityIssues.push({
      id: `dq-${issueIdx++}`,
      severity: dupPct >= 5 ? 'Critical' : 'Warning',
      category: 'Duplicate Records',
      title: 'Exact duplicate records found',
      affectedColumns: ['All columns'],
      metric: `${duplicateRowCount.toLocaleString()} rows (${dupPct}%)`,
      description: `Duplicate rows can bias statistical estimates and cause train/test leakage if identical records appear in both training and evaluation splits.`,
    });
  }

  const mixedCols = columns.filter((c) => c.dataType === 'mixed');
  if (mixedCols.length > 0) {
    qualityIssues.push({
      id: `dq-${issueIdx++}`,
      severity: 'Critical',
      category: 'Mixed Data Types',
      title: 'Mixed data types detected within single columns',
      affectedColumns: mixedCols.map((c) => c.name),
      metric: `${mixedCols.length} mixed-type column(s)`,
      description: `Columns contain a blend of numerical, date, boolean, or text values. Type standardization and rule-based parsing are required before statistical or ML analysis.`,
    });
  }

  const outlierCols = columns.filter(
    (c) =>
      c.numericStats &&
      c.nonNullCount > 10 &&
      c.numericStats.outlierCount / c.nonNullCount >= 0.02
  );
  if (outlierCols.length > 0) {
    const totalOutliers = outlierCols.reduce(
      (sum, c) => sum + (c.numericStats?.outlierCount ?? 0),
      0
    );
    qualityIssues.push({
      id: `dq-${issueIdx++}`,
      severity: 'Warning',
      category: 'Outliers',
      title: 'Statistical outliers identified via IQR bounds',
      affectedColumns: outlierCols.map((c) => c.name),
      metric: `${totalOutliers.toLocaleString()} outlier values across ${outlierCols.length} column(s)`,
      description: `Values lie outside [Q1 − 1.5×IQR, Q3 + 1.5×IQR]. Consider robust scaling, Winsorization, log transforms, or tree-based algorithms resilient to extremes.`,
    });
  }

  const skewedCols = columns.filter(
    (c) => c.numericStats && Math.abs(c.numericStats.skewness) >= 1.5 && !c.isLikelyId
  );
  if (skewedCols.length > 0) {
    qualityIssues.push({
      id: `dq-${issueIdx++}`,
      severity: 'Advisory',
      category: 'Distribution Skew',
      title: 'Strongly skewed numerical distributions',
      affectedColumns: skewedCols.map((c) => c.name),
      metric: `${skewedCols.length} column(s) with |skewness| ≥ 1.5`,
      description: `Highly skewed features can degrade linear models and distance-based clustering. Power transforms (Yeo-Johnson or log1p) are recommended where appropriate.`,
    });
  }

  const constantCols = columns.filter((c) => c.isConstant);
  if (constantCols.length > 0) {
    qualityIssues.push({
      id: `dq-${issueIdx++}`,
      severity: 'Warning',
      category: 'Zero Variance',
      title: 'Constant or single-value columns detected',
      affectedColumns: constantCols.map((c) => c.name),
      metric: `${constantCols.length} zero-variance column(s)`,
      description: `Columns with only a single non-null unique value carry no predictive signal and should be excluded from modeling features.`,
    });
  }

  const idCols = columns.filter((c) => c.isLikelyId);
  if (idCols.length > 0) {
    qualityIssues.push({
      id: `dq-${issueIdx++}`,
      severity: 'Advisory',
      category: 'Cardinality & Identifiers',
      title: 'Likely unique identifier columns detected',
      affectedColumns: idCols.map((c) => c.name),
      metric: `${idCols.length} identifier column(s)`,
      description: `Near-unique identifier fields should be retained for record traceability and joins but excluded as direct model inputs to prevent overfitting.`,
    });
  }

  const formatCols = columns.filter(
    (c) => (c.dataType === 'categorical' || c.dataType === 'mixed') && c.hasWhitespaceOrCaseInconsistency
  );
  if (formatCols.length > 0) {
    qualityIssues.push({
      id: `dq-${issueIdx++}`,
      severity: 'Advisory',
      category: 'Formatting Consistency',
      title: 'Casing or trailing whitespace inconsistencies',
      affectedColumns: formatCols.map((c) => c.name),
      metric: `${formatCols.length} column(s) affected`,
      description: `Category labels differ only by letter case or surrounding spaces, which splits identical groups during aggregation and encoding.`,
    });
  }

  const overallMissingPercentage =
    totalCells > 0 ? roundTo((totalMissingCells / totalCells) * 100, 2) : 0;
  const completenessPercentage = roundTo(100 - overallMissingPercentage, 2);
  const duplicateRowPercentage =
    rowCount > 0 ? roundTo((duplicateRowCount / rowCount) * 100, 2) : 0;

  return {
    fileName: parsed.fileName,
    fileFormat: parsed.fileFormat,
    fileSizeBytes: parsed.fileSizeBytes,
    sheetName: parsed.sheetName,
    availableSheets: parsed.availableSheets,
    rowCount,
    columnCount,
    totalCells,
    totalMissingCells,
    overallMissingPercentage,
    completenessPercentage,
    duplicateRowCount,
    duplicateRowPercentage,
    typeSummary,
    columns,
    qualityIssues,
    topCorrelations,
    representativeSample: selectRepresentativeSample(rows, headers, 12),
    profiledAt: new Date().toISOString(),
  };
}
