import { ChartConfig, DatasetProfile } from '../types';
import { aggregateBy, getTopN, computeTimeSeries } from './dataAnalysis';

interface AIResponse {
  text: string;
  chartConfig?: ChartConfig & { data: Record<string, unknown>[] };
  tableData?: Record<string, unknown>[];
}

function detectIntent(query: string): string {
  const q = query.toLowerCase();
  if (/top\s*\d+|best|highest|most|largest|biggest/i.test(q)) return 'top_n';
  if (/trend|over time|monthly|weekly|yearly|time series/i.test(q)) return 'trend';
  if (/compare|vs|versus|between|difference/i.test(q)) return 'compare';
  if (/distribution|breakdown|share|percentage|proportion/i.test(q)) return 'distribution';
  if (/average|mean|avg/i.test(q)) return 'average';
  if (/total|sum|overall/i.test(q)) return 'total';
  if (/correlation|relationship|impact|affect/i.test(q)) return 'correlation';
  if (/count|how many|number of/i.test(q)) return 'count';
  if (/show|list|display|give me/i.test(q)) return 'list';
  return 'general';
}

function extractN(query: string): number {
  const match = query.match(/top\s*(\d+)/i);
  return match ? parseInt(match[1]) : 5;
}

function findColumn(query: string, columns: string[]): string | null {
  for (const col of columns) {
    if (query.toLowerCase().includes(col.toLowerCase().replace(/_/g, ' '))) return col;
    if (query.toLowerCase().includes(col.toLowerCase())) return col;
  }
  return null;
}

export async function processDataQuery(
  query: string,
  data: Record<string, unknown>[],
  profile: DatasetProfile
): Promise<AIResponse> {
  await new Promise((r) => setTimeout(r, 800 + Math.random() * 600));

  const intent = detectIntent(query);
  const { numericColumns, categoricalColumns, datetimeColumns } = profile;

  const revenueCol = numericColumns.find((c) => /revenue|sales|amount|total|income/i.test(c)) || numericColumns[0];
  const catCol = categoricalColumns[0];
  const dateCol = datetimeColumns[0];

  const queryNumCol = findColumn(query, numericColumns) || revenueCol;
  const queryCatCol = findColumn(query, categoricalColumns) || catCol;
  const queryDateCol = findColumn(query, datetimeColumns) || dateCol;

  if (intent === 'top_n' && queryCatCol && queryNumCol) {
    const n = extractN(query);
    const results = getTopN(data, queryCatCol, queryNumCol, n, 'sum');
    const topItem = results[0];
    const topName = topItem ? String(topItem[queryCatCol]) : 'Unknown';
    const topVal = topItem ? Number(topItem[queryNumCol]) : 0;

    return {
      text: `Here are the top ${n} ${queryCatCol.replace(/_/g, ' ')} by ${queryNumCol.replace(/_/g, ' ')}. **${topName}** leads with ${topVal >= 1000 ? `$${(topVal / 1000).toFixed(1)}K` : topVal.toFixed(0)}, showing the strongest performance in this category.`,
      chartConfig: {
        id: 'ai_chart_' + Date.now(),
        type: 'bar',
        title: `Top ${n} ${queryCatCol.replace(/_/g, ' ')} by ${queryNumCol.replace(/_/g, ' ')}`,
        x: queryCatCol,
        y: queryNumCol,
        insight: `${topName} is the highest performer`,
        business_use: `Focus resources on high-performing ${queryCatCol}`,
        data: results,
      },
      tableData: results,
    };
  }

  if (intent === 'trend' && queryDateCol && queryNumCol) {
    const ts = computeTimeSeries(data, queryDateCol, queryNumCol);
    const first = Number(ts[0]?.[queryNumCol] || 0);
    const last = Number(ts[ts.length - 1]?.[queryNumCol] || 0);
    const growth = first > 0 ? ((last - first) / first * 100).toFixed(1) : '0';

    return {
      text: `The trend analysis for **${queryNumCol.replace(/_/g, ' ')}** shows ${Number(growth) >= 0 ? 'growth' : 'decline'} of **${growth}%** over the period. ${Number(growth) >= 0 ? 'The upward trajectory suggests strong momentum.' : 'A declining trend warrants further investigation.'}`,
      chartConfig: {
        id: 'ai_chart_' + Date.now(),
        type: 'area',
        title: `${queryNumCol.replace(/_/g, ' ')} Trend`,
        x: queryDateCol,
        y: queryNumCol,
        insight: `${growth}% change over period`,
        business_use: 'Monitor performance trajectory',
        data: ts,
      },
      tableData: ts.slice(-12),
    };
  }

  if ((intent === 'distribution' || intent === 'compare') && queryCatCol && queryNumCol) {
    const agg = aggregateBy(data, queryCatCol, queryNumCol, 'sum');
    const total = agg.reduce((s, r) => s + Number(r[queryNumCol]), 0);
    const top = agg.sort((a, b) => Number(b[queryNumCol]) - Number(a[queryNumCol]))[0];
    const topPct = total > 0 ? ((Number(top?.[queryNumCol]) / total) * 100).toFixed(1) : '0';

    return {
      text: `Distribution analysis of **${queryNumCol.replace(/_/g, ' ')}** across **${queryCatCol.replace(/_/g, ' ')}** shows that **${top ? String(top[queryCatCol]) : 'N/A'}** accounts for ${topPct}% of the total, making it the dominant segment.`,
      chartConfig: {
        id: 'ai_chart_' + Date.now(),
        type: 'pie',
        title: `${queryNumCol.replace(/_/g, ' ')} by ${queryCatCol.replace(/_/g, ' ')}`,
        x: queryCatCol,
        y: queryNumCol,
        insight: `${top ? String(top[queryCatCol]) : ''} dominates at ${topPct}%`,
        business_use: 'Understand segment contributions',
        data: agg.slice(0, 6),
      },
      tableData: agg.sort((a, b) => Number(b[queryNumCol]) - Number(a[queryNumCol])),
    };
  }

  if (intent === 'average' && queryNumCol) {
    const vals = data.map((r) => Number(r[queryNumCol])).filter((v) => !isNaN(v));
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
    const min = Math.min(...vals);
    const max = Math.max(...vals);

    return {
      text: `The average **${queryNumCol.replace(/_/g, ' ')}** is **${avg >= 1000 ? `$${(avg / 1000).toFixed(2)}K` : avg.toFixed(2)}**. The range spans from ${min.toFixed(2)} to ${max.toFixed(2)}, indicating ${(max - min) / avg > 1 ? 'high variability' : 'relatively consistent values'} across the dataset.`,
      tableData: [{ metric: 'Average', value: avg.toFixed(2) }, { metric: 'Min', value: min.toFixed(2) }, { metric: 'Max', value: max.toFixed(2) }, { metric: 'Count', value: vals.length }],
    };
  }

  if (intent === 'total' && queryNumCol) {
    const total = data.reduce((s, r) => s + (Number(r[queryNumCol]) || 0), 0);
    const formatted = total >= 1_000_000 ? `$${(total / 1_000_000).toFixed(2)}M` : total >= 1000 ? `$${(total / 1000).toFixed(2)}K` : total.toFixed(2);

    return {
      text: `The total **${queryNumCol.replace(/_/g, ' ')}** across all ${data.length.toLocaleString()} records is **${formatted}**. This represents the cumulative sum with an average of ${(total / data.length).toFixed(2)} per record.`,
    };
  }

  if (intent === 'count' && queryCatCol) {
    const counts = aggregateBy(data, queryCatCol, queryCatCol, 'count');
    return {
      text: `There are **${counts.length} unique ${queryCatCol.replace(/_/g, ' ')}** categories in the dataset. The data contains **${data.length.toLocaleString()} total records** distributed across these categories.`,
      tableData: counts.sort((a, b) => Number(b[queryCatCol]) - Number(a[queryCatCol])),
    };
  }

  const summary = `Dataset has **${data.length.toLocaleString()} rows** and **${profile.columnCount} columns**. Numeric columns: ${numericColumns.join(', ')}. Categorical: ${categoricalColumns.join(', ')}.${dateCol ? ` Time dimension: ${dateCol}.` : ''}`;

  return {
    text: `I analyzed your dataset. ${summary}\n\nYou can ask me things like:\n- "Show top 5 categories by revenue"\n- "What is the revenue trend over time?"\n- "Compare sales by region"\n- "What is the average order value?"`,
  };
}

export async function processDocumentQuery(
  query: string,
  content: string
): Promise<string> {
  await new Promise((r) => setTimeout(r, 600 + Math.random() * 400));

  const words = content.split(/\s+/);
  const queryWords = query.toLowerCase().split(/\s+/).filter((w) => w.length > 3);

  const sentences = content.split(/[.!?]+/).filter((s) => s.trim().length > 20);
  const relevant = sentences
    .filter((s) => queryWords.some((qw) => s.toLowerCase().includes(qw)))
    .slice(0, 3);

  if (relevant.length > 0) {
    return `Based on the document content:\n\n"${relevant.join('. ')}"\n\nThis section appears most relevant to your question about "${query}". The document contains approximately ${words.length.toLocaleString()} words covering related topics.`;
  }

  return `I searched the document for information about "${query}" but couldn't find a direct match in the ${words.length.toLocaleString()}-word document. Try rephrasing your question or asking about specific terms that appear in the document.`;
}

export function generateDocumentSummary(content: string): { summary: string; insights: string[] } {
  const wordCount = content.split(/\s+/).length;
  const sentences = content.split(/[.!?]+/).filter((s) => s.trim().length > 30);
  const firstSentences = sentences.slice(0, 3).join('. ');

  const numbers = content.match(/\d+(?:\.\d+)?%?/g) || [];
  const hasData = numbers.length > 5;

  const summary = `This document contains approximately ${wordCount.toLocaleString()} words across ${sentences.length} sentences. ${firstSentences ? firstSentences + '.' : ''} ${hasData ? `It includes ${numbers.length} numerical data points.` : ''}`;

  const insights: string[] = [
    `Document length: ${wordCount.toLocaleString()} words`,
    `Content sections: ${sentences.length} paragraphs/sentences`,
  ];

  if (hasData) insights.push(`Contains ${numbers.length} numerical references`);

  const upperWords = content.match(/\b[A-Z][A-Z]+\b/g) || [];
  const acronyms = [...new Set(upperWords)].slice(0, 3);
  if (acronyms.length > 0) insights.push(`Key terms: ${acronyms.join(', ')}`);

  return { summary, insights };
}
