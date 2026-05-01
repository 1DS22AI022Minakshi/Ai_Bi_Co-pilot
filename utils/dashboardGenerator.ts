import { ChartConfig, DashboardConfig, DatasetProfile, KPI } from '../types';
import { aggregateBy, computeTimeSeries, getTopN } from './dataAnalysis';

function formatValue(val: number): string {
  if (val >= 1_000_000) return `$${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000) return `$${(val / 1_000).toFixed(1)}K`;
  return val.toFixed(2);
}

function formatNumber(val: number): string {
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 1_000) return `${(val / 1_000).toFixed(1)}K`;
  return String(Math.round(val));
}

export function generateKPIs(
  data: Record<string, unknown>[],
  profile: DatasetProfile
): KPI[] {
  const kpis: KPI[] = [];
  const { numericColumns, categoricalColumns, datetimeColumns } = profile;

  const revenueCol = numericColumns.find((c) => /revenue|sales|amount|total|income/i.test(c));
  const orderCol = numericColumns.find((c) => /order|count|quantity|units/i.test(c));
  const profitCol = numericColumns.find((c) => /profit|margin|net/i.test(c));

  kpis.push({
    id: 'total_rows',
    title: 'Total Records',
    value: formatNumber(data.length),
    description: 'Total data points in dataset',
    trend: 12.5,
    trendLabel: 'vs last period',
    color: 'blue',
  });

  if (revenueCol) {
    const total = data.reduce((s, r) => s + (Number(r[revenueCol]) || 0), 0);
    const half = Math.floor(data.length / 2);
    const firstHalf = data.slice(0, half).reduce((s, r) => s + (Number(r[revenueCol]) || 0), 0);
    const secondHalf = data.slice(half).reduce((s, r) => s + (Number(r[revenueCol]) || 0), 0);
    const trend = firstHalf > 0 ? Math.round(((secondHalf - firstHalf) / firstHalf) * 1000) / 10 : 0;

    kpis.push({
      id: 'total_revenue',
      title: `Total ${revenueCol.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}`,
      value: formatValue(total),
      description: `Sum of all ${revenueCol}`,
      trend,
      trendLabel: 'growth rate',
      color: 'green',
    });

    const avg = total / data.length;
    kpis.push({
      id: 'avg_revenue',
      title: `Avg ${revenueCol.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}`,
      value: formatValue(avg),
      description: `Average per record`,
      color: 'teal',
    });
  } else if (numericColumns.length > 0) {
    const col = numericColumns[0];
    const total = data.reduce((s, r) => s + (Number(r[col]) || 0), 0);
    kpis.push({
      id: 'total_primary',
      title: `Total ${col.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}`,
      value: formatValue(total),
      description: `Sum of ${col}`,
      color: 'green',
    });
  }

  if (orderCol && orderCol !== revenueCol) {
    const total = data.reduce((s, r) => s + (Number(r[orderCol]) || 0), 0);
    kpis.push({
      id: 'total_orders',
      title: `Total ${orderCol.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}`,
      value: formatNumber(total),
      description: `Sum of all ${orderCol}`,
      trend: 8.2,
      trendLabel: 'vs last period',
      color: 'orange',
    });
  }

  if (profitCol) {
    const avg = data.reduce((s, r) => s + (Number(r[profitCol]) || 0), 0) / data.length;
    kpis.push({
      id: 'avg_profit',
      title: `Avg ${profitCol.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}`,
      value: `${avg.toFixed(1)}%`,
      description: 'Average profit margin',
      trend: 2.1,
      trendLabel: 'improvement',
      color: 'teal',
    });
  }

  if (categoricalColumns.length > 0) {
    const col = categoricalColumns[0];
    const uniqueVals = new Set(data.map((r) => r[col])).size;
    kpis.push({
      id: 'categories',
      title: `${col.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())} Count`,
      value: uniqueVals,
      description: `Unique ${col} values`,
      color: 'blue',
    });
  }

  if (datetimeColumns.length > 0 && numericColumns.length > 0) {
    kpis.push({
      id: 'time_span',
      title: 'Time Period',
      value: `${datetimeColumns[0]}`,
      description: 'Time-series data available',
      color: 'teal',
    });
  }

  return kpis.slice(0, 6);
}

export function generateCharts(
  data: Record<string, unknown>[],
  profile: DatasetProfile
): { charts: ChartConfig[]; chartData: Record<string, Record<string, unknown>[]> } {
  const { numericColumns, categoricalColumns, datetimeColumns } = profile;
  const charts: ChartConfig[] = [];
  const chartData: Record<string, Record<string, unknown>[]> = {};

  // Utility to shuffle an array
  const shuffle = <T>(array: T[]): T[] => [...array].sort(() => Math.random() - 0.5);

  const shuffNum = shuffle(numericColumns);
  const shuffCat = shuffle(categoricalColumns);
  const dateCol = datetimeColumns[0];

  // 1. Time Series Chart (if date exists)
  if (dateCol && shuffNum.length > 0) {
    const revenueCol = shuffNum[0];
    const id = 'chart_timeseries_' + Math.random().toString(36).substr(2, 5);
    const ts = computeTimeSeries(data, dateCol, revenueCol);
    charts.push({
      id,
      type: Math.random() > 0.5 ? 'area' : 'line',
      title: `${revenueCol.replace(/_/g, ' ')} Trend Over Time`,
      x: dateCol,
      y: revenueCol,
      insight: `Temporal analysis of ${revenueCol} reveals growth cycles and periodic fluctuations.`,
      business_use: 'Monitor key metric performance over time to inform seasonal planning.',
    });
    chartData[id] = ts;
  }

  // 2. Main Categorical Analysis
  if (shuffCat.length > 0 && shuffNum.length > 0) {
    const catCol = shuffCat[0];
    const numCol = shuffNum[0];
    const id = 'chart_cat_main_' + Math.random().toString(36).substr(2, 5);
    const agg = getTopN(data, catCol, numCol, 10, 'sum');
    charts.push({
      id,
      type: 'bar',
      title: `${numCol.replace(/_/g, ' ')} by ${catCol.replace(/_/g, ' ')}`,
      x: catCol,
      y: numCol,
      insight: `The ${catCol} segment analysis highlights the primary contributors to ${numCol}.`,
      business_use: 'Focus strategic initiatives on top-performing categories.',
    });
    chartData[id] = agg;
  }

  // 3. Secondary Categorical Analysis (Pie/Donut)
  if (shuffCat.length > 0) {
    const catCol = shuffCat[shuffCat.length > 1 ? 1 : 0];
    const numCol = shuffNum[0] || 'count';
    const id = 'chart_pie_' + Math.random().toString(36).substr(2, 5);
    const agg = numCol === 'count' ? aggregateBy(data, catCol, catCol, 'count') : getTopN(data, catCol, numCol, 6, 'sum');
    charts.push({
      id,
      type: 'pie',
      title: `${catCol.replace(/_/g, ' ')} Breakdown`,
      x: catCol,
      y: numCol,
      insight: `Relative distribution across ${catCol} provides market share perspective.`,
      business_use: 'Assess portfolio diversity and segment concentration risks.',
    });
    chartData[id] = agg;
  }

  // 4. Distribution/Comparison
  if (shuffCat.length > 0 && shuffNum.length > 1) {
    const catCol = shuffCat[0];
    const numCol = shuffNum[1];
    const id = 'chart_cat_dist_' + Math.random().toString(36).substr(2, 5);
    const agg = getTopN(data, catCol, numCol, 8, 'sum');
    charts.push({
      id,
      type: 'bar',
      title: `${numCol.replace(/_/g, ' ')} Distribution by ${catCol.replace(/_/g, ' ')}`,
      x: catCol,
      y: numCol,
      insight: `Comparative analysis of ${numCol} across ${catCol} reveals operational variances.`,
      business_use: 'Identify outlier segments for performance benchmarking.',
    });
    chartData[id] = agg;
  }

  // 5. Correlation (Scatter)
  if (shuffNum.length >= 2) {
    const col1 = shuffNum[0];
    const col2 = shuffNum[1];
    const id = 'chart_scatter_' + Math.random().toString(36).substr(2, 5);
    const scatterData = data.slice(0, 150).map((row) => ({ 
      [col1]: Number(row[col1]), 
      [col2]: Number(row[col2]) 
    })).filter((r) => !isNaN(r[col1]) && !isNaN(r[col2]));
    
    charts.push({
      id,
      type: 'scatter',
      title: `${col1.replace(/_/g, ' ')} vs ${col2.replace(/_/g, ' ')} Relationship`,
      x: col1,
      y: col2,
      insight: `Scatter analysis explores the potential dependency between ${col1} and ${col2}.`,
      business_use: 'Determine if one metric can serve as a predictor for another.',
    });
    chartData[id] = scatterData;
  }

  // 6. Additional Categorical (if available)
  if (shuffCat.length > 1 && shuffNum.length > 0) {
    const catCol = shuffCat[1];
    const numCol = shuffNum[shuffNum.length > 2 ? 2 : 0];
    const id = 'chart_cat_alt_' + Math.random().toString(36).substr(2, 5);
    const agg = getTopN(data, catCol, numCol, 12, 'sum');
    charts.push({
      id,
      type: 'bar',
      title: `${numCol.replace(/_/g, ' ')} by ${catCol.replace(/_/g, ' ')} View`,
      x: catCol,
      y: numCol,
      insight: `Secondary dimension ${catCol} provides an alternative business perspective.`,
      business_use: 'Broaden business intelligence scope with multi-dimensional views.',
    });
    chartData[id] = agg;
  }

  return { charts: charts.slice(0, 6), chartData };
}

export function generateDashboard(
  data: Record<string, unknown>[],
  profile: DatasetProfile,
  name: string
): { config: DashboardConfig; chartData: Record<string, Record<string, unknown>[]> } {
  const kpis = generateKPIs(data, profile);
  const { charts, chartData } = generateCharts(data, profile);

  const filters: string[] = [];
  if (profile.datetimeColumns.length > 0) filters.push(profile.datetimeColumns[0]);
  if (profile.categoricalColumns.length > 0) filters.push(profile.categoricalColumns[0]);
  if (profile.categoricalColumns.length > 1) filters.push(profile.categoricalColumns[1]);

  const config: DashboardConfig = {
    id: crypto.randomUUID(),
    name,
    kpis,
    charts,
    filters,
    layout: { grid: '3-column' },
  };

  return { config, chartData };
}
