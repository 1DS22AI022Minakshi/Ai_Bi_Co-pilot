import { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, BarChart2, Table as TableIcon, Sparkles, MessageSquare } from 'lucide-react';
import ChartCard from '../components/dashboard/ChartCard';
import { MessageSkeleton } from '../components/ui/LoadingSkeleton';
import { ChatMessage, Dataset } from '../types';
import { processDataQuery } from '../utils/aiService';

interface ChatPageProps {
  dataset: Dataset | null;
  messages: ChatMessage[];
  onMessagesUpdate: (messages: ChatMessage[]) => void;
}

const SUGGESTIONS = [
  'Show top 5 categories by revenue',
  'What is the revenue trend over time?',
  'Compare performance by region',
  'What is the average order value?',
  'Show distribution of categories',
  'What are total sales?',
];

function MessageBubble({ msg }: { msg: ChatMessage }) {
  const isUser = msg.role === 'user';

  const formatContent = (text: string) => {
    return text.split('\n').map((line, i) => {
      const parts = line.split(/\*\*(.*?)\*\*/g);
      return (
        <span key={i}>
          {parts.map((part, j) =>
            j % 2 === 1 ? <strong key={j} className="text-white font-semibold">{part}</strong> : part
          )}
          {i < text.split('\n').length - 1 && <br />}
        </span>
      );
    });
  };

  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
        isUser ? 'bg-blue-600' : 'bg-gradient-to-br from-teal-600 to-blue-600'
      }`}>
        {isUser ? <User size={15} className="text-white" /> : <Bot size={15} className="text-white" />}
      </div>

      <div className={`flex-1 max-w-[85%] space-y-3 ${isUser ? 'items-end' : 'items-start'} flex flex-col`}>
        <div className={`rounded-2xl px-4 py-3 text-sm leading-relaxed ${
          isUser
            ? 'bg-blue-600 text-white rounded-tr-sm'
            : 'bg-gray-800/80 border border-gray-700/50 text-gray-200 rounded-tl-sm'
        }`}>
          {formatContent(msg.content)}
        </div>

        {msg.chartData && (
          <div className="w-full">
            <ChartCard chart={msg.chartData} data={msg.chartData.data} editable={false} />
          </div>
        )}

        {msg.tableData && msg.tableData.length > 0 && (
          <div className="w-full rounded-xl border border-gray-700/50 bg-gray-800/50 overflow-hidden">
            <div className="flex items-center gap-2 px-3 py-2 border-b border-gray-700/50">
              <TableIcon size={12} className="text-teal-400" />
              <span className="text-gray-400 text-xs">Result Table · {msg.tableData.length} rows</span>
            </div>
            <div className="overflow-x-auto max-h-48">
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-gray-800">
                  <tr>
                    {Object.keys(msg.tableData[0]).map((k) => (
                      <th key={k} className="text-left text-gray-500 px-3 py-2 font-medium capitalize">{k.replace(/_/g, ' ')}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {msg.tableData.map((row, i) => (
                    <tr key={i} className="border-t border-gray-800/50 hover:bg-gray-700/20 transition-colors">
                      {Object.values(row).map((val, j) => (
                        <td key={j} className="px-3 py-1.5 text-gray-200">
                          {typeof val === 'number' ? val.toLocaleString(undefined, { maximumFractionDigits: 2 }) : String(val)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="text-gray-600 text-xs">
          {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </div>
      </div>
    </div>
  );
}

export default function ChatPage({ dataset, messages, onMessagesUpdate }: ChatPageProps) {
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  const handleSend = async (query?: string) => {
    const q = query || input.trim();
    if (!q || !dataset) return;

    setInput('');

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: q,
      timestamp: new Date(),
    };
    onMessagesUpdate([...messages, userMsg]);
    setIsTyping(true);

    try {
      const response = await processDataQuery(q, dataset.data, dataset.profile);
      const aiMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: response.text,
        chartData: response.chartConfig,
        tableData: response.tableData,
        timestamp: new Date(),
      };
      onMessagesUpdate([...messages, userMsg, aiMsg]);
    } catch {
      const errMsg: ChatMessage = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: 'Sorry, I encountered an error analyzing your data. Please try again.',
        timestamp: new Date(),
      };
      onMessagesUpdate([...messages, userMsg, errMsg]);
    } finally {
      setIsTyping(false);
    }
  };

  if (!dataset) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center max-w-sm">
          <div className="w-16 h-16 rounded-2xl bg-gray-800 flex items-center justify-center mx-auto mb-4">
            <MessageSquare size={28} className="text-gray-600" />
          </div>
          <h3 className="text-white font-semibold text-lg mb-2">No Dataset Loaded</h3>
          <p className="text-gray-500 text-sm">Upload a dataset first to start chatting with your data using natural language.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {messages.length === 0 && (
        <div className="flex-1 flex flex-col items-center justify-center p-6">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-teal-600/30 to-blue-600/30 flex items-center justify-center mb-4 border border-teal-700/30">
            <Sparkles size={24} className="text-teal-400" />
          </div>
          <h3 className="text-white font-semibold text-lg mb-2">AI Data Analyst</h3>
          <p className="text-gray-400 text-sm text-center mb-6 max-w-xs">Ask questions about <span className="text-blue-400 font-medium">{dataset.name}</span> in plain English and get instant insights.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-lg">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => handleSend(s)}
                className="text-left px-4 py-3 rounded-xl bg-gray-800/80 border border-gray-700/50 hover:border-blue-600/50 hover:bg-gray-800 text-gray-300 text-sm transition-all group"
              >
                <BarChart2 size={12} className="inline mr-2 text-teal-400" />
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {messages.length > 0 && (
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {messages.map((msg) => <MessageBubble key={msg.id} msg={msg} />)}
          {isTyping && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-teal-600 to-blue-600 flex items-center justify-center flex-shrink-0">
                <Bot size={15} className="text-white" />
              </div>
              <div className="rounded-2xl rounded-tl-sm px-4 py-3 bg-gray-800/80 border border-gray-700/50">
                <MessageSkeleton />
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      )}

      <div className="p-4 border-t border-gray-800 bg-gray-900/50">
        {messages.length > 0 && (
          <div className="flex gap-2 flex-wrap mb-3">
            {SUGGESTIONS.slice(0, 3).map((s) => (
              <button key={s} onClick={() => handleSend(s)} className="px-3 py-1 rounded-full bg-gray-800 border border-gray-700 text-gray-400 text-xs hover:text-white hover:border-gray-600 transition-all">
                {s}
              </button>
            ))}
          </div>
        )}
        <div className="flex gap-3">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
            placeholder={`Ask about ${dataset.name}…`}
            className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white text-sm placeholder-gray-600 focus:outline-none focus:border-blue-500 transition-colors"
          />
          <button
            onClick={() => handleSend()}
            disabled={!input.trim() || isTyping}
            className="px-4 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:bg-gray-700 disabled:text-gray-600 text-white transition-all flex items-center gap-2"
          >
            <Send size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}
