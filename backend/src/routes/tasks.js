const { Router } = require('express');
const taskService = require('../services/taskService');
const { requireClient } = require('../middleware/auth');
const { AppError } = require('../utils/errors');

const router = Router();

router.use(requireClient);

// GET /api/tasks - Listar todas as tasks do client
router.get('/', async (req, res) => {
  const { status, page, limit } = req.query;

  const result = await taskService.listTasks(req.clientId, {
    status: status || null,
    page: parseInt(page) || 1,
    limit: parseInt(limit) || 20,
  });

  res.json(result);
});

// PATCH /api/tasks/:id/complete
router.patch('/:id/complete', async (req, res) => {
  const task = await taskService.completeTask(req.params.id);
  res.json(task);
});

// PATCH /api/tasks/:id/cancel
router.patch('/:id/cancel', async (req, res) => {
  const task = await taskService.cancelTask(req.params.id);
  res.json(task);
});

module.exports = router;
