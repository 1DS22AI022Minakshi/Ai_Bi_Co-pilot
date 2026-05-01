const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8001';

interface UploadResponse {
  id: string;
  name: string;
  file_type: string;
  row_count: number;
  column_count: number;
  profile: {
    row_count: number;
    column_count: number;
    columns: Array<{
      name: string;
      type: string;
      null_count: number;
      unique_count: number;
      min_val?: number;
      max_val?: number;
      mean_val?: number;
    }>;
    numeric_columns: string[];
    categorical_columns: string[];
    datetime_columns: string[];
  };
  created_at: string;
}

interface DashboardResponse {
  config: {
    id: string;
    name: string;
    kpis: any[];
    charts: any[];
    filters: string[];
    layout: { grid: string };
  };
  chart_data: Record<string, any[]>;
}

interface ChatResponse {
  message: {
    id: string;
    role: string;
    content: string;
    chart_data?: any;
    table_data?: any[];
    timestamp: string;
  };
  session_id: string;
}

interface DocumentResponse {
  id: string;
  name: string;
  file_type: string;
  summary: string;
  key_insights: string[];
  created_at: string;
}

interface DocumentQueryResponse {
  answer: string;
  relevant_sections: string[];
}

class APIClient {
  private baseUrl: string;

  constructor() {
    this.baseUrl = API_URL;
  }

  async health() {
    const response = await fetch(`${this.baseUrl}/health`);
    if (!response.ok) throw new Error('Health check failed');
    return response.json();
  }

  async uploadDataset(file: File): Promise<UploadResponse> {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${this.baseUrl}/api/datasets/upload`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) throw new Error('Upload failed');
    return response.json();
  }

  async generateDashboard(datasetId: string): Promise<DashboardResponse> {
    const response = await fetch(`${this.baseUrl}/api/dashboards/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dataset_id: datasetId }),
    });

    if (!response.ok) throw new Error('Dashboard generation failed');
    return response.json();
  }

  async queryData(datasetId: string, query: string): Promise<ChatResponse> {
    const response = await fetch(`${this.baseUrl}/api/chat/query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        dataset_id: datasetId,
        query: query,
      }),
    });

    if (!response.ok) throw new Error('Query failed');
    return response.json();
  }

  async uploadDocument(file: File): Promise<DocumentResponse> {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${this.baseUrl}/api/documents/upload`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) throw new Error('Document upload failed');
    return response.json();
  }

  async queryDocument(docId: string, query: string): Promise<DocumentQueryResponse> {
    const response = await fetch(`${this.baseUrl}/api/documents/query`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        document_id: docId,
        query: query,
      }),
    });

    if (!response.ok) throw new Error('Document query failed');
    return response.json();
  }

  async getDataset(datasetId: string) {
    const response = await fetch(`${this.baseUrl}/api/datasets/${datasetId}`);
    if (!response.ok) throw new Error('Failed to fetch dataset');
    return response.json();
  }

  async getDashboard(datasetId: string) {
    const response = await fetch(`${this.baseUrl}/api/dashboard/${datasetId}`);
    if (!response.ok) throw new Error('Failed to fetch dashboard');
    return response.json();
  }

  async getDocument(docId: string) {
    const response = await fetch(`${this.baseUrl}/api/documents/${docId}`);
    if (!response.ok) throw new Error('Failed to fetch document');
    return response.json();
  }
}

export const apiClient = new APIClient();
