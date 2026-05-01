# AI Business Intelligence Copilot (BI Copilot)

A premium, production-ready AI-powered Business Intelligence platform. This system integrates multi-source data analysis (CSV, Excel), automatic dashboard generation, and a high-performance "Document Intelligence" RAG pipeline for PDF and text analysis.

![Version](https://img.shields.io/badge/version-1.0.0-blue.svg)
![React](https://img.shields.io/badge/Frontend-React%2018-blue)
![FastAPI](https://img.shields.io/badge/Backend-FastAPI-green)
![AI](https://img.shields.io/badge/AI-Ollama%20(Mistral)-orange)

---

## 🚀 Key Features

### 📊 1. Automated Data Intelligence
- **Smart Data Profiling**: Instantly validates data quality (null counts, uniqueness, distribution).
- **Auto-Dashboarding**: Automatically generates relevant charts (Bar, Line, Pie) and KPIs based on uploaded CSV/Excel files.
- **Natural Language Querying**: Ask questions about your data and get instant visual insights.

### 📄 2. Document Intelligence (RAG)
- **PDF & Text Analysis**: Upload business documents and get instant AI summaries and strategic insights.
- **Deep-Scan Chat**: Interactive chat interface to query documents with high precision.
- **Validation Metrics**: Real-time **Relevance Scores** and **Information Coverage** metrics to prove the accuracy of AI responses.

### ⚡ 3. Performance & Design
- **Async Processing**: Background tasks ensure the UI never freezes during complex AI analysis.
- **Premium UI**: Dark-themed, glassmorphic design with smooth micro-animations.
- **Ultimate Speed**: Optimized local LLM configuration for near-instant responses.

---

## 🛠️ Tech Stack

- **Frontend**: React 18, TypeScript, Tailwind CSS, Lucide Icons, Recharts, Framer Motion.
- **Backend**: Python 3.11, FastAPI, Pandas (Data processing), pypdf (PDF extraction).
- **AI Engine**: Ollama (Mistral model), LangChain-style RAG pipeline.

---

## ⚙️ Setup & Installation

### Prerequisites
- **Python 3.10+**
- **Node.js 18+**
- **Ollama**: [Download here](https://ollama.com/) and run `ollama pull mistral`.

### 1. Backend Setup
1. Navigate to the `backend` directory.
2. The project uses a virtual environment and a `run.bat` for convenience.
3. Simply run:
   ```bash
   .\run.bat
   ```
   *This will install dependencies and start the server on `http://localhost:8001`.*

### 2. Frontend Setup
1. Navigate to the root directory.
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
   *The app will be available at `http://localhost:5173`.*

---

## 📈 Validation Metrics: How to Check Accuracy
The project includes built-in metrics to show the perfection of the model:
1. **Relevance Score**: Shown under every AI chat response (e.g., "95% Relevance").
2. **Information Coverage**: A progress bar in the Document Overview section showing the data extraction density.
3. **System Health**: A live "Online" indicator in the sidebar showing the backend connection status.

---

## 📂 Project Structure
```text
├── backend/            # FastAPI Server & AI Logic
│   ├── main.py         # API Endpoints
│   ├── document_processor.py  # RAG Pipeline & Scoring
│   ├── data_processor.py      # Data Profiling & Aggregation
│   └── ollama_service.py      # LLM Orchestration
├── src/                # Frontend Application (Components & Pages)
├── services/           # API Client
├── types/              # TypeScript Definitions
└── README.md           # This file!
```

---

## 📝 License
This project is for professional BI use. All local AI data remains secure on your machine.
