import { useState, useRef, useCallback } from 'react';
import { Upload, FileText, Database, CheckCircle, AlertCircle, BarChart2, Table, Hash, Calendar, Sparkles } from 'lucide-react';
import { Dataset } from '../types';
import { parseCSV, generateSampleData } from '../utils/csvParser';
import { profileDataset } from '../utils/dataAnalysis';

interface UploadPageProps {
  onDatasetLoaded: (dataset: Dataset) => void;
  currentDataset: Dataset | null;
}

type UploadStatus = 'idle' | 'parsing' | 'profiling' | 'done' | 'error';

export default function UploadPage({ onDatasetLoaded, currentDataset }: UploadPageProps) {
  const [dragOver, setDragOver] = useState(false);
  const [status, setStatus] = useState<UploadStatus>('idle');
  const [error, setError] = useState('');
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processFile = useCallback(async (file: File) => {
    const name = file.name.toLowerCase();
    if (!name.endsWith('.csv') && !name.endsWith('.tsv') && !name.endsWith('.txt')) {
      setError('Please upload a CSV or TSV file.');
      setStatus('error');
      return;
    }

    setStatus('parsing');
    setProgress(20);
    setError('');

    try {
      const data = await parseCSV(file);
      setProgress(60);

      if (!data.length) {
        setError('File is empty or could not be parsed.');
        setStatus('error');
        return;
      }

      setStatus('profiling');
      setProgress(80);

      await new Promise((r) => setTimeout(r, 300));
      const profile = profileDataset(data);

      setProgress(100);
      setStatus('done');

      const dataset: Dataset = {
        id: crypto.randomUUID(),
        name: file.name.replace(/\.[^/.]+$/, ''),
        fileType: 'csv',
        data,
        profile,
        createdAt: new Date(),
      };

      onDatasetLoaded(dataset);
    } catch (err) {
      setError('Failed to parse file. Please ensure it is a valid CSV.');
      setStatus('error');
    }
  }, [onDatasetLoaded]);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) processFile(file);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const loadSampleData = async () => {
    setStatus('profiling');
    setProgress(70);
    await new Promise((r) => setTimeout(r, 400));
    const data = generateSampleData();
    const profile = profileDataset(data);
    setProgress(100);
    setStatus('done');
    onDatasetLoaded({
      id: crypto.randomUUID(),
      name: 'Sample E-commerce Data',
      fileType: 'csv',
      data,
      profile,
      createdAt: new Date(),
    });
  };

  return (
    <div className="flex-1 overflow-y-auto p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`relative rounded-2xl border-2 border-dashed cursor-pointer transition-all duration-300 ${
            dragOver
              ? 'border-blue-400 bg-blue-950/30 scale-[1.01]'
              : status === 'done'
              ? 'border-emerald-600/50 bg-emerald-950/20'
              : status === 'error'
              ? 'border-red-600/50 bg-red-950/20'
              : 'border-gray-700 bg-gray-800/30 hover:border-gray-600 hover:bg-gray-800/50'
          }`}
        >
          <div className="p-12 text-center">
            {status === 'idle' && (
              <>
                <div className="w-14 h-14 rounded-2xl bg-blue-600/20 flex items-center justify-center mx-auto mb-4 border border-blue-700/40">
                  <Upload size={24} className="text-blue-400" />
                </div>
                <h3 className="text-white font-semibold text-lg mb-2">Drop your dataset here</h3>
                <p className="text-gray-400 text-sm mb-4">Supports CSV, TSV files · Drag & drop or click to browse</p>
                <div className="flex items-center justify-center gap-3">
                  <span className="px-3 py-1 rounded-full bg-gray-800 border border-gray-700 text-gray-400 text-xs">.csv</span>
                  <span className="px-3 py-1 rounded-full bg-gray-800 border border-gray-700 text-gray-400 text-xs">.tsv</span>
                  <span className="px-3 py-1 rounded-full bg-gray-800 border border-gray-700 text-gray-400 text-xs">up to 50MB</span>
                </div>
              </>
            )}
            {(status === 'parsing' || status === 'profiling') && (
              <>
                <div className="w-14 h-14 rounded-2xl bg-blue-600/20 flex items-center justify-center mx-auto mb-4 border border-blue-700/40 animate-pulse">
                  <Sparkles size={24} className="text-blue-400" />
                </div>
                <h3 className="text-white font-semibold text-lg mb-2">
                  {status === 'parsing' ? 'Parsing your file…' : 'Profiling columns…'}
                </h3>
                <div className="w-48 mx-auto bg-gray-700 rounded-full h-1.5 mt-4">
                  <div className="bg-blue-500 h-1.5 rounded-full transition-all duration-500" style={{ width: `${progress}%` }} />
                </div>
                <p className="text-gray-500 text-xs mt-2">{progress}% complete</p>
              </>
            )}
            {status === 'done' && (
              <>
                <div className="w-14 h-14 rounded-2xl bg-emerald-600/20 flex items-center justify-center mx-auto mb-4 border border-emerald-700/40">
                  <CheckCircle size={24} className="text-emerald-400" />
                </div>
                <h3 className="text-white font-semibold text-lg mb-1">Dataset Loaded!</h3>
                <p className="text-gray-400 text-sm">Click to upload a different file</p>
              </>
            )}
            {status === 'error' && (
              <>
                <div className="w-14 h-14 rounded-2xl bg-red-600/20 flex items-center justify-center mx-auto mb-4 border border-red-700/40">
                  <AlertCircle size={24} className="text-red-400" />
                </div>
                <h3 className="text-white font-semibold text-lg mb-1">Upload Failed</h3>
                <p className="text-red-400 text-sm">{error}</p>
                <p className="text-gray-500 text-xs mt-2">Click to try again</p>
              </>
            )}
          </div>
          <input ref={fileInputRef} type="file" accept=".csv,.tsv,.txt" className="hidden" onChange={handleFileInput} />
        </div>

        <div className="flex items-center gap-4">
          <div className="flex-1 h-px bg-gray-800" />
          <span className="text-gray-600 text-xs">OR</span>
          <div className="flex-1 h-px bg-gray-800" />
        </div>

        <button
          onClick={loadSampleData}
          className="w-full py-3 rounded-xl border border-gray-700 bg-gray-800/50 hover:bg-gray-800 text-gray-300 hover:text-white text-sm font-medium transition-all flex items-center justify-center gap-2"
        >
          <Sparkles size={15} className="text-teal-400" />
          Load Sample E-commerce Dataset
        </button>

        {currentDataset && (
          <div className="rounded-2xl border border-gray-700 bg-gray-800/50 overflow-hidden">
            <div className="flex items-center gap-3 p-4 border-b border-gray-700/50">
              <div className="w-9 h-9 rounded-xl bg-blue-600/20 flex items-center justify-center border border-blue-700/30">
                <Database size={16} className="text-blue-400" />
              </div>
              <div>
                <div className="text-white font-semibold text-sm">{currentDataset.name}</div>
                <div className="text-gray-500 text-xs">{currentDataset.fileType.toUpperCase()} · Loaded {currentDataset.createdAt.toLocaleDateString()}</div>
              </div>
              <div className="ml-auto flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-medium border border-emerald-700/30">Active</span>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4">
              {[
                { icon: Table, label: 'Rows', value: currentDataset.profile.rowCount.toLocaleString(), color: 'text-blue-400' },
                { icon: Hash, label: 'Columns', value: currentDataset.profile.columnCount, color: 'text-teal-400' },
                { icon: BarChart2, label: 'Numeric', value: currentDataset.profile.numericColumns.length, color: 'text-green-400' },
                { icon: Calendar, label: 'Date Cols', value: currentDataset.profile.datetimeColumns.length, color: 'text-orange-400' },
              ].map(({ icon: Icon, label, value, color }) => (
                <div key={label} className="rounded-xl bg-gray-700/40 p-3 flex items-center gap-3">
                  <Icon size={16} className={color} />
                  <div>
                    <div className="text-white font-semibold text-sm">{value}</div>
                    <div className="text-gray-500 text-xs">{label}</div>
                  </div>
                </div>
              ))}
            </div>

            <div className="px-4 pb-4">
              <div className="text-gray-400 text-xs font-medium mb-2">Column Profile</div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-gray-700">
                      <th className="text-left text-gray-500 pb-2 font-medium">Column</th>
                      <th className="text-left text-gray-500 pb-2 font-medium">Type</th>
                      <th className="text-left text-gray-500 pb-2 font-medium">Unique</th>
                      <th className="text-left text-gray-500 pb-2 font-medium">Nulls</th>
                    </tr>
                  </thead>
                  <tbody>
                    {currentDataset.profile.columns.map((col) => (
                      <tr key={col.name} className="border-b border-gray-800/50">
                        <td className="py-1.5 text-white font-medium">{col.name}</td>
                        <td className="py-1.5">
                          <span className={`px-2 py-0.5 rounded text-xs ${
                            col.type === 'numeric' ? 'bg-blue-900/40 text-blue-400' :
                            col.type === 'categorical' ? 'bg-teal-900/40 text-teal-400' :
                            col.type === 'datetime' ? 'bg-orange-900/40 text-orange-400' :
                            'bg-gray-700 text-gray-400'
                          }`}>{col.type}</span>
                        </td>
                        <td className="py-1.5 text-gray-300">{col.uniqueCount}</td>
                        <td className="py-1.5 text-gray-300">{col.nullCount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {currentDataset.profile.columns.some((c) => c.type === 'numeric' && c.mean !== undefined) && (
              <div className="px-4 pb-4">
                <div className="text-gray-400 text-xs font-medium mb-2">Numeric Statistics</div>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                  {currentDataset.profile.columns.filter((c) => c.type === 'numeric').map((col) => (
                    <div key={col.name} className="rounded-xl bg-gray-700/30 p-3">
                      <div className="text-gray-300 text-xs font-medium mb-1 truncate">{col.name}</div>
                      <div className="space-y-0.5 text-xs text-gray-500">
                        <div className="flex justify-between"><span>Min</span><span className="text-gray-300">{col.min?.toFixed(2)}</span></div>
                        <div className="flex justify-between"><span>Max</span><span className="text-gray-300">{col.max?.toFixed(2)}</span></div>
                        <div className="flex justify-between"><span>Mean</span><span className="text-gray-300">{col.mean?.toFixed(2)}</span></div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
