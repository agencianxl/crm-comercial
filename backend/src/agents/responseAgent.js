const { askClaude } = require('../utils/claudeClient');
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
  const [messages, analysis] = await Promise.all([
    getRecentMessages(leadId, 10),
    getLatestAnalysis(leadId),
  ]);

  if (!messages.length) return null;

  const conversationText = messages
    .map((m) => `[${m.direction === 'inbound' ? 'LEAD' : 'VENDEDOR'}]: ${m.content}`)
    .join('\n');

  const context = [
    `Histórico da conversa:\n${conversationText}`,
    analysis ? `\nAnálise do lead:\n${JSON.stringify({
      intent: analysis.intent,
      urgency: analysis.urgency,
      sentiment: analysis.sentiment,
      objections: analysis.objections,
      score: analysis.score,
    })}` : '',
    leadName ? `\nNome do lead: ${leadName}` : '',
  ].join('');

  const { text } = await askClaude(SYSTEM_PROMPT, context, {
    maxTokens: 256,
    temperature: 0.4,
  });

  try {
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    return JSON.parse(jsonMatch[0]);
  } catch {
    logger.error('Falha ao parsear sugestão de resposta', { text, leadId });
    return null;
  }
}

module.exports = { suggestResponse };
