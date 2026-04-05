-- ============================================
-- CRM Comercial — Schema Completo (MVP)
-- ============================================

-- Helper: atualiza updated_at automaticamente
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- ============================================
-- 1. CLIENTS (multi-tenant)
-- ============================================
create table clients (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  slug        text unique not null,
  phone       text,
  address     text,
  active      boolean default true,
  settings    jsonb default '{}',
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

create trigger clients_updated_at
  before update on clients
  for each row execute function update_updated_at();

alter table clients enable row level security;

-- ============================================
-- 2. USERS
-- ============================================
create table users (
  id          uuid primary key default gen_random_uuid(),
  client_id   uuid references clients(id) on delete cascade not null,
  email       text unique not null,
  name        text not null,
  role        text default 'vendedor'
              check (role in ('admin','gerente','vendedor')),
  phone       text,
  active      boolean default true,
  auth_id     uuid unique,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

create trigger users_updated_at
  before update on users
  for each row execute function update_updated_at();

alter table users enable row level security;

create policy "users_client_isolation" on users
  using (client_id = (current_setting('app.client_id', true))::uuid);

-- ============================================
-- 3. LEADS
-- ============================================
create table leads (
  id              uuid primary key default gen_random_uuid(),
  client_id       uuid references clients(id) on delete cascade not null,
  phone           text not null,
  name            text,
  status          text default 'novo'
                  check (status in ('novo','em_contato','proposta','fechado','perdido')),
  channel         text default 'whatsapp',
  assigned_to     uuid references users(id),
  score           int default 0 check (score between 0 and 100),
  tags            text[] default '{}',
  metadata        jsonb default '{}',
  follow_up_sent  boolean default false,
  last_msg_at     timestamptz,
  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);

create trigger leads_updated_at
  before update on leads
  for each row execute function update_updated_at();

alter table leads enable row level security;

create policy "leads_client_isolation" on leads
  using (client_id = (current_setting('app.client_id', true))::uuid);

-- Índices para queries frequentes
create index idx_leads_client_status on leads(client_id, status);
create index idx_leads_phone on leads(client_id, phone);
create unique index idx_leads_client_phone on leads(client_id, phone);

-- ============================================
-- 4. MESSAGES
-- ============================================
create table messages (
  id          uuid primary key default gen_random_uuid(),
  lead_id     uuid references leads(id) on delete cascade not null,
  client_id   uuid references clients(id) on delete cascade not null,
  direction   text not null check (direction in ('inbound','outbound')),
  content     text not null,
  channel     text default 'whatsapp',
  sent_by     text,
  metadata    jsonb default '{}',
  created_at  timestamptz default now()
);

alter table messages enable row level security;

create policy "messages_client_isolation" on messages
  using (client_id = (current_setting('app.client_id', true))::uuid);

create index idx_messages_lead on messages(lead_id, created_at desc);

-- ============================================
-- 5. LEAD_ANALYSIS
-- ============================================
create table lead_analysis (
  id                uuid primary key default gen_random_uuid(),
  lead_id           uuid references leads(id) on delete cascade not null,
  message_id        uuid references messages(id) on delete cascade,
  client_id         uuid references clients(id) on delete cascade not null,
  intent            text,
  product_interest  text,
  urgency           int check (urgency between 1 and 5),
  sentiment         text,
  objections        text[] default '{}',
  summary           text,
  raw_response      jsonb,
  tokens_used       int default 0,
  created_at        timestamptz default now()
);

alter table lead_analysis enable row level security;

create policy "lead_analysis_client_isolation" on lead_analysis
  using (client_id = (current_setting('app.client_id', true))::uuid);

create index idx_lead_analysis_lead on lead_analysis(lead_id, created_at desc);

-- ============================================
-- 6. TASKS
-- ============================================
create table tasks (
  id              uuid primary key default gen_random_uuid(),
  lead_id         uuid references leads(id) on delete cascade not null,
  client_id       uuid references clients(id) on delete cascade not null,
  type            text not null check (type in ('follow_up','alert','callback','custom')),
  status          text default 'pending'
                  check (status in ('pending','done','cancelled')),
  note            text,
  due_at          timestamptz,
  completed_at    timestamptz,
  assigned_to     uuid references users(id),
  created_by_agent text,
  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);

create trigger tasks_updated_at
  before update on tasks
  for each row execute function update_updated_at();

alter table tasks enable row level security;

create policy "tasks_client_isolation" on tasks
  using (client_id = (current_setting('app.client_id', true))::uuid);

create index idx_tasks_lead on tasks(lead_id);
create index idx_tasks_due on tasks(client_id, status, due_at);

-- ============================================
-- 7. EVENTS (log de ações)
-- ============================================
create table events (
  id          uuid primary key default gen_random_uuid(),
  client_id   uuid references clients(id) on delete cascade not null,
  lead_id     uuid references leads(id) on delete set null,
  user_id     uuid references users(id) on delete set null,
  type        text not null,
  payload     jsonb default '{}',
  created_at  timestamptz default now()
);

alter table events enable row level security;

create policy "events_client_isolation" on events
  using (client_id = (current_setting('app.client_id', true))::uuid);

create index idx_events_client on events(client_id, created_at desc);
create index idx_events_lead on events(lead_id, created_at desc);
