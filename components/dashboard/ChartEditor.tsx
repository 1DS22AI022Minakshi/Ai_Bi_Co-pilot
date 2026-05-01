import { useState } from 'react';
import Modal from '../ui/Modal';
import { ChartConfig, ChartType, DatasetProfile } from '../../types';

interface ChartEditorProps {
  isOpen: boolean;
  onClose: () => void;
  chart: ChartConfig | null;
  profile: DatasetProfile | null;
  onSave: (chart: ChartConfig) => void;
}

const chartTypes: { value: ChartType; label: string }[] = [
  { value: 'bar', label: 'Bar Chart' },
  { value: 'line', label: 'Line Chart' },
  { value: 'area', label: 'Area Chart' },
  { value: 'pie', label: 'Pie Chart' },
  { value: 'scatter', label: 'Scatter Plot' },
];

export default function ChartEditor({ isOpen, onClose, chart, profile, onSave }: ChartEditorProps) {
  const [form, setForm] = useState<ChartConfig>(
    chart || {
      id: crypto.randomUUID(),
      type: 'bar',
      title: '',
      x: '',
      y: '',
      insight: '',
      business_use: '',
    }
  );

  const allColumns = profile?.columns.map((c) => c.name) || [];
  const numericCols = profile?.numericColumns || [];
  const categoricalCols = profile?.categoricalColumns || [];
  const datetimeCols = profile?.datetimeColumns || [];

  const handleChange = (key: keyof ChartConfig, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = () => {
    if (!form.title || !form.x || !form.y) return;
    onSave(form);
    onClose();
  };

  const inputClass = 'w-full bg-gray-800 border border-gray-700 rounded-xl px-3 py-2.5 text-white text-sm placeholder-gray-600 focus:outline-none focus:border-blue-500 transition-colors';
  const labelClass = 'block text-gray-400 text-xs font-medium mb-1.5';

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={chart ? 'Edit Chart' : 'Add New Chart'} size="lg">
      <div className="space-y-4">
        <div>
          <label className={labelClass}>Chart Title</label>
          <input className={inputClass} placeholder="e.g. Revenue by Category" value={form.title} onChange={(e) => handleChange('title', e.target.value)} />
        </div>

        <div>
          <label className={labelClass}>Chart Type</label>
          <select className={inputClass} value={form.type} onChange={(e) => handleChange('type', e.target.value as ChartType)}>
            {chartTypes.map((t) => (
              <option key={t.value} value={t.value} className="bg-gray-800">{t.label}</option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>X Axis (Category / Date)</label>
            <select className={inputClass} value={form.x} onChange={(e) => handleChange('x', e.target.value)}>
              <option value="" className="bg-gray-800">Select column</option>
              {[...categoricalCols, ...datetimeCols, ...allColumns].filter((v, i, a) => a.indexOf(v) === i).map((col) => (
                <option key={col} value={col} className="bg-gray-800">{col}</option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Y Axis (Metric)</label>
            <select className={inputClass} value={form.y} onChange={(e) => handleChange('y', e.target.value)}>
              <option value="" className="bg-gray-800">Select column</option>
              {(numericCols.length > 0 ? numericCols : allColumns).map((col) => (
                <option key={col} value={col} className="bg-gray-800">{col}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className={labelClass}>Insight (what this chart shows)</label>
          <textarea className={`${inputClass} resize-none`} rows={2} placeholder="e.g. Technology category generates highest revenue" value={form.insight} onChange={(e) => handleChange('insight', e.target.value)} />
        </div>

        <div>
          <label className={labelClass}>Business Use (how to use this chart)</label>
          <textarea className={`${inputClass} resize-none`} rows={2} placeholder="e.g. Focus marketing on high-performing categories" value={form.business_use} onChange={(e) => handleChange('business_use', e.target.value)} />
        </div>

        <div className="flex gap-3 pt-2">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-gray-700 text-gray-400 hover:text-white hover:border-gray-600 transition-all text-sm">
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={!form.title || !form.x || !form.y}
            className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 disabled:text-gray-500 text-white text-sm font-medium transition-all"
          >
            {chart ? 'Save Changes' : 'Add Chart'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
