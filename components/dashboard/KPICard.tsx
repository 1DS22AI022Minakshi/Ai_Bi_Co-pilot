import { TrendingUp, TrendingDown, BarChart2, DollarSign, ShoppingCart, Users, Activity } from 'lucide-react';
import { KPI } from '../../types';

interface KPICardProps {
  kpi: KPI;
}

const colorMap = {
  blue: {
    bg: 'from-blue-600/20 to-blue-800/10',
    border: 'border-blue-700/40',
    icon: 'bg-blue-600/30 text-blue-400',
    text: 'text-blue-400',
  },
  green: {
    bg: 'from-emerald-600/20 to-emerald-800/10',
    border: 'border-emerald-700/40',
    icon: 'bg-emerald-600/30 text-emerald-400',
    text: 'text-emerald-400',
  },
  teal: {
    bg: 'from-teal-600/20 to-teal-800/10',
    border: 'border-teal-700/40',
    icon: 'bg-teal-600/30 text-teal-400',
    text: 'text-teal-400',
  },
  orange: {
    bg: 'from-orange-600/20 to-orange-800/10',
    border: 'border-orange-700/40',
    icon: 'bg-orange-600/30 text-orange-400',
    text: 'text-orange-400',
  },
  red: {
    bg: 'from-red-600/20 to-red-800/10',
    border: 'border-red-700/40',
    icon: 'bg-red-600/30 text-red-400',
    text: 'text-red-400',
  },
};

const icons = [DollarSign, ShoppingCart, Users, BarChart2, Activity, TrendingUp];

export default function KPICard({ kpi }: KPICardProps) {
  const color = colorMap[kpi.color || 'blue'];
  const IconComponent = icons[Math.abs(kpi.id.charCodeAt(0)) % icons.length];
  const hasTrend = kpi.trend !== undefined;
  const trendPositive = (kpi.trend || 0) >= 0;

  return (
    <div className={`relative rounded-2xl p-5 border bg-gradient-to-br ${color.bg} ${color.border} backdrop-blur-sm overflow-hidden group hover:scale-[1.02] transition-all duration-300`}>
      <div className="absolute top-0 right-0 w-24 h-24 rounded-full bg-white/5 -translate-y-8 translate-x-8" />

      <div className="relative">
        <div className="flex items-start justify-between mb-3">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${color.icon}`}>
            <IconComponent size={17} />
          </div>
          {hasTrend && (
            <div className={`flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-lg ${
              trendPositive ? 'bg-emerald-500/15 text-emerald-400' : 'bg-red-500/15 text-red-400'
            }`}>
              {trendPositive ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
              {Math.abs(kpi.trend!)}%
            </div>
          )}
        </div>

        <div className="text-2xl font-bold text-white tracking-tight mb-1">{kpi.value}</div>
        <div className="text-gray-300 text-sm font-medium mb-0.5">{kpi.title}</div>
        <div className="text-gray-500 text-xs leading-relaxed">{kpi.description}</div>

        {hasTrend && kpi.trendLabel && (
          <div className="mt-2 text-xs text-gray-600">{kpi.trendLabel}</div>
        )}
      </div>
    </div>
  );
}
