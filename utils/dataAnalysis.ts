import { ColumnProfile, DatasetProfile } from '../types';

function detectColumnType(values: unknown[]): ColumnProfile['type'] {
  const nonNull = values.filter((v) => v !== null && v !== undefined && v !== '');
  if (nonNull.length === 0) return 'text';

  const numericCount = nonNull.filter((v) => typeof v === 'number' || (!isNaN(Number(v)) && String(v).trim() !== '')).length;
  if (numericCount / nonNull.length > 0.8) return 'numeric';

  const datePatterns = [/^\d{4}-\d{2}-\d{2}/, /^\d{2}\/\d{2}\/\d{4}/, /^\d{4}\/\d{2}\/\d{2}/, /^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i];
  const dateCount = nonNull.filter((v) => datePatterns.some((p) => p.test(String(v)))).length;
  if (dateCount / nonNull.length > 0.6) return 'datetime';

  const uniqueRatio = new Set(nonNull.map(String)).size / nonNull.length;
  if (uniqueRatio < 0.3) return 'categorical';

  return 'text';
}

function median(arr: number[]): number {
  const sorted = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function topValues(values: unknown[], n = 5): Array<{ value: string; count: number }> {
  const counts: Record<string, number> = {};
  values.forEach((v) => {
    if (v !== null && v !== undefined && v !== '') {
      const key = String(v);
      counts[key] = (counts[key] || 0) + 1;
    }
  });
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([value, count]) => ({ value, count }));
}

export function profileDataset(data: Record<string, unknown>[]): DatasetProfile {
  if (!data.length) {
    return { rowCount: 0, columnCount: 0, columns: [], numericColumns: [], categoricalColumns: [], datetimeColumns: [] };
  }

  const columns: ColumnProfile[] = [];
  const numericColumns: string[] = [];
  const categoricalColumns: string[] = [];
  const datetimeColumns: string[] = [];

  const keys = Object.keys(data[0]);

  for (const key of keys) {
    const values = data.map((row) => row[key]);
    const nonNull = values.filter((v) => v !== null && v !== undefined && v !== '');
    const nullCount = values.length - nonNull.length;
    const type = detectColumnType(values);

    const profile: ColumnProfile = {
      name: key,
      type,
      nullCount,
      uniqueCount: new Set(nonNull.map(String)).size,
    };

    if (type === 'numeric') {
      const nums = nonNull.map(Number).filter((n) => !isNaN(n));
      profile.min = Math.min(...nums);
      profile.max = Math.max(...nums);
      profile.mean = Math.round((nums.reduce((a, b) => a + b, 0) / nums.length) * 100) / 100;
      profile.median = median(nums);
      numericColumns.push(key);
    } else if (type === 'categorical') {
      profile.topValues = topValues(nonNull);
      categoricalColumns.push(key);
    } else if (type === 'datetime') {
      datetimeColumns.push(key);
    }

    columns.push(profile);
  }

  return {
    rowCount: data.length,
    columnCount: keys.length,
    columns,
    numericColumns,
    categoricalColumns,
    datetimeColumns,
  };
}

export function aggregateBy(
  data: Record<string, unknown>[],
  groupCol: string,
  valueCol: string,
  agg: 'sum' | 'avg' | 'count' = 'sum'
): Array<Record<string, unknown>> {
  const groups: Record<string, number[]> = {};

  data.forEach((row) => {
    const key = String(row[groupCol] ?? 'Unknown');
    const val = Number(row[valueCol]);
    if (!isNaN(val)) {
      if (!groups[key]) groups[key] = [];
      groups[key].push(val);
    }
  });

  return Object.entries(groups).map(([key, vals]) => {
    let result: number;
    if (agg === 'sum') result = vals.reduce((a, b) => a + b, 0);
    else if (agg === 'avg') result = vals.reduce((a, b) => a + b, 0) / vals.length;
    else result = vals.length;

    return {
      [groupCol]: key,
      [valueCol]: Math.round(result * 100) / 100,
    };
  });
}

export function getTopN(
  data: Record<string, unknown>[],
  groupCol: string,
  valueCol: string,
  n = 10,
  agg: 'sum' | 'avg' | 'count' = 'sum'
): Array<Record<string, unknown>> {
  const aggregated = aggregateBy(data, groupCol, valueCol, agg);
  return aggregated.sort((a, b) => Number(b[valueCol]) - Number(a[valueCol])).slice(0, n);
}

export function computeTimeSeries(
  data: Record<string, unknown>[],
  dateCol: string,
  valueCol: string
): Array<Record<string, unknown>> {
  const sorted = [...data].sort((a, b) => String(a[dateCol]).localeCompare(String(b[dateCol])));
  const groups: Record<string, number[]> = {};

  sorted.forEach((row) => {
    const key = String(row[dateCol]).substring(0, 7);
    const val = Number(row[valueCol]);
    if (!isNaN(val)) {
      if (!groups[key]) groups[key] = [];
      groups[key].push(val);
    }
  });

  return Object.entries(groups).map(([key, vals]) => ({
    [dateCol]: key,
    [valueCol]: Math.round(vals.reduce((a, b) => a + b, 0) * 100) / 100,
  }));
}

export function computeCorrelation(
  data: Record<string, unknown>[],
  col1: string,
  col2: string
): number {
  const pairs = data
    .map((row) => [Number(row[col1]), Number(row[col2])])
    .filter(([a, b]) => !isNaN(a) && !isNaN(b));

  if (pairs.length < 2) return 0;

  const n = pairs.length;
  const mean1 = pairs.reduce((s, p) => s + p[0], 0) / n;
  const mean2 = pairs.reduce((s, p) => s + p[1], 0) / n;
  const num = pairs.reduce((s, p) => s + (p[0] - mean1) * (p[1] - mean2), 0);
  const den = Math.sqrt(
    pairs.reduce((s, p) => s + (p[0] - mean1) ** 2, 0) *
    pairs.reduce((s, p) => s + (p[1] - mean2) ** 2, 0)
  );

  return den === 0 ? 0 : Math.round((num / den) * 100) / 100;
}
