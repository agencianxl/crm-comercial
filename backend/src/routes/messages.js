const { Router } = require('express');
const { getConversation } = require('../services/messageService');
const { requireClient } = require('../middleware/auth');

const router = Router();

router.use(requireClient);

// GET /api/messages/:leadId
router.get('/:leadId', async (req, res) => {
  const { page, limit } = req.query;

  const messages = await getConversation(req.params.leadId, {
    page: parseInt(page) || 1,
    limit: parseInt(limit) || 50,
  });

  res.json({ messages, count: messages.length });
});

module.exports = router;
