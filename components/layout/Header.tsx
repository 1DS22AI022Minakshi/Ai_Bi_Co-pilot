import { Sun, Moon, Database } from 'lucide-react';
import { Page } from '../../types';

interface HeaderProps {
  currentPage: Page;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  rowCount?: number;
  colCount?: number;
}

const pageTitles: Record<Page, { title: string; subtitle: string }> = {
  upload: { title: 'Data Upload', subtitle: 'Import and manage your datasets' },
  dashboard: { title: 'Analytics Dashboard', subtitle: 'AI-powered business intelligence' },
  chat: { title: 'AI Data Chat', subtitle: 'Ask questions about your data in natural language' },
  documents: { title: 'Document Intelligence', subtitle: 'Analyze PDFs and text documents with AI' },
};

export default function Header({ currentPage, isDarkMode, onToggleDarkMode, rowCount, colCount }: HeaderProps) {
  const { title, subtitle } = pageTitles[currentPage];

  return (
    <header className="h-16 flex items-center justify-between px-6 bg-gray-900/80 backdrop-blur-sm border-b border-gray-800 flex-shrink-0">
      <div>
        <h1 className="text-white font-semibold text-lg leading-tight">{title}</h1>
        <p className="text-gray-500 text-xs">{subtitle}</p>
      </div>

      <div className="flex items-center gap-3">
        {rowCount !== undefined && (
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gray-800 border border-gray-700">
            <Database size={13} className="text-teal-400" />
            <span className="text-gray-300 text-xs">{rowCount.toLocaleString()} rows</span>
            <span className="text-gray-600">·</span>
            <span className="text-gray-300 text-xs">{colCount} cols</span>
          </div>
        )}

        <div className="flex items-center gap-1">
          <button
            onClick={onToggleDarkMode}
            className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-all"
            title="Toggle theme"
          >
            {isDarkMode ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </div>
    </header>
  );
}
