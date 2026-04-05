const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api';
const CLIENT_ID = process.env.NEXT_PUBLIC_CLIENT_ID || '';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'x-client-id': CLIENT_ID,
      ...options.headers,
    },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Erro ${res.status}`);
  }

  return res.json();
}

// Leads
export async function fetchLeads(params?: { status?: string; page?: number; limit?: number }) {
  const query = new URLSearchParams();
  if (params?.status) query.set('status', params.status);
  if (params?.page) query.set('page', String(params.page));
  if (params?.limit) query.set('limit', String(params.limit));
  const qs = query.toString();
  return request<any>(`/leads${qs ? `?${qs}` : ''}`);
}

export async function fetchLead(id: string) {
  return request<any>(`/leads/${id}`);
}

export async function updateLead(id: string, data: Record<string, any>) {
  return request<any>(`/leads/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
}

// Messages
export async function fetchMessages(leadId: string) {
  return request<any>(`/messages/${leadId}`);
}

export async function sendMessage(leadId: string, text: string) {
  return request<any>(`/leads/${leadId}/send-message`, {
    method: 'POST',
    body: JSON.stringify({ text }),
  });
}

// IA
export async function suggestResponse(leadId: string) {
  return request<any>(`/leads/${leadId}/suggest-response`, { method: 'POST' });
}

export async function fetchAnalysis(leadId: string) {
  return request<any>(`/leads/${leadId}/analysis`);
}

// Metrics
export async function fetchDashboardMetrics() {
  return request<any>('/metrics/dashboard');
}

export async function fetchLeadsOverTime(days = 30) {
  return request<any>(`/metrics/leads-over-time?days=${days}`);
}

export async function fetchConversionRate() {
  return request<any>('/metrics/conversion-rate');
}
