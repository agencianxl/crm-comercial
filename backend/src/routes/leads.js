const { Router } = require('express');
const leadService = require('../services/leadService');
const taskService = require('../services/taskService');
const { getAnalysisHistory } = require('../services/analysisService');
const { suggestResponse } = require('../agents/responseAgent');
const { sendAndSaveMessage } = require('../services/messageService');
const { requireClient } = require('../middleware/auth');
const { AppError } = require('../utils/errors');

const router = Router();

// Todas as rotas exigem x-client-id
router.use(requireClient);

// GET /api/leads
router.get('/', async (req, res) => {
  const { status, assigned_to, search, page, limit } = req.query;

  const result = await leadService.listLeads(req.clientId, {
    status,
    assignedTo: assigned_to,
    search,
    page: parseInt(page) || 1,
    limit: parseInt(limit) || 20,
  });

  res.json(result);
});

// GET /api/leads/:id
router.get('/:id', async (req, res) => {
  const lead = await leadService.getLeadById(req.params.id, req.clientId);
  res.json(lead);
});

// PATCH /api/leads/:id
router.patch('/:id', async (req, res) => {
  const allowed = ['name', 'status', 'assigned_to', 'score', 'tags', 'metadata'];
  const updates = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  }

  if (Object.keys(updates).length === 0) {
    throw new AppError('Nenhum campo válido para atualizar');
  }

  const lead = await leadService.updateLead(req.params.id, updates);
  res.json(lead);
});

// DELETE /api/leads/:id
router.delete('/:id', async (req, res) => {
  await leadService.deleteLead(req.params.id, req.clientId);
  res.json({ status: 'deleted' });
});

// GET /api/leads/:id/analysis
router.get('/:id/analysis', async (req, res) => {
  const analyses = await getAnalysisHistory(req.params.id);
  res.json(analyses);
});

// GET /api/leads/:id/tasks
router.get('/:id/tasks', async (req, res) => {
  const result = await taskService.listTasksByLead(req.params.id, req.clientId);
  res.json(result);
});

// POST /api/leads/:id/suggest-response
router.post('/:id/suggest-response', async (req, res) => {
  const lead = await leadService.getLeadById(req.params.id, req.clientId);
  const suggestion = await suggestResponse(lead.id, lead.name);

  if (!suggestion) throw new AppError('Não foi possível gerar sugestão');
  res.json(suggestion);
});

// POST /api/leads/:id/send-message
router.post('/:id/send-message', async (req, res) => {
  const { text } = req.body;
  if (!text?.trim()) throw new AppError('Campo "text" obrigatório');

  const lead = await leadService.getLeadById(req.params.id, req.clientId);
  const message = await sendAndSaveMessage(lead.id, lead.client_id, lead.phone, text.trim());
  res.json(message);
});

module.exports = router;
