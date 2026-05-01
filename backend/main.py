import logging
import io
import uuid
from typing import Dict, List
from fastapi import FastAPI, File, UploadFile, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
import pandas as pd

from config import settings
from models import (
    DashboardGenerateRequest, DashboardGenerateResponse,
    ChatRequest, ChatResponse, ChatMessage,
    DocumentUpload, DocumentResponse, DocumentQueryRequest, DocumentQueryResponse,
    DatasetResponse, DatasetProfile, ColumnProfile
)
from ollama_service import ollama_service
from data_processor import data_processor
from dashboard_generator import dashboard_generator
from document_processor import document_processor

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="BI Copilot Backend",
    description="AI-powered Business Intelligence API with Ollama integration",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

datasets: Dict[str, pd.DataFrame] = {}
dashboards: Dict[str, Dict] = {}
documents: Dict[str, Dict] = {}
chat_sessions: Dict[str, List[ChatMessage]] = {}


@app.get("/health")
async def health_check():
    """Health check endpoint."""
    ollama_available = ollama_service.is_available()
    return {
        "status": "ok",
        "ollama_available": ollama_available,
        "model": settings.OLLAMA_MODEL if ollama_available else "unavailable"
    }


@app.post("/api/datasets/upload")
async def upload_dataset(file: UploadFile = File(...)):
    """Upload and process a CSV dataset."""
    try:
        filename_lower = file.filename.lower()
        if not filename_lower.endswith((".csv", ".tsv", ".txt")):
            raise HTTPException(status_code=400, detail="Only CSV and TSV files supported")

        content = await file.read()
        if len(content) > settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024:
            raise HTTPException(status_code=413, detail="File too large")

        df = data_processor.parse_csv(content)

        if len(df) > settings.MAX_ROWS_PROCESS:
            df = df.head(settings.MAX_ROWS_PROCESS)

        profile_dict = data_processor.profile_dataframe(df)

        dataset_id = str(uuid.uuid4())
        datasets[dataset_id] = df

        columns = [
            ColumnProfile(**col) for col in profile_dict["columns"]
        ]
        profile = DatasetProfile(
            row_count=profile_dict["row_count"],
            column_count=profile_dict["column_count"],
            columns=columns,
            numeric_columns=profile_dict["numeric_columns"],
            categorical_columns=profile_dict["categorical_columns"],
            datetime_columns=profile_dict["datetime_columns"],
        )

        response = DatasetResponse(
            id=dataset_id,
            name=file.filename,
            file_type=filename_lower.split(".")[-1],
            row_count=len(df),
            column_count=len(df.columns),
            profile=profile,
            created_at=pd.Timestamp.now()
        )

        logger.info(f"Dataset uploaded: {dataset_id} ({len(df)} rows, {len(df.columns)} cols)")
        return response.model_dump(mode="json")

    except pd.errors.ParserError:
        raise HTTPException(status_code=400, detail="Could not parse CSV file")
    except HTTPException as he:
        raise he
    except Exception as e:
        logger.error(f"Upload error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/dashboards/generate")
async def generate_dashboard(request: DashboardGenerateRequest):
    """Generate a dashboard for a dataset."""
    try:
        dataset_id = request.dataset_id
        if dataset_id not in datasets:
            raise HTTPException(status_code=404, detail="Dataset not found")

        df = datasets[dataset_id]
        profile_dict = data_processor.profile_dataframe(df)

        dashboard_config, chart_data = dashboard_generator.generate_dashboard(
            df, profile_dict, f"Dashboard for {dataset_id}"
        )

        dashboards[dataset_id] = {
            "config": dashboard_config,
            "data": chart_data
        }

        logger.info(f"Dashboard generated: {len(dashboard_config['charts'])} charts, {len(dashboard_config['kpis'])} KPIs")

        return DashboardGenerateResponse(
            config=dashboard_config,
            chart_data=chart_data
        ).model_dump(mode="json")

    except HTTPException as he:
        raise he
    except Exception as e:
        logger.error(f"Dashboard generation error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/chat/query")
async def query_data(request: ChatRequest):
    """Query dataset using natural language with Ollama."""
    try:
        dataset_id = request.dataset_id
        if dataset_id not in datasets:
            raise HTTPException(status_code=404, detail="Dataset not found")

        df = datasets[dataset_id]
        profile_dict = data_processor.profile_dataframe(df)

        schema = "\n".join([
            f"- {col['name']} ({col['type']})"
            for col in profile_dict["columns"]
        ])

        analysis = ollama_service.analyze_query(request.query, schema)

        response_text = f"Analyzing query: {request.query}\n\nDetected intent: {analysis.get('intent', 'general')}"

        if not chat_sessions.get(dataset_id):
            chat_sessions[dataset_id] = []

        message = ChatMessage(
            id=str(uuid.uuid4()),
            role="assistant",
            content=response_text,
            timestamp=pd.Timestamp.now()
        )

        chat_sessions[dataset_id].append(message)

        return ChatResponse(
            message=message.model_dump(mode="json"),
            session_id=dataset_id
        ).model_dump(mode="json")

    except HTTPException as he:
        raise he
    except Exception as e:
        logger.error(f"Chat error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/documents/upload")
async def upload_document(
    background_tasks: BackgroundTasks,
    file: UploadFile = File(...),
):
    """Upload and process a document."""
    try:
        filename_lower = file.filename.lower()
        if not filename_lower.endswith((".txt", ".md", ".pdf")):
            raise HTTPException(status_code=400, detail="Only .txt, .md, .pdf files supported")

        content = await file.read()
        file_type = filename_lower.split(".")[-1]

        text = document_processor.extract_text_from_file(content, file_type)
        if not text:
            raise HTTPException(status_code=400, detail="Could not extract text from file")

        doc_id = str(uuid.uuid4())
        created_at = pd.Timestamp.now()
        
        documents[doc_id] = {
            "id": doc_id,
            "name": file.filename,
            "type": file_type,
            "content": text,
            "summary": "Analyzing document...",
            "insights": [],
            "status": "processing",
            "created_at": created_at
        }

        # Perform analysis in background
        background_tasks.add_task(
            analyze_document_background, doc_id, text
        )

        return {
            "id": doc_id,
            "name": file.filename,
            "file_type": file_type,
            "summary": "Analyzing...",
            "key_insights": [],
            "status": "processing",
            "created_at": created_at.isoformat()
        }

    except HTTPException as he:
        raise he
    except Exception as e:
        logger.error(f"Document upload error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/documents/query")
async def query_document(request: DocumentQueryRequest):
    """Query a document with natural language."""
    try:
        doc_id = request.document_id
        if doc_id not in documents:
            raise HTTPException(status_code=404, detail="Document not found")

        doc = documents[doc_id]
        answer, relevant_sections, confidence = document_processor.process_document_query(
            doc["content"], request.query
        )

        return {
            "answer": answer,
            "relevant_sections": relevant_sections,
            "confidence": confidence
        }

    except HTTPException as he:
        raise he
    except Exception as e:
        logger.error(f"Document query error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/datasets/{dataset_id}")
async def get_dataset_info(dataset_id: str):
    """Get dataset information."""
    if dataset_id not in datasets:
        raise HTTPException(status_code=404, detail="Dataset not found")

    df = datasets[dataset_id]
    profile_dict = data_processor.profile_dataframe(df)

    columns = [
        ColumnProfile(**col) for col in profile_dict["columns"]
    ]
    profile = DatasetProfile(
        row_count=profile_dict["row_count"],
        column_count=profile_dict["column_count"],
        columns=columns,
        numeric_columns=profile_dict["numeric_columns"],
        categorical_columns=profile_dict["categorical_columns"],
        datetime_columns=profile_dict["datetime_columns"],
    )

    return {
        "id": dataset_id,
        "row_count": len(df),
        "column_count": len(df.columns),
        "profile": profile.model_dump(mode="json")
    }


@app.get("/api/dashboard/{dataset_id}")
async def get_dashboard(dataset_id: str):
    """Get generated dashboard."""
    if dataset_id not in dashboards:
        raise HTTPException(status_code=404, detail="Dashboard not found")

    return dashboards[dataset_id]["config"]


@app.get("/api/documents/{doc_id}")
async def get_document(doc_id: str):
    """Get document metadata."""
    if doc_id not in documents:
        raise HTTPException(status_code=404, detail="Document not found")

    doc = documents[doc_id]
    return {
        "id": doc_id,
        "name": doc["name"],
        "type": doc["type"],
        "summary": doc["summary"],
        "insights": doc["insights"],
        "status": doc.get("status", "complete"),
        "word_count": len(doc["content"].split())
    }

def analyze_document_background(doc_id: str, text: str):
    """Background task to analyze document."""
    try:
        summary, insights = document_processor.analyze_full(text)
        if doc_id in documents:
            documents[doc_id]["summary"] = summary
            documents[doc_id]["insights"] = insights
            documents[doc_id]["status"] = "complete"
            logger.info(f"Background analysis complete for {doc_id}")
    except Exception as e:
        logger.error(f"Background analysis failed for {doc_id}: {e}")
        if doc_id in documents:
            documents[doc_id]["status"] = "error"
            documents[doc_id]["summary"] = "Analysis failed."


@app.on_event("startup")
async def startup_event():
    """Check Ollama availability on startup."""
    if ollama_service.is_available():
        logger.info(f"Ollama is available, using model: {settings.OLLAMA_MODEL}")
    else:
        logger.warning(f"Ollama is not available at {settings.OLLAMA_HOST}")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        app,
        host=settings.BACKEND_HOST,
        port=settings.BACKEND_PORT,
        reload=settings.DEBUG
    )
