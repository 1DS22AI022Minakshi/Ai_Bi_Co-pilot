import requests
import json
import logging
from typing import Optional
from config import settings

logger = logging.getLogger(__name__)


class OllamaService:
    """Service for interacting with Ollama local LLM."""

    def __init__(self):
        self.base_url = settings.OLLAMA_HOST
        self.model = settings.OLLAMA_MODEL
        self.timeout = settings.OLLAMA_TIMEOUT

    def is_available(self) -> bool:
        """Check if Ollama is running and accessible."""
        try:
            response = requests.get(
                f"{self.base_url}/api/tags",
                timeout=5
            )
            return response.status_code == 200
        except Exception as e:
            logger.error(f"Ollama health check failed: {e}")
            return False

    def generate(
        self,
        prompt: str,
        system: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: int = 1024,
    ) -> str:
        """Generate text using Ollama."""
        try:
            url = f"{self.base_url}/api/generate"

            messages = []
            if system:
                messages.append({"role": "system", "content": system})
            messages.append({"role": "user", "content": prompt})

            payload = {
                "model": self.model,
                "prompt": prompt,
                "stream": False,
                "temperature": 0.0,
                "options": {
                    "num_predict": max_tokens,
                    "num_ctx": 2048,
                    "num_thread": 4
                }
            }

            response = requests.post(
                url,
                json=payload,
                timeout=self.timeout,
            )
            response.raise_for_status()

            result = response.json()
            return result.get("response", "").strip()

        except requests.exceptions.Timeout:
            logger.error("Ollama request timed out")
            return "Request timed out. Please try again."
        except requests.exceptions.ConnectionError:
            logger.error("Could not connect to Ollama")
            return "Could not connect to AI service. Is Ollama running?"
        except Exception as e:
            logger.error(f"Ollama generation error: {e}")
            return f"Error: {str(e)}"

    def extract_json(
        self,
        prompt: str,
        system: Optional[str] = None,
    ) -> dict:
        """Generate JSON response from Ollama."""
        system_prompt = system or "You are a helpful assistant. Return valid JSON only."
        response = self.generate(prompt, system=system_prompt)

        try:
            return json.loads(response)
        except json.JSONDecodeError:
            logger.warning(f"Failed to parse JSON response: {response}")
            return {"error": "Could not parse response"}

    def summarize(self, text: str, max_length: int = 200) -> str:
        """Summarize given text."""
        prompt = f"""Summarize the following text in {max_length} words or less:

{text}

Summary:"""

        system = "You are an expert summarizer. Be concise and capture key points."
        return self.generate(prompt, system=system, max_tokens=256)

    def extract_insights(self, text: str) -> list[str]:
        """Extract key insights from text."""
        prompt = f"""Extract 3-5 key insights from the following text. Return as a JSON array of strings.

{text}

Insights:"""

        system = "You are an expert analyst. Extract actionable insights. Return ONLY valid JSON."
        response = self.generate(prompt, system=system, max_tokens=512)

        try:
            import json
            result = json.loads(response)
            return result if isinstance(result, list) else [response]
        except:
            return [response]

    def analyze_document(self, text: str) -> dict:
        """Get summary and insights in a single call to save time."""
        prompt = f"""Summarize this text in 2 sentences and list 3 bullet points of insights. 
Return JSON: {{"summary": "...", "insights": ["...", "...", "..."]}}

Text: {text[:1000]}"""

        system = "You are a fast AI. Return JSON only."
        
        try:
            response = self.generate(prompt, system=system, max_tokens=300)
            if "{" in response and "}" in response:
                json_str = response[response.find("{"):response.rfind("}")+1]
                import json
                result = json.loads(json_str)
                return {
                    "summary": result.get("summary", "No summary generated"),
                    "insights": result.get("insights", [])
                }
            return {"summary": response, "insights": []}
        except Exception as e:
            logger.error(f"Combined analysis failed: {e}")
            return {"summary": "Error during analysis", "insights": []}

    def analyze_query(self, query: str, schema: str) -> dict:
        """Analyze a natural language query and suggest chart/analysis."""
        prompt = f"""Given this data schema:
{schema}

User query: {query}

Respond with JSON containing:
- intent: (top_n, trend, compare, distribution, average, total, count, or general)
- columns_needed: list of relevant columns
- suggested_chart: (bar, line, pie, scatter, or none)
- explanation: brief explanation

Response:"""

        system = "You are a data analyst. Return ONLY valid JSON."
        response = self.generate(prompt, system=system, max_tokens=256)

        try:
            import json
            return json.loads(response)
        except:
            return {"intent": "general", "explanation": response}


ollama_service = OllamaService()
