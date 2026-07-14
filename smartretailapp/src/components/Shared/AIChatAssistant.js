import React, { useState, useEffect, useRef } from 'react';
import { MessageSquare, X, Send, Bot, Mic, Image as ImageIcon, Sparkles, Minimize2, RefreshCw, MessageCircle } from 'lucide-react';

async function callAnthropicAPI(systemPrompt, history) {
  try {
    const response = await fetch('/api/ai/nl-query', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ question: history[history.length - 1].content })
    });
    if (!response.ok) throw new Error('API Error');
    const data = await response.json();
    return data.reply || 'Sorry, I could not generate a response.';
  } catch (err) {
    console.error(err);
    return 'Error connecting to AI service.';
  }
}

export default function AIChatAssistant({ role }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: 'ai', text: `Hi there! I am your AI Retail Assistant. How can I help you today with your ${role} tasks?` }
  ]);
  const [input, setInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  if (role === 'CUSTOMER') return null; // Only for staff

  const handleSend = async () => {
    if (!input.trim() || aiLoading) return;
    const userText = input.trim();
    setMessages(prev => [...prev, { role: 'user', text: userText }]);
    setInput('');
    setAiLoading(true);
    
    try {
      const history = messages
        .filter(m => m.role !== 'ai' || messages.indexOf(m) > 0)
        .map(m => ({ role: m.role === 'ai' ? 'assistant' : 'user', content: m.text }));
      history.push({ role: 'user', content: userText });
      
      const systemPrompt = `You are a Smart Retail AI Assistant helping a ${role} portal user. Provide concise, actionable retail insights about inventory, sales, customer management, and operations. Keep responses under 150 words.`;
      const reply = await callAnthropicAPI(systemPrompt, history);
      setMessages(prev => [...prev, { role: 'ai', text: reply }]);
    } catch (err) {
      setMessages(prev => [...prev, { role: 'ai', text: `Sorry, I could not connect to AI service: ${err.message}` }]);
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
      {isOpen && (
        <div className="bg-white dark:bg-slate-800 transition-colors duration-200 w-80 sm:w-96 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 flex flex-col mb-4 overflow-hidden animate-fade-in-up">
          {/* Header */}
          <div className="bg-gradient-to-r from-pastel-purple to-pastel-blue p-4 flex justify-between items-center text-white shadow-sm">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5" />
              <h3 className="font-bold text-sm tracking-wide">Retail AI Assistant</h3>
            </div>
            <button onClick={() => setIsOpen(false)} className="text-white/80 hover:text-white transition-colors">
              <Minimize2 className="h-4 w-4" />
            </button>
          </div>
          
          {/* Messages */}
          <div className="flex-1 p-4 h-80 overflow-y-auto bg-slate-50 dark:bg-slate-900/50 dark:bg-slate-900/50 flex flex-col gap-3">
            {messages.map((m, idx) => (
              <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`p-3 rounded-2xl max-w-[85%] text-sm leading-snug shadow-sm ${
                  m.role === 'user' 
                    ? 'bg-pastel-blue text-white rounded-br-sm' 
                    : 'bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-100 dark:border-slate-600 rounded-bl-sm'
                }`}>
                  {m.text}
                </div>
              </div>
            ))}
          </div>
          
          {/* Input */}
          <div className="p-3 bg-white dark:bg-slate-800 transition-colors duration-200 border-t border-slate-100 dark:border-slate-700 flex items-center gap-2">
            <input 
              type="text" 
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSend()}
              placeholder="Ask me anything..."
              disabled={aiLoading}
              className="flex-1 bg-slate-50 dark:bg-slate-900 border-none outline-none rounded-xl px-4 py-2.5 text-sm text-slate-800 dark:text-slate-100 focus:ring-2 focus:ring-pastel-purple/30 transition-all disabled:opacity-50"
            />
            <button 
              onClick={handleSend}
              disabled={aiLoading}
              className="p-2.5 bg-pastel-purple hover:bg-pastel-purple-dark text-white rounded-xl transition-colors disabled:opacity-50"
            >
              {aiLoading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </button>
          </div>
        </div>
      )}
      
      {!isOpen && (
        <button 
          onClick={() => setIsOpen(true)}
          className="p-4 bg-gradient-to-r from-pastel-purple to-pastel-blue text-white rounded-full shadow-xl hover:shadow-2xl hover:scale-105 transition-all flex items-center justify-center animate-bounce-subtle"
        >
          <MessageCircle className="h-6 w-6" />
        </button>
      )}
    </div>
  );
}
