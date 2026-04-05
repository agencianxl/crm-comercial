'use client';

import { useEffect, useState } from 'react';
import { Users, MessageSquare, CheckSquare, TrendingUp } from 'lucide-react';
import { fetchDashboardMetrics, fetchConversionRate } from '@/lib/api';

interface Metrics {
  leads: { byStatus: Record<string, number>; total: number };
  tasks: { pending: number };
  messagesToday: { inbound: number; outbound: number };
}

interface Conversion {
  total: number;
  closed: number;
  rate: number;
}

function StatCard({ title, value, subtitle, icon: Icon, color }: {
  title: string; value: string | number; subtitle?: string;
  icon: React.ElementType; color: string;
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-500">{title}</p>
          <p className="text-3xl font-bold mt-1">{value}</p>
          {subtitle && <p className="text-sm text-gray-400 mt-1">{subtitle}</p>}
        </div>
        <div className={`p-3 rounded-lg ${color}`}>
          <Icon size={24} className="text-white" />
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [conversion, setConversion] = useState<Conversion | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetchDashboardMetrics(), fetchConversionRate()])
      .then(([m, c]) => { setMetrics(m); setConversion(c); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-8 bg-gray-200 rounded w-48" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 bg-gray-200 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  const totalMessages = (metrics?.messagesToday.inbound || 0) + (metrics?.messagesToday.outbound || 0);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard
          title="Total de Leads"
          value={metrics?.leads.total || 0}
          subtitle={`${metrics?.leads.byStatus?.novo || 0} novos`}
          icon={Users}
          color="bg-blue-500"
        />
        <StatCard
          title="Mensagens Hoje"
          value={totalMessages}
          subtitle={`${metrics?.messagesToday.inbound || 0} recebidas`}
          icon={MessageSquare}
          color="bg-green-500"
        />
        <StatCard
          title="Tasks Pendentes"
          value={metrics?.tasks.pending || 0}
          icon={CheckSquare}
          color="bg-orange-500"
        />
        <StatCard
          title="Taxa de Conversao"
          value={`${conversion?.rate || 0}%`}
          subtitle={`${conversion?.closed || 0} de ${conversion?.total || 0}`}
          icon={TrendingUp}
          color="bg-purple-500"
        />
      </div>

      {/* Pipeline de Leads */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-lg font-semibold mb-4">Pipeline de Leads</h2>
        <div className="grid grid-cols-5 gap-4">
          {[
            { key: 'novo', label: 'Novo', color: 'bg-blue-500' },
            { key: 'em_contato', label: 'Em Contato', color: 'bg-yellow-500' },
            { key: 'proposta', label: 'Proposta', color: 'bg-purple-500' },
            { key: 'fechado', label: 'Fechado', color: 'bg-green-500' },
            { key: 'perdido', label: 'Perdido', color: 'bg-red-500' },
          ].map(({ key, label, color }) => (
            <div key={key} className="text-center">
              <div className={`${color} text-white rounded-lg p-4 mb-2`}>
                <span className="text-2xl font-bold">{metrics?.leads.byStatus?.[key] || 0}</span>
              </div>
              <span className="text-sm text-gray-600">{label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
