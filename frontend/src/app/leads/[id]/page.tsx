'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Send, Sparkles, Phone, Tag, Activity, Loader2, RefreshCw } from 'lucide-react';
import { fetchLead, fetchMessages, fetchAnalysis, sendMessage, suggestResponse, updateLead } from '@/lib/api';
import type { Lead, Message, Analysis, AISuggestion } from '@/lib/types';
import { STATUS_LABELS, STATUS_COLORS, formatPhone, timeAgo } from '@/lib/utils';

export default function LeadDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [lead, setLead] = useState<Lead | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [analyses, setAnalyses] = useState<Analysis[]>([]);
  const [newMsg, setNewMsg] = useState('');
  const [suggestion, setSuggestion] = useState<AISuggestion | null>(null);
  const [loadingSuggestion, setLoadingSuggestion] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'conversa' | 'analise'>('conversa');

  const loadData = useCallback(() => {
    Promise.all([
      fetchLead(id).catch(() => null),
      fetchMessages(id).catch(() => ({ messages: [] })),
      fetchAnalysis(id).catch(() => []),
    ]).then(([l, m, a]) => {
      if (l) setLead(l);
      setMessages(m.messages || []);
      setAnalyses(a || []);
    });
  }, [id]);

  useEffect(() => { loadData(); }, [loadData]);

  // Polling de mensagens a cada 10s
  useEffect(() => {
    const interval = setInterval(() => {
      fetchMessages(id)
        .then((m) => setMessages(m.messages || []))
        .catch(() => {});
    }, 10000);
    return () => clearInterval(interval);
  }, [id]);

  // Scroll para ultima mensagem
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!newMsg.trim() || sending) return;
    setSending(true);
    setError('');
    try {
      await sendMessage(id, newMsg);
      setNewMsg('');
      setSuggestion(null);
      const m = await fetchMessages(id);
      setMessages(m.messages || []);
    } catch (err: any) {
      setError(err.message);
    }
    setSending(false);
  };

  const handleSuggest = async () => {
    setLoadingSuggestion(true);
    setError('');
    try {
      const s = await suggestResponse(id);
      setSuggestion(s);
      if (s?.suggested_response) setNewMsg(s.suggested_response);
    } catch (err: any) {
      setError(err.message);
    }
    setLoadingSuggestion(false);
  };

  const handleStatusChange = async (newStatus: string) => {
    try {
      const updated = await updateLead(id, { status: newStatus } as any);
      setLead((prev) => prev ? { ...prev, status: updated.status } : prev);
    } catch (err: any) {
      setError(err.message);
    }
  };

  if (!lead) return <div className="animate-pulse h-96 bg-gray-100 rounded-xl" />;

  const latestAnalysis = analyses[0] || null;

  return (
    <div>
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => router.back()} className="p-2 hover:bg-gray-100 rounded-lg">
          <ArrowLeft size={20} />
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{lead.name || 'Sem nome'}</h1>
          <div className="flex items-center gap-3 mt-1 text-sm text-gray-500">
            <span className="flex items-center gap-1"><Phone size={14} />{formatPhone(lead.phone)}</span>
            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_COLORS[lead.status]}`}>
              {STATUS_LABELS[lead.status]}
            </span>
            <span>Score: {lead.score}/100</span>
          </div>
        </div>
        <select
          value={lead.status}
          onChange={(e) => handleStatusChange(e.target.value)}
          className="border rounded-lg px-3 py-2 text-sm"
        >
          {Object.entries(STATUS_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>
      )}

      <div className="grid grid-cols-3 gap-6">
        {/* Conversa / Analise */}
        <div className="col-span-2">
          <div className="flex gap-2 mb-4">
            <button
              onClick={() => setTab('conversa')}
              className={`px-4 py-2 rounded-lg text-sm font-medium ${
                tab === 'conversa' ? 'bg-primary text-white' : 'bg-gray-100 hover:bg-gray-200'
              }`}
            >
              Conversa
            </button>
            <button
              onClick={() => setTab('analise')}
              className={`px-4 py-2 rounded-lg text-sm font-medium ${
                tab === 'analise' ? 'bg-primary text-white' : 'bg-gray-100 hover:bg-gray-200'
              }`}
            >
              Analise IA
            </button>
            <button
              onClick={loadData}
              className="ml-auto p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"
              title="Atualizar"
            >
              <RefreshCw size={16} />
            </button>
          </div>

          {tab === 'conversa' ? (
            <div className="bg-white rounded-xl border border-gray-200 flex flex-col" style={{ height: '500px' }}>
              {/* Mensagens */}
              <div className="flex-1 overflow-auto p-4 space-y-3">
                {messages.length === 0 ? (
                  <p className="text-center text-gray-400 mt-8">Nenhuma mensagem ainda</p>
                ) : messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`max-w-[75%] ${msg.direction === 'inbound' ? 'mr-auto' : 'ml-auto'}`}
                  >
                    <div className={`px-4 py-2.5 rounded-2xl text-sm ${
                      msg.direction === 'inbound'
                        ? 'bg-gray-100 rounded-bl-md'
                        : 'bg-primary text-white rounded-br-md'
                    }`}>
                      {msg.content}
                    </div>
                    <p className={`text-xs mt-1 text-gray-400 ${msg.direction === 'outbound' ? 'text-right' : ''}`}>
                      {timeAgo(msg.created_at)}
                      {msg.sent_by === 'ai_agent' && ' (IA)'}
                    </p>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>

              {/* Input */}
              <div className="border-t p-4">
                {suggestion && (
                  <div className="mb-2 p-2 bg-purple-50 rounded-lg text-xs text-purple-700">
                    <strong>Estrategia IA:</strong> {suggestion.strategy || '-'} | Tom: {suggestion.tone || '-'}
                  </div>
                )}
                <div className="flex gap-2">
                  <button
                    onClick={handleSuggest}
                    disabled={loadingSuggestion}
                    className="p-2.5 bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 disabled:opacity-50"
                    title="Sugestao IA"
                  >
                    {loadingSuggestion ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
                  </button>
                  <input
                    type="text"
                    value={newMsg}
                    onChange={(e) => setNewMsg(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
                    placeholder="Digite uma mensagem..."
                    className="flex-1 border rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <button
                    onClick={handleSend}
                    disabled={!newMsg.trim() || sending}
                    className="p-2.5 bg-primary text-white rounded-lg hover:bg-primary-hover disabled:opacity-50"
                  >
                    {sending ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4" style={{ height: '500px', overflow: 'auto' }}>
              {analyses.length === 0 ? (
                <p className="text-center text-gray-400 mt-8">Nenhuma analise disponivel</p>
              ) : analyses.map((a) => (
                <div key={a.id} className="border rounded-lg p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{a.intent || 'Sem intencao'}</span>
                    <span className="text-xs text-gray-400">{timeAgo(a.created_at)}</span>
                  </div>
                  <p className="text-sm text-gray-600">{a.summary}</p>
                  <div className="flex gap-3 text-xs text-gray-500">
                    <span>Urgencia: {a.urgency}/5</span>
                    <span>Sentimento: {a.sentiment}</span>
                    <span>Produto: {a.product_interest || '-'}</span>
                  </div>
                  {a.objections?.length > 0 && (
                    <div className="flex gap-1 flex-wrap">
                      {a.objections.map((obj, i) => (
                        <span key={i} className="px-2 py-0.5 bg-red-50 text-red-600 rounded text-xs">{obj}</span>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar - Info do Lead */}
        <div className="space-y-4">
          {/* Score */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="text-sm font-medium text-gray-500 mb-3">Score de Qualificacao</h3>
            <div className="relative w-32 h-32 mx-auto">
              <svg className="w-32 h-32 -rotate-90" viewBox="0 0 120 120">
                <circle cx="60" cy="60" r="52" fill="none" stroke="#e5e7eb" strokeWidth="8" />
                <circle
                  cx="60" cy="60" r="52" fill="none"
                  stroke={lead.score >= 70 ? '#22c55e' : lead.score >= 40 ? '#eab308' : '#ef4444'}
                  strokeWidth="8"
                  strokeDasharray={`${(lead.score / 100) * 327} 327`}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-3xl font-bold">{lead.score}</span>
              </div>
            </div>
          </div>

          {/* Ultima Analise */}
          {latestAnalysis && (
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h3 className="text-sm font-medium text-gray-500 mb-3 flex items-center gap-2">
                <Activity size={14} /> Ultima Analise IA
              </h3>
              <div className="space-y-2 text-sm">
                <div><strong>Intencao:</strong> {latestAnalysis.intent || '-'}</div>
                <div><strong>Sentimento:</strong> {latestAnalysis.sentiment || '-'}</div>
                <div><strong>Urgencia:</strong> {'*'.repeat(latestAnalysis.urgency || 0)} ({latestAnalysis.urgency}/5)</div>
                <div><strong>Produto:</strong> {latestAnalysis.product_interest || '-'}</div>
              </div>
            </div>
          )}

          {/* Tags */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h3 className="text-sm font-medium text-gray-500 mb-3 flex items-center gap-2">
              <Tag size={14} /> Tags
            </h3>
            <div className="flex flex-wrap gap-1">
              {lead.tags?.length > 0 ? lead.tags.map((tag) => (
                <span key={tag} className="px-2 py-1 bg-gray-100 rounded text-xs">{tag}</span>
              )) : <span className="text-xs text-gray-400">Sem tags</span>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
