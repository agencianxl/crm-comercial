const { supabase } = require('../utils/supabaseClient');
const { AppError } = require('../utils/errors');
const logger = require('../utils/logger');

// Middleware: valida x-client-id e injeta req.clientId
function requireClient(req, res, next) {
  const clientId = req.headers['x-client-id'];
  if (!clientId) throw new AppError('Header x-client-id obrigatório', 401);
  req.clientId = clientId;
  next();
}

// Middleware: valida token JWT do Supabase Auth
async function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    throw new AppError('Token de autenticação obrigatório', 401);
  }

  const token = authHeader.slice(7);

  const { data: { user }, error } = await supabase.auth.getUser(token);

  if (error || !user) {
    throw new AppError('Token inválido ou expirado', 401);
  }

  // Busca o usuario no banco para pegar client_id e role
  const { data: dbUser } = await supabase
    .from('users')
    .select('id, client_id, role, name, email')
    .eq('auth_id', user.id)
    .eq('active', true)
    .single();

  if (!dbUser) {
    throw new AppError('Usuário não encontrado ou inativo', 403);
  }

  req.user = dbUser;
  req.clientId = dbUser.client_id;
  next();
}

// Middleware: valida webhook secret
function validateWebhook(req, res, next) {
  const env = require('../config/env');
  const secret = env.webhookSecret;

  if (!secret) return next(); // Se não configurou secret, pula

  const provided = req.headers['x-webhook-secret'] || req.query.secret;
  if (provided !== secret) {
    logger.warn('Webhook com secret inválido', { ip: req.ip });
    return res.status(401).json({ error: 'Webhook secret inválido' });
  }
  next();
}

// Middleware: rate limiter simples em memória
function rateLimit({ windowMs = 60000, max = 100 } = {}) {
  const hits = new Map();

  setInterval(() => hits.clear(), windowMs);

  return (req, res, next) => {
    const key = req.ip;
    const current = hits.get(key) || 0;

    if (current >= max) {
      return res.status(429).json({ error: 'Muitas requisições. Tente novamente.' });
    }

    hits.set(key, current + 1);
    next();
  };
}

module.exports = { requireClient, requireAuth, validateWebhook, rateLimit };
