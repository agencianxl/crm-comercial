const { supabase } = require('../utils/supabaseClient');
const logger = require('../utils/logger');

async function logEvent(clientId, { type, leadId = null, userId = null, payload = {} }) {
  const { error } = await supabase
    .from('events')
    .insert({ client_id: clientId, lead_id: leadId, user_id: userId, type, payload });

  if (error) logger.error('Erro ao salvar evento', { error: error.message, type });
}

module.exports = { logEvent };
