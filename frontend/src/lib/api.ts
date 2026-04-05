import type {
  Lead, Message, Task, Analysis, AISuggestion,
  DashboardMetrics, ConversionRate, LeadsOverTimeEntry,
} from './types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api';

function getAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = {};

  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('crm_token');
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const userStr = localStorage.getItem('crm_user');
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        if (user.client_id) headers['x-client-id'] = user.client_id;
      } catch {}
    }
  }

  // Fallback para env var se nao tem usuario logado
  if (!headers['x-client-id']) {
    const envClientId = process.env.NEXT_PUBLIC_CLIENT_ID || '';
    if (envClientId) headers['x-client-id'] = envClientId;
  }

  return headers;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders(),
      ...options.headers,
    },
  });

  if (res.status === 401 && typeof window !== 'undefined') {
    localStorage.removeItem('crm_token');
    localStorage.removeItem('crm_user');
    window.location.href = '/login';
    throw new Error('Sessão expirada');
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: `Erro ${res.status}` }));
    throw new Error(body.error || `Erro ${res.status} em ${path}`);
  }

  return res.json();
}

// Leads
export async function fetchLeads(params?: { status?: string; search?: string; page?: number; limit?: number }) {
  const query = new URLSearchParams();
  if (params?.status) query.set('status', params.status);
  if (params?.search) query.set('search', params.search);
  if (params?.page) query.set('page', String(params.page));
  if (params?.limit) query.set('limit', String(params.limit));
  const qs = query.toString();
  return request<{ leads: Lead[]; total: number; page: number; limit: number }>(`/leads${qs ? `?${qs}` : ''}`);
}

export async function fetchLead(id: string) {
  return request<Lead>(`/leads/${id}`);
}

export async function updateLead(id: string, data: Partial<Lead>) {
  return request<Lead>(`/leads/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
}

export async function deleteLead(id: string) {
  return request<{ status: string }>(`/leads/${id}`, { method: 'DELETE' });
}

// Messages
export async function fetchMessages(leadId: string) {
  return request<{ messages: Message[]; count: number }>(`/messages/${leadId}`);
}

export async function sendMessage(leadId: string, text: string) {
  return request<Message>(`/leads/${leadId}/send-message`, {
    method: 'POST',
    body: JSON.stringify({ text }),
  });
}

// IA
export async function suggestResponse(leadId: string) {
  return request<AISuggestion>(`/leads/${leadId}/suggest-response`, { method: 'POST' });
}

export async function fetchAnalysis(leadId: string) {
  return request<Analysis[]>(`/leads/${leadId}/analysis`);
}

// Tasks
export async function fetchTasks(params?: { status?: string; page?: number; limit?: number }) {
  const query = new URLSearchParams();
  if (params?.status) query.set('status', params.status);
  if (params?.page) query.set('page', String(params.page));
  if (params?.limit) query.set('limit', String(params.limit));
  const qs = query.toString();
  return request<{ tasks: Task[]; total: number; page: number; limit: number }>(`/tasks${qs ? `?${qs}` : ''}`);
}

export async function completeTask(taskId: string) {
  return request<Task>(`/tasks/${taskId}/complete`, { method: 'PATCH' });
}

export async function cancelTask(taskId: string) {
  return request<Task>(`/tasks/${taskId}/cancel`, { method: 'PATCH' });
}

// Metrics
export async function fetchDashboardMetrics() {
  return request<DashboardMetrics>('/metrics/dashboard');
}

export async function fetchLeadsOverTime(days = 30) {
  return request<LeadsOverTimeEntry[]>(`/metrics/leads-over-time?days=${days}`);
}

export async function fetchConversionRate() {
  return request<ConversionRate>('/metrics/conversion-rate');
}
