'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle, Clock, AlertTriangle, Phone, XCircle, Loader2 } from 'lucide-react';
import { fetchTasks, completeTask, cancelTask } from '@/lib/api';
import type { Task } from '@/lib/types';
import { timeAgo } from '@/lib/utils';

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
  const [tasks, setTasks] = useState<Task[]>([]);
  const [total, setTotal] = useState(0);
  const [filter, setFilter] = useState<'pending' | 'done' | 'cancelled'>('pending');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const loadTasks = () => {
    setLoading(true);
    setError('');
    fetchTasks({ status: filter })
      .then((res) => { setTasks(res.tasks); setTotal(res.total); })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadTasks(); }, [filter]);

  const handleComplete = async (taskId: string) => {
    setActionLoading(taskId);
    try {
      await completeTask(taskId);
      loadTasks();
    } catch (err: any) {
      setError(err.message);
    }
    setActionLoading(null);
  };

  const handleCancel = async (taskId: string) => {
    setActionLoading(taskId);
    try {
      await cancelTask(taskId);
      loadTasks();
    } catch (err: any) {
      setError(err.message);
    }
    setActionLoading(null);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Tasks</h1>
        <span className="text-sm text-gray-500">{total} tasks</span>
      </div>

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

      {error && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">{error}</div>
      )}

      <div className="bg-white rounded-xl border border-gray-200">
        {loading ? (
          <div className="p-8 text-center text-gray-400">
            <Loader2 className="animate-spin mx-auto mb-2" size={24} />
            Carregando...
          </div>
        ) : tasks.length === 0 ? (
          <div className="p-8 text-center text-gray-400">
            <CheckCircle size={40} className="mx-auto mb-2 text-gray-300" />
            <p>Nenhuma task {filter === 'pending' ? 'pendente' : filter === 'done' ? 'concluida' : 'cancelada'}</p>
          </div>
        ) : (
          <div className="divide-y">
            {tasks.map((task) => {
              const Icon = TYPE_ICONS[task.type] || CheckCircle;
              const isActioning = actionLoading === task.id;
              return (
                <div key={task.id} className="flex items-center gap-4 p-4">
                  <div className={`p-2 rounded-lg ${TYPE_COLORS[task.type] || 'bg-gray-50'}`}>
                    <Icon size={18} />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-sm">{task.note}</p>
                    <div className="flex items-center gap-3 mt-1 text-xs text-gray-400">
                      <span className="capitalize">{task.type.replace('_', ' ')}</span>
                      {task.lead?.name && (
                        <Link href={`/leads/${task.lead_id}`} className="text-primary hover:underline">
                          {task.lead.name || task.lead.phone}
                        </Link>
                      )}
                      {task.due_at && (
                        <span>Vence: {new Date(task.due_at).toLocaleString('pt-BR')}</span>
                      )}
                      {task.created_by_agent && (
                        <span className="bg-purple-50 text-purple-600 px-1.5 py-0.5 rounded">IA</span>
                      )}
                      <span>{timeAgo(task.created_at)}</span>
                    </div>
                  </div>
                  {task.status === 'pending' && (
                    <div className="flex gap-1">
                      <button
                        onClick={() => handleComplete(task.id)}
                        disabled={isActioning}
                        className="p-1.5 text-green-600 hover:bg-green-50 rounded disabled:opacity-50"
                        title="Concluir"
                      >
                        {isActioning ? <Loader2 size={18} className="animate-spin" /> : <CheckCircle size={18} />}
                      </button>
                      <button
                        onClick={() => handleCancel(task.id)}
                        disabled={isActioning}
                        className="p-1.5 text-red-400 hover:bg-red-50 rounded disabled:opacity-50"
                        title="Cancelar"
                      >
                        <XCircle size={18} />
                      </button>
                    </div>
                  )}
                  {task.status === 'done' && (
                    <span className="text-xs text-green-600 bg-green-50 px-2 py-1 rounded">
                      {task.completed_at ? new Date(task.completed_at).toLocaleString('pt-BR') : 'Concluida'}
                    </span>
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
