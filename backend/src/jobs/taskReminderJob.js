const { supabase } = require('../utils/supabaseClient');
const { getPendingTasksDue } = require('../services/taskService');
const { logEvent } = require('../services/eventService');
const logger = require('../utils/logger');

async function runTaskReminderJob() {
  const { data: clients } = await supabase
    .from('clients')
    .select('id')
    .eq('active', true);

  if (!clients?.length) return;

  let totalAlerts = 0;

  for (const client of clients) {
    const tasks = await getPendingTasksDue(client.id);

    for (const task of tasks) {
      await logEvent(client.id, {
        type: 'task_overdue',
        leadId: task.lead_id,
        payload: {
          taskId: task.id,
          type: task.type,
          note: task.note,
          dueAt: task.due_at,
        },
      });

      totalAlerts++;
    }
  }

  if (totalAlerts > 0) {
    logger.info('Tasks vencidas detectadas', { totalAlerts });
  }
}

module.exports = { runTaskReminderJob };
