const { Router } = require('express');
const leadService = require('../services/leadService');
const taskService = require('../services/taskService');
const { getAnalysisHistory } = require('../services/analysisService');
const { suggestResponse } = require('../agents/responseAgent');
const { sendAndSaveMessage } = require('../services/messageService');
const { AppError } = require('../utils/errors');

const router = Router();

// Header x-client-id obrigatório para multi-tenant
function getClientId(req) {
  const clientId = req.headers['x-client-id'];
  if (!clientId) throw new AppError('Header x-client-id obrigatório', 401);
  return clientId;
}

// GET /api/leads - Listar leads
router.get('/', async (req, res) => {
  const clientId = getClientId(req);
  const { status, assigned_to, page, limit } = req.query;

  const result = await leadService.listLeads(clientId, {
    status,
    assignedTo: assigned_to,
    page: parseInt(page) || 1,
    limit: parseInt(limit) || 20,
  });

  res.json(result);
});

// GET /api/leads/:id - Detalhes do lead
router.get('/:id', async (req, res) => {
  const lead = await leadService.getLeadById(req.params.id);
  res.json(lead);
});

// PATCH /api/leads/:id - Atualizar lead
router.patch('/:id', async (req, res) => {
  const allowed = ['name', 'status', 'assigned_to', 'score', 'tags', 'metadata'];
  const updates = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  }

  const lead = await leadService.updateLead(req.params.id, updates);
  res.json(lead);
});

// GET /api/leads/:id/analysis - Histórico de análises IA
router.get('/:id/analysis', async (req, res) => {
  const analyses = await getAnalysisHistory(req.params.id);
  res.json(analyses);
});

// GET /api/leads/:id/tasks - Tasks do lead
router.get('/:id/tasks', async (req, res) => {
  const clientId = getClientId(req);
  const { tasks, total } = await taskService.listTasks(clientId, {
    status: req.query.status,
  });
  // Filtra pelo lead
  const filtered = tasks.filter((t) => t.lead_id === req.params.id);
  res.json({ tasks: filtered, total: filtered.length });
});

// POST /api/leads/:id/suggest-response - Sugestão de resposta IA
router.post('/:id/suggest-response', async (req, res) => {
  const lead = await leadService.getLeadById(req.params.id);
  const suggestion = await suggestResponse(lead.id, lead.name);

  if (!suggestion) throw new AppError('Não foi possível gerar sugestão');

  res.json(suggestion);
});

// POST /api/leads/:id/send-message - Enviar mensagem ao lead
router.post('/:id/send-message', async (req, res) => {
  const { text } = req.body;
  if (!text) throw new AppError('Campo "text" obrigatório');

  const lead = await leadService.getLeadById(req.params.id);
  const message = await sendAndSaveMessage(lead.id, lead.client_id, lead.phone, text);

  res.json(message);
});

module.exports = router;
