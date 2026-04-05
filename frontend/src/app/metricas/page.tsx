'use client';

import { useEffect, useState } from 'react';
import { fetchDashboardMetrics, fetchLeadsOverTime, fetchConversionRate } from '@/lib/api';
import { BarChart3, TrendingUp, Users, Target } from 'lucide-react';

export default function MetricasPage() {
  const [metrics, setMetrics] = useState<any>(null);
  const [leadsOverTime, setLeadsOverTime] = useState<any[]>([]);
  const [conversion, setConversion] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetchDashboardMetrics(), fetchLeadsOverTime(30), fetchConversionRate()])
      .then(([m, lot, c]) => {
        setMetrics(m);
        setLeadsOverTime(lot);
        setConversion(c);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-8 bg-gray-200 rounded w-48" />
        <div className="grid grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => <div key={i} className="h-48 bg-gray-200 rounded-xl" />)}
        </div>
      </div>
    );
  }

  const totalMessages = (metrics?.messagesToday?.inbound || 0) + (metrics?.messagesToday?.outbound || 0);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Metricas</h1>

      {/* Cards de resumo */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><Users size={20} /></div>
            <h3 className="font-medium">Leads</h3>
          </div>
          <p className="text-4xl font-bold">{metrics?.leads?.total || 0}</p>
          <div className="mt-3 space-y-1">
            {Object.entries(metrics?.leads?.byStatus || {}).map(([status, count]) => (
              <div key={status} className="flex justify-between text-sm">
                <span className="text-gray-500 capitalize">{status.replace('_', ' ')}</span>
                <span className="font-medium">{count as number}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-green-50 text-green-600 rounded-lg"><Target size={20} /></div>
            <h3 className="font-medium">Conversao</h3>
          </div>
          <p className="text-4xl font-bold">{conversion?.rate || 0}%</p>
          <p className="text-sm text-gray-500 mt-2">
            {conversion?.closed || 0} fechados de {conversion?.total || 0} leads
          </p>
          <div className="mt-3 w-full bg-gray-200 rounded-full h-3">
            <div
              className="bg-green-500 h-3 rounded-full transition-all"
              style={{ width: `${conversion?.rate || 0}%` }}
            />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-purple-50 text-purple-600 rounded-lg"><BarChart3 size={20} /></div>
            <h3 className="font-medium">Mensagens Hoje</h3>
          </div>
          <p className="text-4xl font-bold">{totalMessages}</p>
          <div className="mt-3 space-y-1 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Recebidas</span>
              <span className="font-medium text-green-600">{metrics?.messagesToday?.inbound || 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Enviadas</span>
              <span className="font-medium text-blue-600">{metrics?.messagesToday?.outbound || 0}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Leads ao longo do tempo */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center gap-3 mb-6">
          <TrendingUp size={20} className="text-primary" />
          <h2 className="text-lg font-semibold">Leads nos Ultimos 30 Dias</h2>
        </div>

        {leadsOverTime.length === 0 ? (
          <p className="text-center text-gray-400 py-8">Sem dados no periodo</p>
        ) : (
          <div className="space-y-2">
            {/* Grafico simplificado com barras */}
            <div className="flex items-end gap-1 h-48">
              {leadsOverTime.map((day: any) => {
                const maxTotal = Math.max(...leadsOverTime.map((d: any) => d.total), 1);
                const height = (day.total / maxTotal) * 100;
                return (
                  <div key={day.date} className="flex-1 flex flex-col items-center justify-end group relative">
                    <div className="absolute -top-8 bg-gray-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                      {day.date}: {day.total} leads ({day.fechado} fechados)
                    </div>
                    <div
                      className="w-full bg-primary/80 rounded-t hover:bg-primary transition-colors min-h-[2px]"
                      style={{ height: `${height}%` }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="flex justify-between text-xs text-gray-400">
              <span>{leadsOverTime[0]?.date}</span>
              <span>{leadsOverTime[leadsOverTime.length - 1]?.date}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
