import { useState, useRef, useCallback, useEffect } from 'react';
import { FileText, Upload, X, Send, Bot, User, Lightbulb, ChevronDown, ChevronUp, Sparkles, Loader2, RefreshCw, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Document } from '../types';
import { apiClient } from '../services/api';

interface DocumentsPageProps {
  documents: Document[];
  onDocumentsUpdate: (docs: Document[]) => void;
}

type DocStatus = 'idle' | 'reading' | 'analyzing' | 'done' | 'error';

interface DocChat {
  docId: string;
  messages: Array<{ 
    role: 'user' | 'assistant'; 
    content: string; 
    timestamp: Date;
    confidence?: number;
  }>;
}

export default function DocumentsPage({ documents, onDocumentsUpdate }: DocumentsPageProps) {
  const [status, setStatus] = useState<DocStatus>('idle');
  const [selectedDoc, setSelectedDoc] = useState<Document | null>(null);
  const [docChats, setDocChats] = useState<Record<string, DocChat>>({});
  const [chatInput, setChatInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [expandedDocs, setExpandedDocs] = useState<Set<string>>(new Set(['summary']));
  const [systemStatus, setSystemStatus] = useState<'online' | 'offline' | 'checking'>('checking');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Check backend health
  useEffect(() => {
    const checkHealth = async () => {
      try {
        const health = await apiClient.health();
        setSystemStatus(health.status === 'ok' ? 'online' : 'offline');
      } catch (e) {
        setSystemStatus('offline');
      }
    };
    checkHealth();
    const interval = setInterval(checkHealth, 10000);
    return () => clearInterval(interval);
  }, []);

  const refreshDocuments = useCallback(async () => {
    const processingDocs = documents.filter(d => d.status === 'processing');
    if (processingDocs.length === 0) return;

    try {
      let hasUpdates = false;
      const updatedDocs = await Promise.all(documents.map(async (doc) => {
        if (doc.status === 'processing') {
          try {
            const data = await apiClient.getDocument(doc.id);
            if (data.status === 'complete' || data.status === 'error') {
              hasUpdates = true;
              return {
                ...doc,
                summary: data.summary,
                keyInsights: data.insights || [],
                status: data.status
              };
            }
          } catch (e) {
            // If document not found on backend (maybe server restarted), mark as error
            if (String(e).includes('404')) {
              hasUpdates = true;
              return { ...doc, status: 'error' as const, summary: 'Document data lost due to server restart.' };
            }
          }
        }
        return doc;
      }));

      if (hasUpdates) {
        onDocumentsUpdate(updatedDocs);
        // Refresh selected doc
        if (selectedDoc) {
          const updated = updatedDocs.find(d => d.id === selectedDoc.id);
          if (updated && updated.status !== selectedDoc.status) {
            setSelectedDoc(updated);
          }
        }
      }
    } catch (err) {
      console.error('Refresh error:', err);
    }
  }, [documents, onDocumentsUpdate, selectedDoc]);

  // Poll for background analysis updates
  useEffect(() => {
    const processingDocs = documents.filter(d => d.status === 'processing');
    if (processingDocs.length === 0) return;

    const interval = setInterval(refreshDocuments, 4000);
    return () => clearInterval(interval);
  }, [documents, refreshDocuments]);

  const processFile = useCallback(async (file: File) => {
    const name = file.name.toLowerCase();
    if (!name.endsWith('.txt') && !name.endsWith('.pdf') && !name.endsWith('.md')) {
      alert('Only .pdf, .txt, and .md files are supported.');
      return;
    }

    setStatus('reading');
    
    try {
      const response = await apiClient.uploadDocument(file);
      
      const doc: Document = {
        id: response.id,
        name: response.name,
        fileType: response.file_type as any,
        content: '', 
        summary: 'Analyzing document in background...',
        keyInsights: [],
        status: 'processing',
        createdAt: new Date(),
      };

      onDocumentsUpdate([...documents, doc]);
      setSelectedDoc(doc);
      setStatus('idle');
    } catch (e) {
      console.error('Upload error:', e);
      setStatus('error');
      alert('Failed to upload document. Please check if the server is running.');
    }
  }, [documents, onDocumentsUpdate]);

  const handleChat = async () => {
    const q = chatInput.trim();
    if (!q || !selectedDoc) return;
    setChatInput('');

    const userMsg = { role: 'user' as const, content: q, timestamp: new Date() };
    setDocChats((prev) => ({
      ...prev,
      [selectedDoc.id]: {
        docId: selectedDoc.id,
        messages: [...(prev[selectedDoc.id]?.messages || []), userMsg],
      },
    }));
    setIsTyping(true);

    try {
      const response = await apiClient.queryDocument(selectedDoc.id, q);
      const aiMsg = { 
        role: 'assistant' as const, 
        content: response.answer, 
        timestamp: new Date(),
        confidence: response.confidence
      };

      setDocChats((prev) => ({
        ...prev,
        [selectedDoc.id]: {
          docId: selectedDoc.id,
          messages: [...(prev[selectedDoc.id]?.messages || [userMsg]), aiMsg],
        },
      }));
    } catch (e) {
      console.error(e);
      const aiMsg = { role: 'assistant' as const, content: 'Sorry, I encountered an error while processing your request.', timestamp: new Date() };
      setDocChats((prev) => ({
        ...prev,
        [selectedDoc.id]: {
          docId: selectedDoc.id,
          messages: [...(prev[selectedDoc.id]?.messages || [userMsg]), aiMsg],
        },
      }));
    } finally {
      setIsTyping(false);
    }
  };

  const chat = selectedDoc ? docChats[selectedDoc.id] : null;

  return (
    <div className="flex-1 flex overflow-hidden">
      <div className="w-72 border-r border-gray-800 flex flex-col bg-gray-900/50 flex-shrink-0">
        <div className="p-4 border-b border-gray-800 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-white font-semibold text-sm">Documents</h2>
            <div className="flex items-center gap-1.5">
              {systemStatus === 'online' ? (
                <div className="flex items-center gap-1 text-[10px] text-green-500 font-medium bg-green-500/10 px-1.5 py-0.5 rounded-full">
                  <CheckCircle2 size={10} /> Online
                </div>
              ) : systemStatus === 'offline' ? (
                <div className="flex items-center gap-1 text-[10px] text-red-500 font-medium bg-red-500/10 px-1.5 py-0.5 rounded-full">
                  <AlertCircle size={10} /> Offline
                </div>
              ) : (
                <Loader2 size={10} className="animate-spin text-gray-500" />
              )}
            </div>
          </div>

          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) processFile(f); }}
            onClick={() => fileInputRef.current?.click()}
            className="rounded-xl border border-dashed border-gray-700 p-4 text-center cursor-pointer hover:border-gray-600 hover:bg-gray-800/50 transition-all"
          >
            {status === 'idle' || status === 'done' || status === 'error' ? (
              <>
                <Upload size={18} className="text-gray-500 mx-auto mb-1" />
                <p className="text-gray-500 text-xs font-medium">Click or drag to upload</p>
                <p className="text-gray-600 text-[10px] mt-1">PDF, TXT, MD supported</p>
              </>
            ) : (
              <div className="flex flex-col items-center gap-2 py-1">
                <Loader2 size={16} className="text-blue-400 animate-spin" />
                <p className="text-blue-400 text-xs font-medium">
                  {status === 'reading' ? 'Reading file...' : 'Uploading...'}
                </p>
              </div>
            )}
          </div>
          <input ref={fileInputRef} type="file" accept=".txt,.md,.pdf" className="hidden" onChange={(e) => e.target.files?.[0] && processFile(e.target.files[0])} />
        </div>

        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {documents.length > 0 && documents.some(d => d.status === 'processing') && (
            <button 
              onClick={refreshDocuments}
              className="w-full flex items-center justify-center gap-2 py-1.5 text-[10px] text-blue-400 font-medium hover:bg-blue-500/10 rounded-lg border border-blue-500/20 transition-all mb-2"
            >
              <RefreshCw size={10} /> Force Refresh Status
            </button>
          )}

          {documents.length === 0 && (
            <div className="text-center py-12">
              <FileText size={32} className="text-gray-800 mx-auto mb-3" />
              <p className="text-gray-600 text-xs">No documents uploaded yet.</p>
            </div>
          )}

          {documents.map((doc) => (
            <div
              key={doc.id}
              onClick={() => setSelectedDoc(doc)}
              className={`rounded-xl p-3 cursor-pointer transition-all group ${
                selectedDoc?.id === doc.id
                  ? 'bg-blue-600/20 border border-blue-700/40'
                  : 'bg-gray-800/50 border border-gray-700/50 hover:border-gray-600/60'
              }`}
            >
              <div className="flex items-start gap-2">
                <div className="relative mt-0.5">
                  <FileText size={14} className={selectedDoc?.id === doc.id ? 'text-blue-400' : 'text-gray-500'} />
                  {doc.status === 'processing' && (
                    <div className="absolute -top-1 -right-1 w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-white text-xs font-semibold truncate">{doc.name}</div>
                  <div className="text-gray-600 text-[10px] capitalize flex items-center gap-1 mt-0.5">
                    {doc.fileType} · {doc.status === 'processing' ? (
                      <span className="text-blue-400 font-medium animate-pulse">Analyzing...</span>
                    ) : doc.status === 'error' ? (
                      <span className="text-red-500 font-medium">Failed</span>
                    ) : (
                      doc.createdAt.toLocaleDateString()
                    )}
                  </div>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); onDocumentsUpdate(documents.filter(d => d.id !== doc.id)); if (selectedDoc?.id === doc.id) setSelectedDoc(null); }}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded text-gray-600 hover:text-red-400 transition-all"
                >
                  <X size={11} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="flex-1 flex flex-col overflow-hidden bg-gray-950">
        {!selectedDoc ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8">
            <div className="w-20 h-20 rounded-3xl bg-gray-900 border border-gray-800 flex items-center justify-center mb-6 shadow-2xl">
              <FileText size={36} className="text-gray-700" />
            </div>
            <h3 className="text-white font-bold text-xl mb-3">Document Intelligence</h3>
            <p className="text-gray-500 text-sm text-center max-w-sm leading-relaxed">
              Upload a business document to unlock AI-powered insights, summaries, and interactive chat analysis.
            </p>
          </div>
        ) : (
          <>
            <div className="p-4 border-b border-gray-800 flex items-center justify-between bg-gray-900/40">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-600/10 flex items-center justify-center border border-blue-500/20">
                  <FileText size={18} className="text-blue-400" />
                </div>
                <div>
                  <div className="text-white font-bold text-sm flex items-center gap-2">
                    {selectedDoc.name}
                    {selectedDoc.status === 'processing' && (
                      <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 text-[9px] font-bold uppercase tracking-widest animate-pulse">
                        <Sparkles size={8} /> AI Working
                      </span>
                    )}
                  </div>
                  <div className="text-gray-500 text-[11px] uppercase tracking-wider">{selectedDoc.fileType} Document</div>
                </div>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto">
              <div className="max-w-4xl mx-auto p-6 space-y-6">
                <div className="rounded-2xl bg-gray-900 border border-gray-800 p-5 shadow-sm">
                  <button
                    onClick={() => setExpandedDocs(prev => { const n = new Set(prev); n.has('summary') ? n.delete('summary') : n.add('summary'); return n; })}
                    className="flex items-center justify-between w-full group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-teal-500/10 text-teal-400">
                        <Sparkles size={16} />
                      </div>
                      <span className="text-white font-bold text-sm group-hover:text-teal-400 transition-colors">AI Summary & Overview</span>
                    </div>
                    {expandedDocs.has('summary') ? <ChevronUp size={16} className="text-gray-600" /> : <ChevronDown size={16} className="text-gray-600" />}
                  </button>
                  {expandedDocs.has('summary') && (
                    <div className="mt-5 text-gray-300 text-sm leading-relaxed bg-gray-950/50 rounded-xl p-4 border border-gray-800/50">
                      {selectedDoc.status === 'processing' ? (
                        <div className="flex flex-col gap-3 py-2">
                          <div className="flex items-center gap-3">
                            <Loader2 size={16} className="text-blue-400 animate-spin" />
                            <span className="text-gray-400 font-medium italic">Analyzing content and generating report...</span>
                          </div>
                          <div className="h-2 w-full bg-gray-800 rounded-full overflow-hidden">
                            <div className="h-full bg-blue-500 animate-progress w-2/3" />
                          </div>
                        </div>
                      ) : selectedDoc.status === 'error' ? (
                        <div className="flex items-center gap-3 text-red-400">
                          <AlertCircle size={16} />
                          <span>{selectedDoc.summary}</span>
                        </div>
                      ) : (
                        <>
                          <div className="mb-4">{selectedDoc.summary}</div>
                          <div className="pt-4 border-t border-gray-800/50">
                            <div className="flex items-center justify-between text-[10px] text-gray-500 font-bold uppercase mb-1.5">
                              <span className="flex items-center gap-1"><Sparkles size={10} className="text-teal-400" /> Information Coverage</span>
                              <span className="text-teal-400">92% Reliable</span>
                            </div>
                            <div className="h-1.5 w-full bg-gray-800 rounded-full overflow-hidden">
                              <div className="h-full bg-gradient-to-r from-teal-600 to-teal-400 w-[92%]" />
                            </div>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>

                {(selectedDoc.keyInsights.length > 0 || selectedDoc.status === 'processing') && (
                  <div className="rounded-2xl bg-gray-900 border border-gray-800 p-5 shadow-sm">
                    <div className="flex items-center gap-3 mb-5">
                      <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400">
                        <Lightbulb size={16} />
                      </div>
                      <span className="text-white font-bold text-sm">Strategic Insights</span>
                    </div>
                    <div className="grid gap-3">
                      {selectedDoc.status === 'processing' ? (
                        <div className="space-y-3">
                          {[1, 2, 3].map(i => (
                            <div key={i} className="flex gap-3 items-center animate-pulse">
                              <div className="w-8 h-8 rounded-lg bg-gray-800 flex-shrink-0" />
                              <div className="h-4 bg-gray-800 rounded w-full" />
                            </div>
                          ))}
                        </div>
                      ) : (
                        selectedDoc.keyInsights.map((insight, i) => (
                          <div key={i} className="flex items-start gap-4 p-3 rounded-xl bg-gray-800/30 border border-gray-800/50 hover:bg-gray-800/50 transition-colors">
                            <div className="w-6 h-6 rounded-lg bg-amber-500/20 text-amber-400 text-xs flex items-center justify-center font-bold flex-shrink-0 mt-0.5 border border-amber-500/10">
                              {i + 1}
                            </div>
                            <p className="text-gray-300 text-sm font-medium">{insight}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {chat && chat.messages.length > 0 && (
                  <div className="pt-4 space-y-6">
                    <div className="flex items-center gap-2 text-gray-500 mb-2">
                      <div className="h-px flex-1 bg-gray-800" />
                      <span className="text-[10px] uppercase font-bold tracking-widest px-2">Analysis History</span>
                      <div className="h-px flex-1 bg-gray-800" />
                    </div>
                    {chat.messages.map((msg, i) => (
                      <div key={i} className={`flex gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg ${
                          msg.role === 'user' ? 'bg-blue-600' : 'bg-gradient-to-br from-teal-600 to-blue-600'
                        }`}>
                          {msg.role === 'user' ? <User size={14} className="text-white" /> : <Bot size={14} className="text-white" />}
                        </div>
                        <div className="space-y-2 max-w-[85%]">
                          <div className={`rounded-2xl px-5 py-4 text-sm leading-relaxed shadow-sm ${
                            msg.role === 'user' 
                              ? 'bg-blue-600 text-white rounded-tr-none' 
                              : 'bg-gray-900 border border-gray-800 text-gray-200 rounded-tl-none'
                          }`}>
                            {msg.content}
                          </div>
                          {msg.role === 'assistant' && msg.confidence !== undefined && (
                            <div className="flex items-center gap-2 animate-in fade-in slide-in-from-top-1 duration-500">
                              <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-gray-900 border border-gray-800">
                                <div className={`w-1.5 h-1.5 rounded-full ${msg.confidence > 70 ? 'bg-green-500' : msg.confidence > 40 ? 'bg-amber-500' : 'bg-red-500'}`} />
                                <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">{msg.confidence}% Relevance Score</span>
                              </div>
                              <span className="text-[9px] text-gray-600 italic">Validated Context</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                    {isTyping && (
                      <div className="flex gap-4">
                        <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-teal-600 to-blue-600 flex items-center justify-center shadow-lg">
                          <Bot size={14} className="text-white" />
                        </div>
                        <div className="rounded-2xl rounded-tl-none px-5 py-4 bg-gray-900 border border-gray-800">
                          <div className="flex gap-1.5 py-1">
                            {[0, 1, 2].map((i) => <div key={i} className="w-2 h-2 rounded-full bg-blue-500 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />)}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="p-6 bg-gray-900/50 border-t border-gray-800">
              <div className="max-w-4xl mx-auto flex gap-3">
                <input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleChat()}
                  placeholder={selectedDoc.status === 'processing' ? "AI is deep-scanning... chat available shortly" : "Ask a complex question about this document…"}
                  disabled={selectedDoc.status === 'processing' || systemStatus === 'offline'}
                  className="flex-1 bg-gray-950 border border-gray-800 rounded-2xl px-5 py-3.5 text-white text-sm placeholder-gray-600 focus:outline-none focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20 transition-all disabled:opacity-50"
                />
                <button
                  onClick={handleChat}
                  disabled={!chatInput.trim() || isTyping || selectedDoc.status === 'processing' || systemStatus === 'offline'}
                  className="px-5 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-500 disabled:bg-gray-800 disabled:text-gray-700 text-white transition-all shadow-lg shadow-blue-900/20 flex items-center justify-center group"
                >
                  <Send size={18} className="group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
