const { Router } = require('express');
const { supabase } = require('../utils/supabaseClient');
const { requireClient } = require('../middleware/auth');

const router = Router();

router.use(requireClient);

// GET /api/metrics/dashboard
router.get('/dashboard', async (req, res) => {
  const clientId = req.clientId;

  // Leads por status via SQL
  const { data: leadStats } = await supabase.rpc('get_lead_stats', { p_client_id: clientId }).maybeSingle();

  // Fallback se a function nao existir: query manual
  let leadsByStatus = {};
  let totalLeads = 0;

  if (leadStats) {
    leadsByStatus = leadStats.by_status || {};
    totalLeads = leadStats.total || 0;
  } else {
    const { data: leads } = await supabase
      .from('leads')
      .select('status')
      .eq('client_id', clientId);

    for (const lead of leads || []) {
      leadsByStatus[lead.status] = (leadsByStatus[lead.status] || 0) + 1;
      totalLeads++;
    }
  }

  const [tasksResult, messagesResult] = await Promise.all([
    supabase
      .from('tasks')
      .select('*', { count: 'exact', head: true })
      .eq('client_id', clientId)
      .eq('status', 'pending'),
    supabase
      .from('messages')
      .select('direction')
      .eq('client_id', clientId)
      .gte('created_at', new Date(new Date().setHours(0, 0, 0, 0)).toISOString()),
  ]);

  const messagesToday = { inbound: 0, outbound: 0 };
  for (const msg of messagesResult.data || []) {
    messagesToday[msg.direction] = (messagesToday[msg.direction] || 0) + 1;
  }

  res.json({
    leads: { byStatus: leadsByStatus, total: totalLeads },
    tasks: { pending: tasksResult.count || 0 },
    messagesToday,
  });
});

// GET /api/metrics/leads-over-time
router.get('/leads-over-time', async (req, res) => {
  const clientId = req.clientId;
  const days = parseInt(req.query.days) || 30;
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

  const { data, error } = await supabase
    .from('leads')
    .select('created_at, status')
    .eq('client_id', clientId)
    .gte('created_at', since)
    .order('created_at', { ascending: true });

  if (error) throw error;

  const byDay = {};
  for (const lead of data || []) {
    const day = lead.created_at.slice(0, 10);
    if (!byDay[day]) byDay[day] = { date: day, total: 0, fechado: 0 };
    byDay[day].total++;
    if (lead.status === 'fechado') byDay[day].fechado++;
  }

  res.json(Object.values(byDay));
});

// GET /api/metrics/conversion-rate
router.get('/conversion-rate', async (req, res) => {
  const clientId = req.clientId;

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
