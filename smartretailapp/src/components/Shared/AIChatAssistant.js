import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, Minimize2, RefreshCw, MessageCircle, Send } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

async function callAnthropicAPI(systemPrompt, history) {
  try {
    const response = await fetch('/api/ai/nl-query', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${JSON.parse(localStorage.getItem('user'))?.token}`
      },
      body: JSON.stringify({ question: history[history.length - 1].text })
    });
    if (!response.ok) throw new Error('API Error');
    const data = await response.json();
    return data.reply || 'Sorry, I could not generate a response.';
  } catch (err) {
    console.error(err);
    throw new Error('connection_failed');
  }
}

export default function AIChatAssistant({ role }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { 
      role: 'ai', 
      text: `👋 Welcome to RetailGPT!\n\nI'm your AI Retail Manager Assistant.\n\nI can help you analyze sales, inventory, suppliers, employees, customers, and business performance.\n\nAsk me anything about your retail store.`
    }
  ]);
  const [input, setInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (isOpen) scrollToBottom();
  }, [messages, isOpen, aiLoading]);

  if (role === 'CUSTOMER') return null;

  const suggestedQuestions = [
    "Show today's sales summary",
    "Which products should I reorder?",
    "Which products are low in stock?",
    "Show products nearing expiry.",
    "Compare this month's sales with last month.",
    "Who are my top customers?",
    "Which cashier performed best today?",
    "Give me business improvement suggestions.",
    "Predict next week's sales.",
    "Show dead stock products."
  ];

  const handleSend = async (textOverride = null) => {
    const userText = textOverride || input.trim();
    if (!userText || aiLoading) return;
    
    setMessages(prev => [...prev, { role: 'user', text: userText }]);
    setInput('');
    setAiLoading(true);
    
    try {
      const history = messages
        .filter(m => m.role !== 'ai' || messages.indexOf(m) > 0)
        .map(m => ({ role: m.role === 'ai' ? 'assistant' : 'user', text: m.text }));
      history.push({ role: 'user', text: userText });
      
      const systemPrompt = `You are RetailGPT, an AI Retail Manager Assistant. Help the ${role} user.`;
      const reply = await callAnthropicAPI(systemPrompt, history);
      setMessages(prev => [...prev, { role: 'ai', text: reply }]);
    } catch (err) {
      if (err.message === 'connection_failed') {
        setMessages(prev => [...prev, { 
          role: 'ai', 
          text: `⚠ Unable to connect to AI service.\n\nPossible reasons:\n\n• AI server is unavailable.\n• API key is missing.\n• Network error.\n\nPlease try again later.` 
        }]);
      } else {
        setMessages(prev => [...prev, { role: 'ai', text: `Sorry, an unexpected error occurred.` }]);
      }
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
      {isOpen && (
        <div className="bg-white/80 dark:bg-slate-800/90 backdrop-blur-md transition-colors duration-200 w-80 sm:w-96 rounded-2xl shadow-2xl border border-white/20 dark:border-slate-700/50 flex flex-col mb-4 overflow-hidden animate-fade-in-up">
          {/* Header */}
          <div className="bg-gradient-to-r from-pastel-purple to-pastel-blue p-4 flex justify-between items-center text-white shadow-sm backdrop-blur-sm">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5" />
              <h3 className="font-bold text-sm tracking-wide">RetailGPT</h3>
            </div>
            <button onClick={() => setIsOpen(false)} className="text-white/80 hover:text-white transition-colors">
              <Minimize2 className="h-4 w-4" />
            </button>
          </div>
          
          {/* Messages */}
          <div className="flex-1 p-4 h-96 overflow-y-auto flex flex-col gap-3">
            {messages.map((m, idx) => (
              <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`p-3 rounded-2xl max-w-[85%] text-sm leading-snug shadow-sm ${
                  m.role === 'user' 
                    ? 'bg-gradient-to-r from-pastel-blue to-pastel-purple text-white rounded-br-sm' 
                    : 'bg-white/90 dark:bg-slate-700/90 text-slate-800 dark:text-slate-200 border border-slate-200/50 dark:border-slate-600/50 rounded-bl-sm prose prose-sm prose-slate dark:prose-invert'
                }`}>
                  {m.role === 'user' ? m.text : <ReactMarkdown>{m.text}</ReactMarkdown>}
                </div>
              </div>
            ))}
            
            {aiLoading && (
              <div className="flex justify-start">
                <div className="p-4 rounded-2xl bg-white/90 dark:bg-slate-700/90 border border-slate-200/50 dark:border-slate-600/50 rounded-bl-sm flex gap-1 items-center">
                  <div className="w-2 h-2 rounded-full bg-pastel-purple animate-bounce" style={{ animationDelay: '0ms' }}></div>
                  <div className="w-2 h-2 rounded-full bg-pastel-purple animate-bounce" style={{ animationDelay: '150ms' }}></div>
                  <div className="w-2 h-2 rounded-full bg-pastel-purple animate-bounce" style={{ animationDelay: '300ms' }}></div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Suggested Questions */}
          {messages.length === 1 && !aiLoading && (
            <div className="px-3 pb-2 flex overflow-x-auto gap-2 no-scrollbar hide-scroll" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
              {suggestedQuestions.map((sq, i) => (
                <button 
                  key={i} 
                  onClick={() => handleSend(sq)}
                  className="whitespace-nowrap px-3 py-1.5 bg-slate-100/80 dark:bg-slate-700/80 hover:bg-pastel-blue/20 text-xs text-slate-600 dark:text-slate-300 rounded-full border border-slate-200 dark:border-slate-600 transition-colors"
                >
                  {sq}
                </button>
              ))}
            </div>
          )}
          
          {/* Input */}
          <div className="p-3 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm transition-colors duration-200 border-t border-slate-200/50 dark:border-slate-700/50 flex items-center gap-2">
            <input 
              type="text" 
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSend()}
              placeholder="Ask me anything..."
              disabled={aiLoading}
              className="flex-1 bg-slate-100/50 dark:bg-slate-900/50 border-none outline-none rounded-xl px-4 py-2.5 text-sm text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-pastel-purple/50 transition-all disabled:opacity-50"
            />
            <button 
              onClick={() => handleSend()}
              disabled={aiLoading}
              className="p-2.5 bg-gradient-to-r from-pastel-purple to-pastel-blue hover:opacity-90 text-white rounded-xl transition-opacity disabled:opacity-50"
            >
              {aiLoading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </button>
          </div>
        </div>
      )}
      
      {!isOpen && (
        <button 
          id="chat-bubble-button"
          onClick={() => setIsOpen(true)}
          className="p-4 bg-gradient-to-r from-pastel-purple to-pastel-blue text-white rounded-full shadow-xl hover:shadow-2xl hover:scale-105 transition-all flex items-center justify-center animate-bounce-subtle"
        >
          <MessageCircle className="h-6 w-6" />
        </button>
      )}
    </div>
  );
}
