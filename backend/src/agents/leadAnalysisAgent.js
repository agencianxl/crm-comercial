const { askClaude } = require('../utils/claudeClient');
const { safeParseJson } = require('../utils/parseJson');
const { getRecentMessages } = require('../services/messageService');
const { saveAnalysis } = require('../services/analysisService');
const { updateLeadScore } = require('../services/leadService');
const logger = require('../utils/logger');

const SYSTEM_PROMPT = `Você é um analista de leads comerciais. Analise a conversa e retorne APENAS um JSON válido com:

{
  "intent": "string - intenção principal do lead (ex: comprar, orçamento, dúvida, suporte, reclamação)",
  "product_interest": "string - produto ou serviço de interesse (ou null)",
  "urgency": number 1-5 (1=baixa, 5=urgente),
  "sentiment": "string - positivo, neutro, negativo ou frustrado",
  "objections": ["lista de objeções mencionadas"],
  "summary": "string - resumo de 1-2 frases da situação do lead",
  "score": number 0-100 (qualificação do lead baseado em intenção de compra, urgência e engajamento)
}

Regras:
- Analise TODO o histórico, não apenas a última mensagem
- Score alto (70+): lead com clara intenção de compra e urgência
- Score médio (40-69): lead interessado mas ainda em pesquisa
- Score baixo (0-39): lead frio ou apenas tirando dúvidas
- Seja objetivo e preciso`;

async function analyzeLeadMessage(leadId, clientId, messageId) {
  const messages = await getRecentMessages(leadId, 15);

  if (!messages.length) {
    logger.warn('Sem mensagens para análise', { leadId });
    return null;
  }

  const conversationText = messages
    .map((m) => `[${m.direction === 'inbound' ? 'LEAD' : 'VENDEDOR'}]: ${m.content}`)
    .join('\n');

  const { text, tokensUsed, raw } = await askClaude(SYSTEM_PROMPT, conversationText, {
    maxTokens: 512,
    temperature: 0.2,
  });

  const parsed = safeParseJson(text, `leadAnalysis:${leadId}`);
  if (!parsed) return null;

  const analysis = await saveAnalysis(leadId, clientId, messageId, {
    intent: parsed.intent || null,
    product_interest: parsed.product_interest || null,
    urgency: typeof parsed.urgency === 'number' ? Math.min(5, Math.max(1, parsed.urgency)) : 3,
    sentiment: parsed.sentiment || 'neutro',
    objections: Array.isArray(parsed.objections) ? parsed.objections : [],
    summary: parsed.summary || '',
    tokens_used: tokensUsed,
    raw_response: raw,
  });

  if (typeof parsed.score === 'number') {
    await updateLeadScore(leadId, parsed.score);
  }

  logger.info('Lead analisado', {
    leadId,
    score: parsed.score,
    intent: parsed.intent,
    urgency: parsed.urgency,
  });

  return analysis;
}

module.exports = { analyzeLeadMessage };
