const { Router } = require('express');
const { getConversation } = require('../services/messageService');
const { AppError } = require('../utils/errors');

const router = Router();

// GET /api/messages/:leadId - Conversa completa de um lead
router.get('/:leadId', async (req, res) => {
  const { page, limit } = req.query;

  const messages = await getConversation(req.params.leadId, {
    page: parseInt(page) || 1,
    limit: parseInt(limit) || 50,
  });

  res.json({ messages, count: messages.length });
});

module.exports = router;
