export interface Lead {
  id: string;
  client_id: string;
  phone: string;
  name: string | null;
  status: 'novo' | 'em_contato' | 'proposta' | 'fechado' | 'perdido';
  channel: string;
  assigned_to: string | null;
  assigned_user: { id: string; name: string; email?: string } | null;
  score: number;
  tags: string[];
  metadata: Record<string, any>;
  follow_up_sent: boolean;
  last_msg_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  lead_id: string;
  client_id: string;
  direction: 'inbound' | 'outbound';
  content: string;
  channel: string;
  sent_by: string | null;
  metadata: Record<string, any>;
  created_at: string;
}

export interface Task {
  id: string;
  lead_id: string;
  client_id: string;
  type: 'follow_up' | 'alert' | 'callback' | 'custom';
  status: 'pending' | 'done' | 'cancelled';
  note: string;
  due_at: string | null;
  completed_at: string | null;
  assigned_to: string | null;
  created_by_agent: string | null;
  lead?: { id: string; name: string | null; phone: string };
  created_at: string;
  updated_at: string;
}

export interface Analysis {
  id: string;
  lead_id: string;
  message_id: string | null;
  client_id: string;
  intent: string | null;
  product_interest: string | null;
  urgency: number;
  sentiment: string | null;
  objections: string[];
  summary: string | null;
  tokens_used: number;
  created_at: string;
}

export interface AISuggestion {
  suggested_response: string;
  tone: string;
  strategy: string;
  auto_send: boolean;
}

export interface DashboardMetrics {
  leads: { byStatus: Record<string, number>; total: number };
  tasks: { pending: number };
  messagesToday: { inbound: number; outbound: number };
}

export interface ConversionRate {
  total: number;
  closed: number;
  rate: number;
}

export interface LeadsOverTimeEntry {
  date: string;
  total: number;
  fechado: number;
}

export interface PaginatedResponse<T> {
  leads?: T[];
  tasks?: T[];
  messages?: T[];
  total: number;
  page: number;
  limit: number;
}
