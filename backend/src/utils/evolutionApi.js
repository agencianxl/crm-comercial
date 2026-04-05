const axios = require('axios');
const env = require('../config/env');
const logger = require('./logger');

const api = axios.create({
  baseURL: env.evolution.url,
  headers: { apikey: env.evolution.apiKey },
});

async function sendWhatsApp(phone, text) {
  const instance = env.evolution.instance;

  const { data } = await api.post(`/message/sendText/${instance}`, {
    number: phone,
    text,
  });

  logger.info('WhatsApp enviado', { phone, messageId: data?.key?.id });
  return data;
}

module.exports = { sendWhatsApp };
