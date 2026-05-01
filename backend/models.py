from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from datetime import datetime


class ColumnProfile(BaseModel):
    name: str
    type: str
    null_count: int = 0
    unique_count: int = 0
    min_val: Optional[float] = None
    max_val: Optional[float] = None
    mean_val: Optional[float] = None
    top_values: Optional[List[Dict[str, Any]]] = None


class DatasetProfile(BaseModel):
    row_count: int
    column_count: int
    columns: List[ColumnProfile]
    numeric_columns: List[str]
    categorical_columns: List[str]
    datetime_columns: List[str]


class KPICard(BaseModel):
    id: str
    title: str
    value: str | float
    description: str
    trend: Optional[float] = None
    trend_label: Optional[str] = None
    color: Optional[str] = None


class ChartConfig(BaseModel):
    id: str
    type: str
    title: str
    x: str
    y: str
    group_by: Optional[str] = None
    insight: str
    business_use: str
    color: Optional[str] = None
    width: Optional[int] = 1


class DashboardConfig(BaseModel):
    id: str
    name: str
    kpis: List[KPICard]
    charts: List[ChartConfig]
    filters: List[str]
    layout: Dict[str, str]


class DatasetUpload(BaseModel):
    name: str
    description: Optional[str] = None
    file_type: str


class DatasetResponse(BaseModel):
    id: str
    name: str
    file_type: str
    row_count: int
    column_count: int
    profile: DatasetProfile
    created_at: datetime


class DashboardGenerateRequest(BaseModel):
    dataset_id: str


class DashboardGenerateResponse(BaseModel):
    config: DashboardConfig
    chart_data: Dict[str, List[Dict[str, Any]]]


class ChatMessage(BaseModel):
    id: str
    role: str
    content: str
    chart_data: Optional[Dict[str, Any]] = None
    table_data: Optional[List[Dict[str, Any]]] = None
    timestamp: datetime


class ChatRequest(BaseModel):
    dataset_id: str
    query: str


class ChatResponse(BaseModel):
    message: ChatMessage
    session_id: str


class DocumentUpload(BaseModel):
    name: str
    file_type: str


class DocumentResponse(BaseModel):
    id: str
    name: str
    file_type: str
    summary: str
    key_insights: List[str]
    created_at: datetime


class DocumentQueryRequest(BaseModel):
    document_id: str
    query: str


class DocumentQueryResponse(BaseModel):
    answer: str
    relevant_sections: List[str]


class AIResponse(BaseModel):
    text: str
    has_chart: bool = False
    has_table: bool = False
