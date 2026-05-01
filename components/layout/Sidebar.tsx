import { BarChart3, MessageSquare, Upload, FileText, Zap, ChevronLeft, ChevronRight } from 'lucide-react';
import { Page } from '../../types';

interface SidebarProps {
  currentPage: Page;
  onNavigate: (page: Page) => void;
  collapsed: boolean;
  onToggle: () => void;
  datasetName?: string;
}

const navItems: { page: Page; icon: typeof BarChart3; label: string; description: string }[] = [
  { page: 'upload', icon: Upload, label: 'Data Upload', description: 'Import datasets' },
  { page: 'dashboard', icon: BarChart3, label: 'Dashboard', description: 'Visual analytics' },
  { page: 'chat', icon: MessageSquare, label: 'AI Chat', description: 'Query your data' },
  { page: 'documents', icon: FileText, label: 'Documents', description: 'PDF & text analysis' },
];

export default function Sidebar({ currentPage, onNavigate, collapsed, onToggle, datasetName }: SidebarProps) {
  return (
    <aside className={`relative flex flex-col bg-gray-900 border-r border-gray-800 transition-all duration-300 ${collapsed ? 'w-16' : 'w-64'} flex-shrink-0`}>
      <div className={`flex items-center gap-3 px-4 py-5 border-b border-gray-800 ${collapsed ? 'justify-center' : ''}`}>
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-teal-400 flex items-center justify-center flex-shrink-0">
          <Zap size={16} className="text-white" />
        </div>
        {!collapsed && (
          <div>
            <div className="text-white font-bold text-sm leading-tight">BI Copilot</div>
            <div className="text-gray-500 text-xs">AI Analytics</div>
          </div>
        )}
      </div>

      {!collapsed && datasetName && (
        <div className="mx-3 mt-3 px-3 py-2 rounded-lg bg-blue-950/50 border border-blue-800/50">
          <div className="text-blue-400 text-xs font-medium truncate">{datasetName}</div>
          <div className="text-gray-500 text-xs">Active dataset</div>
        </div>
      )}

      <nav className="flex-1 py-4 space-y-1 px-2">
        {navItems.map(({ page, icon: Icon, label, description }) => {
          const active = currentPage === page;
          return (
            <button
              key={page}
              onClick={() => onNavigate(page)}
              title={collapsed ? label : undefined}
              className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl transition-all duration-200 group ${
                active
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/30'
                  : 'text-gray-400 hover:bg-gray-800 hover:text-white'
              } ${collapsed ? 'justify-center' : ''}`}
            >
              <Icon size={18} className="flex-shrink-0" />
              {!collapsed && (
                <div className="text-left">
                  <div className="text-sm font-medium">{label}</div>
                  <div className={`text-xs ${active ? 'text-blue-200' : 'text-gray-600 group-hover:text-gray-500'}`}>{description}</div>
                </div>
              )}
              {!collapsed && active && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-blue-300" />
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-gray-800">
        <button
          onClick={onToggle}
          className="w-full flex items-center justify-center p-2 rounded-lg text-gray-500 hover:text-gray-300 hover:bg-gray-800 transition-all"
        >
          {collapsed ? <ChevronRight size={16} /> : <><ChevronLeft size={16} /><span className="ml-2 text-xs">Collapse</span></>}
        </button>
      </div>
    </aside>
  );
}
