import { useState, useEffect } from 'react';
import Sidebar from './components/layout/Sidebar';
import Header from './components/layout/Header';
import UploadPage from './pages/UploadPage';
import DashboardPage from './pages/DashboardPage';
import ChatPage from './pages/ChatPage';
import DocumentsPage from './pages/DocumentsPage';
import { AppState, Dataset, DashboardConfig, ChatMessage, Document, Page } from './types';
import { generateDashboard } from './utils/dashboardGenerator';

const initialState: AppState = {
  currentPage: 'upload',
  datasets: [],
  activeDataset: null,
  dashboardConfig: null,
  chatMessages: [],
  documents: [],
  isDarkMode: true,
  isLoading: false,
};

export default function App() {
  const [state, setState] = useState<AppState>(initialState);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [chartDataMap, setChartDataMap] = useState<Record<string, Record<string, unknown>[]>>({});

  useEffect(() => {
    document.body.style.background = '#0f172a';
  }, []);

  const handleDatasetLoaded = (dataset: Dataset) => {
    setState((prev) => ({ ...prev, isLoading: true, activeDataset: dataset }));

    setTimeout(() => {
      const { config, chartData } = generateDashboard(dataset.data, dataset.profile, dataset.name);
      setChartDataMap(chartData);
      setState((prev) => ({
        ...prev,
        activeDataset: dataset,
        datasets: [...prev.datasets.filter((d) => d.id !== dataset.id), dataset],
        dashboardConfig: config,
        chatMessages: [],
        isLoading: false,
        currentPage: 'dashboard',
      }));
    }, 200);
  };

  const handleDashboardUpdate = (config: DashboardConfig, newChartData: Record<string, Record<string, unknown>[]>) => {
    setChartDataMap(newChartData);
    setState((prev) => ({ ...prev, dashboardConfig: config }));
  };

  const handleMessagesUpdate = (messages: ChatMessage[]) => {
    setState((prev) => ({ ...prev, chatMessages: messages }));
  };

  const handleDocumentsUpdate = (docs: Document[]) => {
    setState((prev) => ({ ...prev, documents: docs }));
  };

  const navigate = (page: Page) => {
    setState((prev) => ({ ...prev, currentPage: page }));
  };

  const toggleDarkMode = () => {
    setState((prev) => ({ ...prev, isDarkMode: !prev.isDarkMode }));
  };

  return (
    <div className="h-screen flex overflow-hidden bg-gray-950 text-white">
      <Sidebar
        currentPage={state.currentPage}
        onNavigate={navigate}
        collapsed={sidebarCollapsed}
        onToggle={() => setSidebarCollapsed((p) => !p)}
        datasetName={state.activeDataset?.name}
      />

      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <Header
          currentPage={state.currentPage}
          isDarkMode={state.isDarkMode}
          onToggleDarkMode={toggleDarkMode}
          rowCount={state.activeDataset?.profile.rowCount}
          colCount={state.activeDataset?.profile.columnCount}
        />

        {state.currentPage === 'upload' && (
          <UploadPage
            onDatasetLoaded={handleDatasetLoaded}
            currentDataset={state.activeDataset}
          />
        )}
        {state.currentPage === 'dashboard' && (
          <DashboardPage
            dataset={state.activeDataset}
            dashboardConfig={state.dashboardConfig}
            chartDataMap={chartDataMap}
            onDashboardUpdate={handleDashboardUpdate}
            isLoading={state.isLoading}
          />
        )}
        {state.currentPage === 'chat' && (
          <ChatPage
            dataset={state.activeDataset}
            messages={state.chatMessages}
            onMessagesUpdate={handleMessagesUpdate}
          />
        )}
        {state.currentPage === 'documents' && (
          <DocumentsPage
            documents={state.documents}
            onDocumentsUpdate={handleDocumentsUpdate}
          />
        )}
      </div>
    </div>
  );
}
