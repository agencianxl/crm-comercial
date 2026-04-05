const logger = require('./logger');

function safeParseJson(text, context = '') {
  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      logger.error('Nenhum JSON encontrado na resposta', { context, text: text.slice(0, 200) });
      return null;
    }
    return JSON.parse(jsonMatch[0]);
  } catch (err) {
    logger.error('Falha ao parsear JSON', { context, error: err.message, text: text.slice(0, 200) });
    return null;
  }
}

module.exports = { safeParseJson };
