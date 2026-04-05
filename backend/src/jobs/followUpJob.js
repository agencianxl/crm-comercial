const { supabase } = require('../utils/supabaseClient');
const { getLeadsForFollowUp } = require('../services/leadService');
const { suggestResponse } = require('../agents/responseAgent');
const { sendAndSaveMessage } = require('../services/messageService');
const { updateLead } = require('../services/leadService');
const { logEvent } = require('../services/eventService');
const logger = require('../utils/logger');

async function runFollowUpJob() {
  // Busca todos os clients ativos
  const { data: clients } = await supabase
    .from('clients')
    .select('id')
    .eq('active', true);

  if (!clients?.length) return;

  let totalSent = 0;

  for (const client of clients) {
    const leads = await getLeadsForFollowUp(client.id, 24);

    for (const lead of leads) {
      try {
        // Gera sugestão de resposta
        const suggestion = await suggestResponse(lead.id, lead.name);

        if (suggestion?.auto_send && suggestion.suggested_response) {
          // Envia automaticamente se auto_send = true
          await sendAndSaveMessage(lead.id, client.id, lead.phone, suggestion.suggested_response);
          await updateLead(lead.id, { follow_up_sent: true });

          await logEvent(client.id, {
            type: 'auto_follow_up_sent',
            leadId: lead.id,
            payload: { response: suggestion.suggested_response },
          });

          totalSent++;
          logger.info('Follow-up automático enviado', { leadId: lead.id, phone: lead.phone });
        } else {
          // Marca como follow_up necessário mas não envia
          await updateLead(lead.id, { follow_up_sent: true });
          logger.info('Follow-up marcado (não automático)', { leadId: lead.id });
        }
      } catch (err) {
        logger.error('Erro no follow-up do lead', { leadId: lead.id, error: err.message });
      }
    }
  }

  logger.info('Job follow-up concluído', { totalSent });
}

module.exports = { runFollowUpJob };
