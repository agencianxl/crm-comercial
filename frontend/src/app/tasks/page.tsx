'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle, Clock, AlertTriangle, Phone, XCircle } from 'lucide-react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api';
const CLIENT_ID = process.env.NEXT_PUBLIC_CLIENT_ID || '';

async function fetchTasks(status = 'pending') {
  const res = await fetch(`${API_URL}/leads?limit=100`, {
    headers: { 'x-client-id': CLIENT_ID, 'Content-Type': 'application/json' },
  });
  // Tasks nao tem endpoint direto de listagem geral, buscar via leads
  return res.json();
}

const TYPE_ICONS: Record<string, React.ElementType> = {
  follow_up: Clock,
  alert: AlertTriangle,
  callback: Phone,
  custom: CheckCircle,
};

const TYPE_COLORS: Record<string, string> = {
  follow_up: 'text-blue-600 bg-blue-50',
  alert: 'text-orange-600 bg-orange-50',
  callback: 'text-green-600 bg-green-50',
  custom: 'text-gray-600 bg-gray-50',
};

export default function TasksPage() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [filter, setFilter] = useState<'pending' | 'done' | 'cancelled'>('pending');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`${API_URL}/leads?limit=100`, {
      headers: { 'x-client-id': CLIENT_ID, 'Content-Type': 'application/json' },
    })
      .then((r) => r.json())
      .then(() => {
        // Placeholder - em producao viria de um endpoint de tasks
        setTasks([]);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [filter]);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Tasks</h1>

      {/* Filtros */}
      <div className="flex gap-2 mb-6">
        {(['pending', 'done', 'cancelled'] as const).map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === s ? 'bg-primary text-white' : 'bg-gray-100 hover:bg-gray-200'
            }`}
          >
            {s === 'pending' ? 'Pendentes' : s === 'done' ? 'Concluidas' : 'Canceladas'}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-gray-200">
        {loading ? (
          <div className="p-8 text-center text-gray-400">Carregando...</div>
        ) : tasks.length === 0 ? (
          <div className="p-8 text-center text-gray-400">
            <CheckCircle size={40} className="mx-auto mb-2 text-gray-300" />
            <p>Nenhuma task {filter === 'pending' ? 'pendente' : filter === 'done' ? 'concluida' : 'cancelada'}</p>
          </div>
        ) : (
          <div className="divide-y">
            {tasks.map((task: any) => {
              const Icon = TYPE_ICONS[task.type] || CheckCircle;
              return (
                <div key={task.id} className="flex items-center gap-4 p-4">
                  <div className={`p-2 rounded-lg ${TYPE_COLORS[task.type] || 'bg-gray-50'}`}>
                    <Icon size={18} />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-sm">{task.note}</p>
                    <div className="flex items-center gap-3 mt-1 text-xs text-gray-400">
                      <span className="capitalize">{task.type?.replace('_', ' ')}</span>
                      {task.lead?.name && (
                        <Link href={`/leads/${task.lead_id}`} className="text-primary hover:underline">
                          {task.lead.name}
                        </Link>
                      )}
                      {task.due_at && <span>Vence: {new Date(task.due_at).toLocaleString('pt-BR')}</span>}
                    </div>
                  </div>
                  {task.status === 'pending' && (
                    <div className="flex gap-1">
                      <button className="p-1.5 text-green-600 hover:bg-green-50 rounded" title="Concluir">
                        <CheckCircle size={18} />
                      </button>
                      <button className="p-1.5 text-red-400 hover:bg-red-50 rounded" title="Cancelar">
                        <XCircle size={18} />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
