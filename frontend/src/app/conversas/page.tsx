'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { MessageSquare } from 'lucide-react';
import { fetchLeads } from '@/lib/api';
import { formatPhone, timeAgo, STATUS_LABELS, STATUS_COLORS } from '@/lib/utils';

export default function ConversasPage() {
  const [leads, setLeads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLeads({ limit: 50 })
      .then((res) => {
        // Ordena por ultima mensagem
        const sorted = (res.leads || []).sort((a: any, b: any) => {
          const aTime = a.last_msg_at ? new Date(a.last_msg_at).getTime() : 0;
          const bTime = b.last_msg_at ? new Date(b.last_msg_at).getTime() : 0;
          return bTime - aTime;
        });
        setLeads(sorted);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="animate-pulse space-y-4">
        <div className="h-8 bg-gray-200 rounded w-48" />
        {[1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="h-20 bg-gray-200 rounded-xl" />
        ))}
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Conversas</h1>

      <div className="bg-white rounded-xl border border-gray-200 divide-y">
        {leads.length === 0 ? (
          <div className="p-8 text-center text-gray-400">Nenhuma conversa</div>
        ) : leads.map((lead) => (
          <Link
            key={lead.id}
            href={`/leads/${lead.id}`}
            className="flex items-center gap-4 p-4 hover:bg-gray-50 transition-colors"
          >
            <div className="w-10 h-10 bg-primary/10 text-primary rounded-full flex items-center justify-center">
              <MessageSquare size={18} />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <span className="font-medium truncate">{lead.name || formatPhone(lead.phone)}</span>
                <span className="text-xs text-gray-400 ml-2 shrink-0">
                  {lead.last_msg_at ? timeAgo(lead.last_msg_at) : '-'}
                </span>
              </div>
              <div className="flex items-center gap-2 mt-1">
                <span className={`px-2 py-0.5 rounded-full text-xs ${STATUS_COLORS[lead.status]}`}>
                  {STATUS_LABELS[lead.status]}
                </span>
                <span className="text-xs text-gray-400">{formatPhone(lead.phone)}</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
