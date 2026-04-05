const { askClaude } = require('../utils/claudeClient');
const { safeParseJson } = require('../utils/parseJson');
const { getRecentMessages } = require('../services/messageService');
const { getLatestAnalysis } = require('../services/analysisService');
const logger = require('../utils/logger');

const SYSTEM_PROMPT = `Você é um assistente comercial profissional que sugere respostas para vendedores.

Analise a conversa e a análise do lead, e sugira UMA resposta que o vendedor pode enviar.

Retorne APENAS um JSON válido:
{
  "suggested_response": "texto da resposta sugerida",
  "tone": "amigável | profissional | urgente | empático",
  "strategy": "breve explicação da estratégia (1 frase)",
  "auto_send": boolean (true apenas se for follow-up simples e score < 30)
}

Regras:
- Resposta deve ser natural e em português brasileiro
- Máximo 3 frases na resposta
- Se o lead mencionou objeções, aborde-as sutilmente
- Se urgency >= 4, priorize resolver a necessidade
- Se sentiment é negativo, use tom empático
- Use o nome do lead se disponível
- NUNCA invente informações sobre preços ou produtos específicos`;

async function suggestResponse(leadId, leadName = null) {
  let messages, analysis;

  try {
    [messages, analysis] = await Promise.all([
      getRecentMessages(leadId, 10),
      getLatestAnalysis(leadId),
    ]);
  } catch (err) {
    logger.error('Erro ao buscar dados para sugestão', { leadId, error: err.message });
    return null;
  }

  if (!messages?.length) return null;

  const conversationText = messages
    .map((m) => `[${m.direction === 'inbound' ? 'LEAD' : 'VENDEDOR'}]: ${m.content}`)
    .join('\n');

  const context = [
    `Histórico da conversa:\n${conversationText}`,
    analysis ? `\nAnálise do lead:\n${JSON.stringify({
      intent: analysis.intent || 'desconhecido',
      urgency: analysis.urgency || 3,
      sentiment: analysis.sentiment || 'neutro',
      objections: analysis.objections || [],
    })}` : '',
    leadName ? `\nNome do lead: ${leadName}` : '',
  ].join('');

  const { text } = await askClaude(SYSTEM_PROMPT, context, {
    maxTokens: 256,
    temperature: 0.4,
  });

  const parsed = safeParseJson(text, `responseAgent:${leadId}`);
  if (!parsed) return null;

  return {
    suggested_response: parsed.suggested_response || '',
    tone: parsed.tone || 'profissional',
    strategy: parsed.strategy || '',
    auto_send: parsed.auto_send === true,
  };
}

module.exports = { suggestResponse };
