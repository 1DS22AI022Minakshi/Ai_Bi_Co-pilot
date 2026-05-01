import logging
import io
from typing import List, Dict, Any, Tuple
from ollama_service import ollama_service

logger = logging.getLogger(__name__)


class DocumentProcessor:
    """Service for processing and analyzing documents."""

    @staticmethod
    def extract_text_from_file(content: bytes, file_type: str) -> str:
        """Extract text from file based on type."""
        # Auto-detect PDF by magic bytes just in case extension is wrong
        if content.startswith(b"%PDF-"):
            file_type = "pdf"
        else:
            file_type = file_type.lower()

        if file_type in ["txt", "text", "md", "markdown"]:
            return content.decode("utf-8", errors="ignore")

        elif file_type == "pdf":
            try:
                # Use pypdf which is in requirements.txt instead of PyPDF2
                from pypdf import PdfReader
                pdf_reader = PdfReader(io.BytesIO(content))
                text = ""
                for page in pdf_reader.pages:
                    extracted = page.extract_text()
                    if extracted:
                        text += extracted + "\n"
                return text
            except Exception as e:
                logger.error(f"PDF extraction failed: {e}")
                return ""

        return content.decode("utf-8", errors="ignore")

    @staticmethod
    def chunk_text(text: str, chunk_size: int = 1000, overlap: int = 200) -> List[str]:
        """Split text into overlapping chunks."""
        chunks = []
        sentences = text.split(".")
        current_chunk = ""

        for sentence in sentences:
            sentence = sentence.strip() + "."
            if len(current_chunk) + len(sentence) < chunk_size:
                current_chunk += " " + sentence
            else:
                if current_chunk:
                    chunks.append(current_chunk.strip())
                current_chunk = sentence

        if current_chunk:
            chunks.append(current_chunk.strip())

        return chunks

    @staticmethod
    def analyze_full(text: str) -> Tuple[str, List[str]]:
        """Generate AI summary and insights in one go with manual fallback."""
        if not text or len(text) < 50:
            return "Document too short for analysis.", ["No insights available."]
            
        # Create a manual fallback summary just in case AI is slow or fails
        words = text.split()
        fallback_summary = " ".join(words[:40]) + "..."
        
        try:
            # Use the combined analyze_document method for speed
            analysis = ollama_service.analyze_document(text)
            summary = analysis.get("summary", "")
            insights = analysis.get("insights", [])
            
            # If AI returned an error string or empty results, use fallback
            if not summary or "Error" in summary or "timeout" in summary.lower():
                return fallback_summary, ["AI analysis is currently slow. Showing first part of document as preview."]
                
            return summary, insights
        except Exception as e:
            logger.error(f"Analysis failed, using fallback: {e}")
            return fallback_summary, ["AI analysis failed. Showing document preview."]

    @staticmethod
    def search_document(text: str, query: str) -> List[str]:
        """Search document for relevant sections with improved relevance."""
        chunks = DocumentProcessor.chunk_text(text, chunk_size=600)

        query_lower = query.lower()
        # Simple stop words to ignore for matching
        stop_words = {'the', 'a', 'an', 'and', 'or', 'but', 'is', 'are', 'was', 'were', 'to', 'of', 'in', 'on', 'with'}
        query_words = set(w for w in query_lower.split() if w not in stop_words and len(w) > 2)

        if not query_words:
            query_words = set(query_lower.split())

        relevant_chunks = []
        for chunk in chunks:
            chunk_lower = chunk.lower()
            overlap = sum(1 for word in query_words if word in chunk_lower)
            if overlap > 0:
                relevant_chunks.append((chunk, overlap))

        # Sort by overlap and return top 4 chunks for fastest processing
        relevant_chunks.sort(key=lambda x: x[1], reverse=True)
        return [chunk for chunk, _ in relevant_chunks[:4]]

    @staticmethod
    def process_document_query(text: str, query: str) -> Tuple[str, List[str], float]:
        """Process a query and return the answer, sections, and a confidence score."""
        relevant_sections = DocumentProcessor.search_document(text, query)

        if not relevant_sections:
            return ("I couldn't find specific sections in the document that directly address your question.", [], 0.0)

        # Calculate a simple confidence score based on keyword matches
        query_words = set(query.lower().split())
        stop_words = {'the', 'a', 'an', 'and', 'or', 'but', 'is', 'are', 'was', 'were', 'to', 'of', 'in', 'on', 'with'}
        query_words = set(w for w in query_words if w not in stop_words and len(w) > 2)
        
        if not query_words:
            query_words = set(query.lower().split())

        total_matches = 0
        for section in relevant_sections:
            section_lower = section.lower()
            total_matches += sum(1 for word in query_words if word in section_lower)

        # Normalize score: more matches = higher confidence (capped at 100)
        confidence = min(100.0, (total_matches / len(query_words)) * 25.0) if query_words else 50.0

        context = "\n---\n".join(relevant_sections)
        prompt = f"""You are a Document Intelligence Assistant. Your goal is to provide accurate answers based ONLY on the context.

CONTEXT:
{context}

QUESTION: {query}

ANSWER:"""

        try:
            answer = ollama_service.generate(prompt, max_tokens=1024, temperature=0.3)
            return answer, relevant_sections, round(confidence, 1)

        except Exception as e:
            logger.error(f"Document query processing failed: {e}")
            return ("I encountered an error while analyzing the document.", relevant_sections, 0.0)


document_processor = DocumentProcessor()
