const { Router } = require('express');
const { supabase } = require('../utils/supabaseClient');
const { AppError } = require('../utils/errors');

const router = Router();

function getClientId(req) {
  const clientId = req.headers['x-client-id'];
  if (!clientId) throw new AppError('Header x-client-id obrigatório', 401);
  return clientId;
}

// GET /api/metrics/dashboard - Métricas gerais do dashboard
router.get('/dashboard', async (req, res) => {
  const clientId = getClientId(req);

  const [leadsResult, tasksResult, messagesResult] = await Promise.all([
    // Contagem de leads por status
    supabase
      .from('leads')
      .select('status', { count: 'exact' })
      .eq('client_id', clientId),

    // Tasks pendentes
    supabase
      .from('tasks')
      .select('*', { count: 'exact' })
      .eq('client_id', clientId)
      .eq('status', 'pending'),

    // Total de mensagens hoje
    supabase
      .from('messages')
      .select('direction', { count: 'exact' })
      .eq('client_id', clientId)
      .gte('created_at', new Date(new Date().setHours(0, 0, 0, 0)).toISOString()),
  ]);

  // Agrupa leads por status
  const leadsByStatus = {};
  for (const lead of leadsResult.data || []) {
    leadsByStatus[lead.status] = (leadsByStatus[lead.status] || 0) + 1;
  }

  // Contagem de mensagens por direção
  const messagesToday = { inbound: 0, outbound: 0 };
  for (const msg of messagesResult.data || []) {
    messagesToday[msg.direction] = (messagesToday[msg.direction] || 0) + 1;
  }

  res.json({
    leads: {
      byStatus: leadsByStatus,
      total: leadsResult.count || 0,
    },
    tasks: {
      pending: tasksResult.count || 0,
    },
    messagesToday,
  });
});

// GET /api/metrics/leads-over-time - Leads criados ao longo do tempo
router.get('/leads-over-time', async (req, res) => {
  const clientId = getClientId(req);
  const days = parseInt(req.query.days) || 30;

  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

  const { data, error } = await supabase
    .from('leads')
    .select('created_at, status')
    .eq('client_id', clientId)
    .gte('created_at', since)
    .order('created_at', { ascending: true });

  if (error) throw error;

  // Agrupa por dia
  const byDay = {};
  for (const lead of data || []) {
    const day = lead.created_at.slice(0, 10);
    if (!byDay[day]) byDay[day] = { date: day, total: 0, fechado: 0 };
    byDay[day].total++;
    if (lead.status === 'fechado') byDay[day].fechado++;
  }

  res.json(Object.values(byDay));
});

// GET /api/metrics/conversion-rate - Taxa de conversão
router.get('/conversion-rate', async (req, res) => {
  const clientId = getClientId(req);

  const { count: total } = await supabase
    .from('leads')
    .select('*', { count: 'exact', head: true })
    .eq('client_id', clientId);

  const { count: closed } = await supabase
    .from('leads')
    .select('*', { count: 'exact', head: true })
    .eq('client_id', clientId)
    .eq('status', 'fechado');

  const rate = total > 0 ? ((closed / total) * 100).toFixed(1) : 0;

  res.json({ total, closed, rate: parseFloat(rate) });
});

module.exports = router;
