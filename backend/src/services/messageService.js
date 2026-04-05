const { supabase } = require('../utils/supabaseClient');
const { sendWhatsApp } = require('../utils/evolutionApi');
const logger = require('../utils/logger');

async function saveMessage(leadId, clientId, { direction, content, channel = 'whatsapp', sentBy = null, metadata = {} }) {
  const { data, error } = await supabase
    .from('messages')
    .insert({ lead_id: leadId, client_id: clientId, direction, content, channel, sent_by: sentBy, metadata })
    .select()
    .single();

  if (error) throw error;

  // Atualiza last_msg_at no lead
  await supabase
    .from('leads')
    .update({ last_msg_at: new Date().toISOString() })
    .eq('id', leadId);

  return data;
}

async function getConversation(leadId, { page = 1, limit = 50 } = {}) {
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('lead_id', leadId)
    .order('created_at', { ascending: true })
    .range((page - 1) * limit, page * limit - 1);

  if (error) throw error;
  return data || [];
}

async function getRecentMessages(leadId, count = 10) {
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('lead_id', leadId)
    .order('created_at', { ascending: false })
    .limit(count);

  if (error) throw error;
  return (data || []).reverse();
}

async function sendAndSaveMessage(leadId, clientId, phone, text) {
  // Envia via WhatsApp
  const result = await sendWhatsApp(phone, text);

  // Salva no banco
  const message = await saveMessage(leadId, clientId, {
    direction: 'outbound',
    content: text,
    sentBy: 'ai_agent',
    metadata: { whatsapp_message_id: result?.key?.id },
  });

  logger.info('Mensagem enviada e salva', { leadId, phone });
  return message;
}

module.exports = {
  saveMessage,
  getConversation,
  getRecentMessages,
  sendAndSaveMessage,
};
