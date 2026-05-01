# BI Copilot Backend

Production-ready FastAPI backend for AI-powered Business Intelligence platform with Ollama integration.

## Features

- **AI-Powered Data Analysis** using local Ollama LLM (no external API keys)
- **Automatic Dashboard Generation** with KPIs, charts, and filters
- **Natural Language Queries** against datasets
- **Document Intelligence** with PDF/text processing and Q&A
- **CORS-enabled** for frontend integration
- **Supabase integration** for optional data persistence

## Prerequisites

### Required
- Python 3.9+
- Ollama (download from https://ollama.ai)
- FastAPI, Pandas, Requests

### Optional
- Supabase account (for production data storage)
- Docker (for containerized deployment)

## Installation

### 1. Install Ollama

Download and install from https://ollama.ai

Start Ollama (it will run as a service):
```bash
ollama serve
```

Pull a model (first run will take a few minutes):
```bash
ollama pull mistral
```

Or use other models:
```bash
ollama pull llama2
ollama pull neural-chat
```

### 2. Setup Backend

```bash
cd backend
python -m venv venv

# On macOS/Linux
source venv/bin/activate

# On Windows
venv\Scripts\activate

pip install -r requirements.txt
```

### 3. Configure Environment

Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

Update `.env` with your settings:
```env
OLLAMA_HOST=http://localhost:11434
OLLAMA_MODEL=mistral

SUPABASE_URL=your-supabase-url
SUPABASE_KEY=your-supabase-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

DEBUG=true
```

### 4. Run Backend

```bash
python main.py
```

Or with Uvicorn directly:
```bash
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Backend will be available at: http://localhost:8000

API docs: http://localhost:8000/docs

## API Endpoints

### Health & Status
- `GET /health` - Check backend and Ollama status

### Datasets
- `POST /api/datasets/upload` - Upload CSV/TSV file
- `GET /api/datasets/{dataset_id}` - Get dataset info

### Dashboards
- `POST /api/dashboards/generate` - Generate dashboard for dataset
- `GET /api/dashboard/{dataset_id}` - Get generated dashboard

### Chat (Natural Language Queries)
- `POST /api/chat/query` - Query dataset with natural language

### Documents
- `POST /api/documents/upload` - Upload PDF/TXT document
- `POST /api/documents/query` - Ask questions about document
- `GET /api/documents/{doc_id}` - Get document metadata

## Usage Examples

### Upload Dataset
```bash
curl -X POST "http://localhost:8000/api/datasets/upload" \
  -F "file=@data.csv"
```

### Generate Dashboard
```bash
curl -X POST "http://localhost:8000/api/dashboards/generate" \
  -H "Content-Type: application/json" \
  -d '{"dataset_id": "your-dataset-id"}'
```

### Query Data with Natural Language
```bash
curl -X POST "http://localhost:8000/api/chat/query" \
  -H "Content-Type: application/json" \
  -d '{
    "dataset_id": "your-dataset-id",
    "query": "Show top 5 products by revenue"
  }'
```

### Upload Document
```bash
curl -X POST "http://localhost:8000/api/documents/upload" \
  -F "file=@document.pdf"
```

### Query Document
```bash
curl -X POST "http://localhost:8000/api/documents/query" \
  -H "Content-Type: application/json" \
  -d '{
    "document_id": "your-doc-id",
    "query": "What are the main findings?"
  }'
```

## Architecture

```
backend/
├── main.py                 # FastAPI app and routes
├── config.py              # Configuration settings
├── models.py              # Pydantic models
├── ollama_service.py      # Ollama LLM integration
├── data_processor.py      # Dataset analysis and processing
├── dashboard_generator.py # Dashboard creation
├── document_processor.py  # Document extraction and analysis
└── requirements.txt       # Dependencies
```

## LLM Models

Supported Ollama models:

- **mistral** (7B, recommended) - Fast, good quality
- **llama2** (7B) - Stable, general-purpose
- **neural-chat** (7B) - Good for conversational queries
- **dolphin-mixtral** (46B, requires 16GB+ RAM) - High quality

Switch models by updating `OLLAMA_MODEL` in `.env`

## Performance Tips

1. **Use smaller models** (7B) for faster inference on standard hardware
2. **Run on GPU** - Install CUDA/Metal for 10x+ speedup
3. **Increase workers** for production:
   ```bash
   uvicorn main:app --workers 4
   ```
4. **Set reasonable timeouts** in config if running on slower hardware

## Troubleshooting

### "Could not connect to Ollama"
- Check Ollama is running: `ollama serve`
- Verify `OLLAMA_HOST` is correct in `.env`
- Check firewall/proxy settings

### Slow responses
- Use a smaller model or run on GPU
- Check system resources (CPU, RAM)
- Increase `OLLAMA_TIMEOUT` for slower systems

### Import errors
- Ensure `requirements.txt` is installed: `pip install -r requirements.txt`
- Check Python version: `python --version` (should be 3.9+)

### CORS errors
- Update `CORS_ORIGINS` in `.env` to include your frontend URL
- Restart backend after changes

## Production Deployment

### Docker
```dockerfile
FROM python:3.9-slim

WORKDIR /app
COPY backend/ .
RUN pip install -r requirements.txt

CMD ["python", "main.py"]
```

### With Supabase
Set environment variables for database operations:
```env
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_KEY=eyJxxx...
SUPABASE_SERVICE_ROLE_KEY=eyJxxx...
```

### Monitoring
- API docs: `/docs` or `/redoc`
- Health check: `/health`
- Logs: Check console output

## License

MIT

## Support

For issues or questions, check the main project README.
