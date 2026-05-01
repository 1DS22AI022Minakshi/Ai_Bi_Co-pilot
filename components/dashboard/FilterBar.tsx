import { Filter, X } from 'lucide-react';
import { DatasetProfile } from '../../types';

interface FilterBarProps {
  filters: string[];
  profile: DatasetProfile;
  data: Record<string, unknown>[];
  activeFilters: Record<string, string>;
  onFilterChange: (col: string, value: string) => void;
  onClearFilters: () => void;
}

export default function FilterBar({ filters, profile, data, activeFilters, onFilterChange, onClearFilters }: FilterBarProps) {
  const hasActiveFilters = Object.values(activeFilters).some((v) => v !== '');

  const getUniqueValues = (col: string): string[] => {
    const vals = [...new Set(data.map((r) => String(r[col] ?? '')).filter((v) => v !== ''))];
    return vals.slice(0, 30);
  };

  const getDateRange = (col: string): { min: string; max: string } => {
    const dates = data.map((r) => String(r[col] ?? '')).filter(Boolean).sort();
    return { min: dates[0]?.substring(0, 7) || '', max: dates[dates.length - 1]?.substring(0, 7) || '' };
  };

  if (filters.length === 0) return null;

  return (
    <div className="flex items-center gap-3 flex-wrap">
      <div className="flex items-center gap-1.5 text-gray-500">
        <Filter size={13} />
        <span className="text-xs font-medium">Filters</span>
      </div>

      {filters.map((col) => {
        const colProfile = profile.columns.find((c) => c.name === col);
        const isDate = colProfile?.type === 'datetime' || profile.datetimeColumns.includes(col);

        if (isDate) {
          const { min, max } = getDateRange(col);
          return (
            <div key={col} className="flex items-center gap-1">
              <span className="text-gray-500 text-xs">{col}:</span>
              <input
                type="month"
                min={min}
                max={max}
                value={activeFilters[col] || ''}
                onChange={(e) => onFilterChange(col, e.target.value)}
                className="bg-gray-800 border border-gray-700 rounded-lg px-2 py-1 text-white text-xs focus:outline-none focus:border-blue-500"
              />
            </div>
          );
        }

        const uniqueVals = getUniqueValues(col);
        return (
          <div key={col} className="flex items-center gap-1">
            <span className="text-gray-500 text-xs capitalize">{col.replace(/_/g, ' ')}:</span>
            <select
              value={activeFilters[col] || ''}
              onChange={(e) => onFilterChange(col, e.target.value)}
              className="bg-gray-800 border border-gray-700 rounded-lg px-2 py-1 text-white text-xs focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              <option value="" className="bg-gray-800">All</option>
              {uniqueVals.map((v) => (
                <option key={v} value={v} className="bg-gray-800">{v}</option>
              ))}
            </select>
          </div>
        );
      })}

      {hasActiveFilters && (
        <button onClick={onClearFilters} className="flex items-center gap-1 px-2 py-1 rounded-lg bg-gray-700 text-gray-300 hover:bg-gray-600 text-xs transition-all">
          <X size={11} />
          Clear
        </button>
      )}
    </div>
  );
}
