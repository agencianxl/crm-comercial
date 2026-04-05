const { supabase } = require('../utils/supabaseClient');

async function logEvent(clientId, { type, leadId = null, userId = null, payload = {} }) {
  const { error } = await supabase
    .from('events')
    .insert({ client_id: clientId, lead_id: leadId, user_id: userId, type, payload });

  if (error) console.error('Erro ao salvar evento:', error.message);
}

module.exports = { logEvent };
