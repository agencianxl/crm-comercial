const cron = require('node-cron');
const logger = require('../utils/logger');
const { runFollowUpJob } = require('./followUpJob');
const { runTaskReminderJob } = require('./taskReminderJob');

// Follow-up de leads inativos - a cada 2 horas
cron.schedule('0 */2 * * *', async () => {
  logger.info('Job: Follow-up de leads inativos iniciado');
  try {
    await runFollowUpJob();
  } catch (err) {
    logger.error('Job follow-up falhou', { error: err.message });
  }
});

// Verificar tasks vencidas - a cada 30 minutos
cron.schedule('*/30 * * * *', async () => {
  logger.info('Job: Verificação de tasks vencidas iniciado');
  try {
    await runTaskReminderJob();
  } catch (err) {
    logger.error('Job task reminder falhou', { error: err.message });
  }
});

logger.info('Scheduler inicializado com jobs agendados');
