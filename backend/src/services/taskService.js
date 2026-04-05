const { supabase } = require('../utils/supabaseClient');
const logger = require('../utils/logger');

async function createTask(leadId, clientId, { type, note, dueAt = null, assignedTo = null, createdByAgent = null }) {
  const { data, error } = await supabase
    .from('tasks')
    .insert({
      lead_id: leadId,
      client_id: clientId,
      type,
      note,
      due_at: dueAt,
      assigned_to: assignedTo,
      created_by_agent: createdByAgent,
    })
    .select()
    .single();

  if (error) throw error;

  logger.info('Task criada', { taskId: data.id, type, leadId });
  return data;
}

async function listTasks(clientId, { status = null, page = 1, limit = 20 } = {}) {
  let query = supabase
    .from('tasks')
    .select('*, lead:leads(id, name, phone)', { count: 'exact' })
    .eq('client_id', clientId)
    .order('due_at', { ascending: true, nullsFirst: false })
    .range((page - 1) * limit, page * limit - 1);

  if (status) query = query.eq('status', status);

  const { data, count, error } = await query;
  if (error) throw error;

  return { tasks: data || [], total: count, page, limit };
}

async function listTasksByLead(leadId, clientId) {
  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .eq('lead_id', leadId)
    .eq('client_id', clientId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return { tasks: data || [], total: (data || []).length };
}

async function completeTask(taskId) {
  const { data, error } = await supabase
    .from('tasks')
    .update({ status: 'done', completed_at: new Date().toISOString() })
    .eq('id', taskId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

async function cancelTask(taskId) {
  const { data, error } = await supabase
    .from('tasks')
    .update({ status: 'cancelled' })
    .eq('id', taskId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

async function getPendingTasksDue(clientId) {
  const { data, error } = await supabase
    .from('tasks')
    .select('*, lead:leads(id, name, phone)')
    .eq('client_id', clientId)
    .eq('status', 'pending')
    .lte('due_at', new Date().toISOString())
    .order('due_at', { ascending: true });

  if (error) throw error;
  return data || [];
}

module.exports = { createTask, listTasks, listTasksByLead, completeTask, cancelTask, getPendingTasksDue };
