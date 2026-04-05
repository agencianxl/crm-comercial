const { supabase } = require('../utils/supabaseClient');
const logger = require('../utils/logger');
const { NotFoundError } = require('../utils/errors');

async function findOrCreateLead(clientId, phone, name = null) {
  const { data: existing } = await supabase
    .from('leads')
    .select('*')
    .eq('client_id', clientId)
    .eq('phone', phone)
    .single();

  if (existing) return existing;

  const { data: lead, error } = await supabase
    .from('leads')
    .insert({ client_id: clientId, phone, name, status: 'novo' })
    .select()
    .single();

  if (error) throw error;

  logger.info('Novo lead criado', { leadId: lead.id, phone, clientId });
  return lead;
}

async function getLeadById(leadId, clientId = null) {
  let query = supabase
    .from('leads')
    .select('*, assigned_user:users(id, name, email)')
    .eq('id', leadId);

  if (clientId) query = query.eq('client_id', clientId);

  const { data, error } = await query.single();
  if (error || !data) throw new NotFoundError('Lead');
  return data;
}

async function listLeads(clientId, { status, assignedTo, search, page = 1, limit = 20 } = {}) {
  let query = supabase
    .from('leads')
    .select('*, assigned_user:users(id, name)', { count: 'exact' })
    .eq('client_id', clientId)
    .order('updated_at', { ascending: false })
    .range((page - 1) * limit, page * limit - 1);

  if (status) query = query.eq('status', status);
  if (assignedTo) query = query.eq('assigned_to', assignedTo);
  if (search) query = query.or(`name.ilike.%${search}%,phone.ilike.%${search}%`);

  const { data, count, error } = await query;
  if (error) throw error;

  return { leads: data, total: count, page, limit };
}

async function updateLead(leadId, updates) {
  const { data, error } = await supabase
    .from('leads')
    .update(updates)
    .eq('id', leadId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

async function deleteLead(leadId, clientId) {
  const { error } = await supabase
    .from('leads')
    .delete()
    .eq('id', leadId)
    .eq('client_id', clientId);

  if (error) throw error;
}

async function updateLeadScore(leadId, score) {
  return updateLead(leadId, { score: Math.min(100, Math.max(0, score)) });
}

async function getLeadsForFollowUp(clientId, hoursInactive = 24) {
  const cutoff = new Date(Date.now() - hoursInactive * 60 * 60 * 1000).toISOString();

  const { data, error } = await supabase
    .from('leads')
    .select('*')
    .eq('client_id', clientId)
    .in('status', ['novo', 'em_contato'])
    .eq('follow_up_sent', false)
    .lt('last_msg_at', cutoff)
    .order('last_msg_at', { ascending: true });

  if (error) throw error;
  return data || [];
}

module.exports = {
  findOrCreateLead,
  getLeadById,
  listLeads,
  updateLead,
  deleteLead,
  updateLeadScore,
  getLeadsForFollowUp,
};
