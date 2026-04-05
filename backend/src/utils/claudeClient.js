const Anthropic = require('@anthropic-ai/sdk');
const env = require('../config/env');
const logger = require('./logger');

const anthropic = new Anthropic({ apiKey: env.claude.apiKey });

async function askClaude(systemPrompt, userMessage, options = {}) {
  const { maxTokens = 1024, temperature = 0.3 } = options;

  const response = await anthropic.messages.create({
    model: env.claude.model,
    max_tokens: maxTokens,
    temperature,
    system: systemPrompt,
    messages: [{ role: 'user', content: userMessage }],
  });

  const text = response.content[0]?.text || '';
  const tokensUsed = (response.usage?.input_tokens || 0) + (response.usage?.output_tokens || 0);

  logger.debug('Claude response', { tokensUsed, model: env.claude.model });

  return { text, tokensUsed, raw: response };
}

module.exports = { anthropic, askClaude };
