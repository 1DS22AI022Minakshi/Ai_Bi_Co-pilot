import { useState, useMemo, useRef } from 'react';
import { Plus, RefreshCw, LayoutGrid } from 'lucide-react';
import KPICard from '../components/dashboard/KPICard';
import ChartCard from '../components/dashboard/ChartCard';
import ChartEditor from '../components/dashboard/ChartEditor';
import FilterBar from '../components/dashboard/FilterBar';
import { KPISkeleton, ChartSkeleton } from '../components/ui/LoadingSkeleton';
import { ChartConfig, DashboardConfig, Dataset } from '../types';
import { generateDashboard } from '../utils/dashboardGenerator';
import { aggregateBy, computeTimeSeries, getTopN } from '../utils/dataAnalysis';

interface DashboardPageProps {
  dataset: Dataset | null;
  dashboardConfig: DashboardConfig | null;
  chartDataMap: Record<string, Record<string, unknown>[]>;
  onDashboardUpdate: (config: DashboardConfig, chartData: Record<string, Record<string, unknown>[]>) => void;
  isLoading: boolean;
}

export default function DashboardPage({ dataset, dashboardConfig, chartDataMap, onDashboardUpdate, isLoading }: DashboardPageProps) {
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingChart, setEditingChart] = useState<ChartConfig | null>(null);
  const [activeFilters, setActiveFilters] = useState<Record<string, string>>({});

  const filteredData = useMemo(() => {
    if (!dataset) return [];
    let d = dataset.data;
    Object.entries(activeFilters).forEach(([col, val]) => {
      if (!val) return;
      d = d.filter((row) => {
        const rowVal = String(row[col] ?? '');
        if (val.length === 7) return rowVal.startsWith(val);
        return rowVal === val;
      });
    });
    return d;
  }, [dataset, activeFilters]);

  const getChartData = (chart: ChartConfig): Record<string, unknown>[] => {
    const hasActiveFilter = Object.values(activeFilters).some((v) => v !== '');
    if (!hasActiveFilter && chartDataMap[chart.id]) return chartDataMap[chart.id];

    const data = filteredData;
    if (!data.length) return [];

    if (chart.type === 'area' || chart.type === 'line') {
      const dateCol = dataset?.profile.datetimeColumns[0];
      if (dateCol && chart.x === dateCol) return computeTimeSeries(data, chart.x, chart.y);
    }
    if (chart.type === 'scatter') {
      return data.slice(0, 200).map((r) => ({ [chart.x]: Number(r[chart.x]), [chart.y]: Number(r[chart.y]) }));
    }
    return getTopN(data, chart.x, chart.y, 10, 'sum');
  };

  const handleRegenerate = () => {
    if (!dataset) return;
    const { config, chartData } = generateDashboard(dataset.data, dataset.profile, dataset.name);
    config.layout.grid = Math.random() > 0.6 ? '2-column' : '3-column';
    onDashboardUpdate(config, chartData);
    setActiveFilters({});
  };

  const handleSaveChart = (chart: ChartConfig) => {
    if (!dashboardConfig || !dataset) return;
    const isNew = !dashboardConfig.charts.find((c) => c.id === chart.id);
    const charts = isNew
      ? [...dashboardConfig.charts, chart]
      : dashboardConfig.charts.map((c) => (c.id === chart.id ? chart : c));

    const newData = getTopN(dataset.data, chart.x, chart.y, 10, 'sum');
    const newChartData = { ...chartDataMap, [chart.id]: newData };
    onDashboardUpdate({ ...dashboardConfig, charts }, newChartData);
  };

  const handleDeleteChart = (id: string) => {
    if (!dashboardConfig) return;
    const charts = dashboardConfig.charts.filter((c) => c.id !== id);
    onDashboardUpdate({ ...dashboardConfig, charts }, chartDataMap);
  };

  if (!dataset) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center max-w-sm">
          <div className="w-16 h-16 rounded-2xl bg-gray-800 flex items-center justify-center mx-auto mb-4">
            <LayoutGrid size={28} className="text-gray-600" />
          </div>
          <h3 className="text-white font-semibold text-lg mb-2">No Dataset Loaded</h3>
          <p className="text-gray-500 text-sm">Upload a CSV or Excel file to automatically generate a business intelligence dashboard.</p>
        </div>
      </div>
    );
  }

  if (isLoading || !dashboardConfig) {
    return (
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {Array.from({ length: 5 }).map((_, i) => <KPISkeleton key={i} />)}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <ChartSkeleton key={i} />)}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto relative print:bg-white print:text-black">
      <style>{`
        @media print {
          .no-export, .sidebar, .header { display: none !important; }
          .flex-1 { overflow: visible !important; height: auto !important; }
          .p-6 { padding: 0 !important; }
          .grid { gap: 20px !important; }
          canvas { max-width: 100% !important; height: auto !important; }
        }
      `}</style>
      
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3 sticky top-0 z-20 bg-gray-950/80 backdrop-blur-md py-2 -mx-2 px-2 no-export">
          <FilterBar
            filters={dashboardConfig.filters}
            profile={dataset.profile}
            data={dataset.data}
            activeFilters={activeFilters}
            onFilterChange={(col, val) => setActiveFilters((p) => ({ ...p, [col]: val }))}
            onClearFilters={() => setActiveFilters({})}
          />
          <div className="flex items-center gap-2 ml-auto no-export">
            <button
              onClick={() => { setEditingChart(null); setEditorOpen(true); }}
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-all shadow-lg shadow-blue-900/20"
            >
              <Plus size={14} />
              Add Chart
            </button>
            <button
              onClick={handleRegenerate}
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-300 text-sm transition-all border border-gray-700"
            >
              <RefreshCw size={14} />
              Regenerate
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {dashboardConfig.kpis.map((kpi) => (
            <KPICard key={kpi.id} kpi={kpi} />
          ))}
        </div>

        <div className={`grid gap-4 ${dashboardConfig.layout.grid === '2-column' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'}`}>
          {dashboardConfig.charts.map((chart) => (
            <ChartCard
              key={chart.id}
              chart={chart}
              data={getChartData(chart)}
              onEdit={(c) => { setEditingChart(c); setEditorOpen(true); }}
              onDelete={handleDeleteChart}
              editable
            />
          ))}
        </div>

        {dashboardConfig.charts.length === 0 && (
          <div className="text-center py-16">
            <p className="text-gray-500 text-sm">No charts yet. Click "Add Chart" to build your dashboard.</p>
          </div>
        )}
      </div>

      <ChartEditor
        isOpen={editorOpen}
        onClose={() => { setEditorOpen(false); setEditingChart(null); }}
        chart={editingChart}
        profile={dataset.profile}
        onSave={handleSaveChart}
      />
    </div>
  );
}
