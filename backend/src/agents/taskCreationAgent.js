const { askClaude } = require('../utils/claudeClient');
const { safeParseJson } = require('../utils/parseJson');
const { createTask } = require('../services/taskService');
const { getLatestAnalysis } = require('../services/analysisService');
const logger = require('../utils/logger');

const SYSTEM_PROMPT = `Você é um assistente de gestão comercial. Com base na análise do lead, decida se alguma tarefa deve ser criada.

Retorne APENAS um JSON válido:
{
  "tasks": [
    {
      "type": "follow_up | alert | callback | custom",
      "note": "descrição da tarefa",
      "due_in_hours": number (em quantas horas a tarefa deve ser feita)
    }
  ]
}

Regras:
- Se urgency >= 4: crie um "alert" imediato para o gerente
- Se sentiment é "frustrado" ou "negativo": crie um "callback" urgente
- Se intent é "comprar" ou "orçamento": crie um "follow_up" em 2h
- Se lead está frio (score < 30): crie um "follow_up" em 48h
- Se não há ação necessária, retorne {"tasks": []}
- Máximo 2 tasks por análise`;

async function generateTasks(leadId, clientId) {
  const analysis = await getLatestAnalysis(leadId);
  if (!analysis) return [];

  const context = JSON.stringify({
    intent: analysis.intent,
    product_interest: analysis.product_interest,
    urgency: analysis.urgency,
    sentiment: analysis.sentiment,
    objections: analysis.objections,
    summary: analysis.summary,
  });

  const { text } = await askClaude(SYSTEM_PROMPT, context, {
    maxTokens: 256,
    temperature: 0.1,
  });

  const parsed = safeParseJson(text, `taskCreation:${leadId}`);
  if (!parsed) return [];

  const taskList = Array.isArray(parsed.tasks) ? parsed.tasks.slice(0, 2) : [];
  const created = [];

  for (const task of taskList) {
    const validTypes = ['follow_up', 'alert', 'callback', 'custom'];
    const type = validTypes.includes(task.type) ? task.type : 'custom';
    const dueHours = typeof task.due_in_hours === 'number' && task.due_in_hours > 0 ? task.due_in_hours : null;
    const dueAt = dueHours ? new Date(Date.now() + dueHours * 60 * 60 * 1000).toISOString() : null;

    const saved = await createTask(leadId, clientId, {
      type,
      note: task.note || 'Task criada por IA',
      dueAt,
      createdByAgent: 'task_creation_agent',
    });

    created.push(saved);
  }

  logger.info('Tasks geradas por IA', { leadId, count: created.length });
  return created;
}

module.exports = { generateTasks };
