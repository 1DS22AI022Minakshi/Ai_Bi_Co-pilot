import { useState } from 'react';
import {
  BarChart, Bar, LineChart, Line, AreaChart, Area, PieChart, Pie, Cell,
  ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer,
} from 'recharts';
import { Pencil, Trash2, Lightbulb, Briefcase, Maximize2 } from 'lucide-react';
import { ChartConfig } from '../../types';

interface ChartCardProps {
  chart: ChartConfig;
  data: Record<string, unknown>[];
  onEdit?: (chart: ChartConfig) => void;
  onDelete?: (id: string) => void;
  editable?: boolean;
}

const CHART_COLORS = ['#3b82f6', '#14b8a6', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4'];

function truncateLabel(label: string, maxLen = 12): string {
  return String(label).length > maxLen ? String(label).slice(0, maxLen) + '…' : String(label);
}

const CustomTooltip = ({ active, payload, label }: { active?: boolean; payload?: Array<{ name: string; value: number; color: string }>; label?: string }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-gray-900 border border-gray-700 rounded-xl p-3 shadow-2xl">
      {label && <div className="text-gray-400 text-xs mb-1">{label}</div>}
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span className="text-gray-300 text-xs">{p.name}:</span>
          <span className="text-white text-xs font-semibold">
            {typeof p.value === 'number' ? p.value.toLocaleString(undefined, { maximumFractionDigits: 2 }) : p.value}
          </span>
        </div>
      ))}
    </div>
  );
};

export default function ChartCard({ chart, data, onEdit, onDelete, editable = false }: ChartCardProps) {
  const [showInsight, setShowInsight] = useState(false);

  const renderChart = () => {
    const axisStyle = { fontSize: 11, fill: '#6b7280' };
    const gridStyle = { stroke: '#1f2937', strokeDasharray: '3 3' };

    switch (chart.type) {
      case 'bar':
        return (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: 30 }}>
              <CartesianGrid {...gridStyle} />
              <XAxis dataKey={chart.x} tick={{ ...axisStyle }} tickFormatter={(v) => truncateLabel(v, 10)} angle={-30} textAnchor="end" />
              <YAxis tick={axisStyle} tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(0)}K` : v} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey={chart.y} fill={CHART_COLORS[0]} radius={[4, 4, 0, 0]}>
                {data.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        );

      case 'line':
        return (
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: 10 }}>
              <CartesianGrid {...gridStyle} />
              <XAxis dataKey={chart.x} tick={axisStyle} tickFormatter={(v) => truncateLabel(v, 8)} />
              <YAxis tick={axisStyle} tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(0)}K` : v} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey={chart.y} stroke={CHART_COLORS[0]} strokeWidth={2.5} dot={false} activeDot={{ r: 5, fill: CHART_COLORS[0] }} />
            </LineChart>
          </ResponsiveContainer>
        );

      case 'area':
        return (
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: 10 }}>
              <defs>
                <linearGradient id={`grad_${chart.id}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={CHART_COLORS[0]} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={CHART_COLORS[0]} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid {...gridStyle} />
              <XAxis dataKey={chart.x} tick={axisStyle} tickFormatter={(v) => truncateLabel(v, 8)} />
              <YAxis tick={axisStyle} tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(0)}K` : v} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey={chart.y} stroke={CHART_COLORS[0]} strokeWidth={2.5} fill={`url(#grad_${chart.id})`} />
            </AreaChart>
          </ResponsiveContainer>
        );

      case 'pie':
        return (
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={data} dataKey={chart.y} nameKey={chart.x} cx="50%" cy="50%" outerRadius={80} innerRadius={40} paddingAngle={2}>
                {data.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, color: '#9ca3af' }} />
            </PieChart>
          </ResponsiveContainer>
        );

      case 'scatter':
        return (
          <ResponsiveContainer width="100%" height={220}>
            <ScatterChart margin={{ top: 5, right: 10, left: 0, bottom: 10 }}>
              <CartesianGrid {...gridStyle} />
              <XAxis dataKey={chart.x} name={chart.x} tick={axisStyle} tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(0)}K` : v} />
              <YAxis dataKey={chart.y} name={chart.y} tick={axisStyle} tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(0)}K` : v} />
              <Tooltip cursor={{ strokeDasharray: '3 3' }} content={<CustomTooltip />} />
              <Scatter data={data} fill={CHART_COLORS[1]} opacity={0.7} />
            </ScatterChart>
          </ResponsiveContainer>
        );

      default:
        return null;
    }
  };

  return (
    <div className="bg-gray-800/60 border border-gray-700/50 rounded-2xl overflow-hidden hover:border-gray-600/60 transition-all duration-300 group">
      <div className="flex items-start justify-between p-4 pb-2">
        <div className="flex-1 min-w-0">
          <h3 className="text-white font-semibold text-sm leading-tight truncate">{chart.title}</h3>
          <p className="text-gray-500 text-xs mt-0.5 truncate capitalize">{chart.type} chart · {chart.x} vs {chart.y}</p>
        </div>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity ml-2 flex-shrink-0">
          <button
            onClick={() => setShowInsight((p) => !p)}
            className={`p-1.5 rounded-lg transition-all text-xs ${showInsight ? 'bg-amber-600/20 text-amber-400' : 'text-gray-500 hover:text-gray-300 hover:bg-gray-700'}`}
            title="Toggle insight"
          >
            <Lightbulb size={13} />
          </button>
          {editable && (
            <>
              <button onClick={() => onEdit?.(chart)} className="p-1.5 rounded-lg text-gray-500 hover:text-blue-400 hover:bg-gray-700 transition-all">
                <Pencil size={13} />
              </button>
              <button onClick={() => onDelete?.(chart.id)} className="p-1.5 rounded-lg text-gray-500 hover:text-red-400 hover:bg-gray-700 transition-all">
                <Trash2 size={13} />
              </button>
            </>
          )}
        </div>
      </div>

      {showInsight && (
        <div className="mx-4 mb-2 rounded-xl p-3 bg-amber-950/30 border border-amber-800/30">
          <div className="flex items-start gap-2 mb-1">
            <Lightbulb size={12} className="text-amber-400 mt-0.5 flex-shrink-0" />
            <span className="text-amber-400 text-xs font-medium">Insight</span>
          </div>
          <p className="text-gray-300 text-xs leading-relaxed">{chart.insight}</p>
          <div className="flex items-start gap-2 mt-2">
            <Briefcase size={12} className="text-blue-400 mt-0.5 flex-shrink-0" />
            <p className="text-gray-400 text-xs leading-relaxed">{chart.business_use}</p>
          </div>
        </div>
      )}

      <div className="px-2 pb-3">
        {data.length > 0 ? renderChart() : (
          <div className="h-52 flex items-center justify-center">
            <div className="text-center">
              <Maximize2 size={24} className="text-gray-600 mx-auto mb-2" />
              <p className="text-gray-600 text-sm">No data available</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
