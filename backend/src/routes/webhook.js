const { Router } = require('express');
const { findOrCreateLead, updateLead } = require('../services/leadService');
const { saveMessage } = require('../services/messageService');
const { analyzeLeadMessage } = require('../agents/leadAnalysisAgent');
const { generateTasks } = require('../agents/taskCreationAgent');
const { logEvent } = require('../services/eventService');
const { supabase } = require('../utils/supabaseClient');
const { validateWebhook } = require('../middleware/auth');
const logger = require('../utils/logger');

const router = Router();

// Webhook da Evolution API (WhatsApp) - com validacao de secret
router.post('/webhook/messages', validateWebhook, async (req, res) => {
  const payload = req.body;

  if (payload.event !== 'messages.upsert') {
    return res.json({ status: 'ignored' });
  }

  const messageData = payload.data;
  if (!messageData || messageData.key?.fromMe) {
    return res.json({ status: 'ignored' });
  }

  const phone = messageData.key?.remoteJid?.replace('@s.whatsapp.net', '');
  const content = messageData.message?.conversation
    || messageData.message?.extendedTextMessage?.text
    || '';
  const pushName = messageData.pushName || null;
  const instance = payload.instance;

  if (!phone || !content) {
    return res.status(400).json({ status: 'no_content' });
  }

  logger.info('Webhook recebido', { phone, instance, contentLength: content.length });

  // Encontra o client pela instance da Evolution API
  const { data: client } = await supabase
    .from('clients')
    .select('id')
    .eq('settings->>evolution_instance', instance)
    .eq('active', true)
    .single();

  const clientId = client?.id;

  if (!clientId) {
    // Fallback: usa o primeiro client ativo (modo single-tenant)
    const { data: fallbackClient } = await supabase
      .from('clients')
      .select('id')
      .eq('active', true)
      .limit(1)
      .single();

    if (!fallbackClient) {
      logger.warn('Nenhum client encontrado para a instância', { instance });
      return res.status(404).json({ status: 'no_client' });
    }

    return processIncomingMessage(fallbackClient.id, phone, content, pushName, res);
  }

  return processIncomingMessage(clientId, phone, content, pushName, res);
});

async function processIncomingMessage(clientId, phone, content, pushName, res) {
  const lead = await findOrCreateLead(clientId, phone, pushName);

  if (lead.status === 'novo') {
    await updateLead(lead.id, { status: 'em_contato' });
  }

  const message = await saveMessage(lead.id, clientId, {
    direction: 'inbound',
    content,
    sentBy: phone,
  });

  await logEvent(clientId, {
    type: 'message_received',
    leadId: lead.id,
    payload: { phone, contentLength: content.length },
  });

  // Análise assíncrona com IA (não bloqueia a resposta)
  analyzeAndCreateTasks(lead.id, clientId, message.id).catch((err) => {
    logger.error('Erro na análise assíncrona', { error: err.message, leadId: lead.id });
  });

  res.json({ status: 'processed', leadId: lead.id, messageId: message.id });
}

async function analyzeAndCreateTasks(leadId, clientId, messageId) {
  await analyzeLeadMessage(leadId, clientId, messageId);
  await generateTasks(leadId, clientId);
}

router.post('/webhook/status', validateWebhook, (req, res) => {
  logger.info('Webhook status', { body: req.body });
  res.json({ status: 'ok' });
});

module.exports = router;
