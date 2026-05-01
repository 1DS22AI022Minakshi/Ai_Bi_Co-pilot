export type ChartType = 'bar' | 'line' | 'area' | 'pie' | 'scatter' | 'stacked';

export interface ColumnProfile {
  name: string;
  type: 'numeric' | 'categorical' | 'datetime' | 'text';
  nullCount: number;
  uniqueCount: number;
  min?: number;
  max?: number;
  mean?: number;
  median?: number;
  topValues?: Array<{ value: string; count: number }>;
}

export interface DatasetProfile {
  rowCount: number;
  columnCount: number;
  columns: ColumnProfile[];
  numericColumns: string[];
  categoricalColumns: string[];
  datetimeColumns: string[];
}

export interface Dataset {
  id: string;
  name: string;
  fileType: string;
  data: Record<string, unknown>[];
  profile: DatasetProfile;
  createdAt: Date;
}

export interface KPI {
  id: string;
  title: string;
  value: string | number;
  description: string;
  trend?: number;
  trendLabel?: string;
  icon?: string;
  color?: 'blue' | 'green' | 'teal' | 'orange' | 'red';
}

export interface ChartConfig {
  id: string;
  type: ChartType;
  title: string;
  x: string;
  y: string;
  groupBy?: string;
  insight: string;
  business_use: string;
  color?: string;
  width?: 1 | 2;
}

export interface DashboardConfig {
  id: string;
  name: string;
  kpis: KPI[];
  charts: ChartConfig[];
  filters: string[];
  layout: { grid: '2-column' | '3-column' };
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  chartData?: ChartConfig & { data: Record<string, unknown>[] };
  tableData?: Record<string, unknown>[];
  timestamp: Date;
}

export interface Document {
  id: string;
  name: string;
  fileType: string;
  content: string;
  summary: string;
  keyInsights: string[];
  status?: 'processing' | 'complete' | 'error';
  createdAt: Date;
}

export type Page = 'upload' | 'dashboard' | 'chat' | 'documents';

export interface AppState {
  currentPage: Page;
  datasets: Dataset[];
  activeDataset: Dataset | null;
  dashboardConfig: DashboardConfig | null;
  chatMessages: ChatMessage[];
  documents: Document[];
  isDarkMode: boolean;
  isLoading: boolean;
}
