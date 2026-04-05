const { Router } = require('express');
const { supabase } = require('../utils/supabaseClient');
const { requireAuth } = require('../middleware/auth');
const { AppError } = require('../utils/errors');
const logger = require('../utils/logger');

const router = Router();

// POST /api/auth/login - Login com email/senha via Supabase Auth
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw new AppError('Email e senha obrigatórios');

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) throw new AppError(error.message, 401);

  // Busca dados do usuario no banco
  const { data: user } = await supabase
    .from('users')
    .select('id, client_id, name, email, role')
    .eq('auth_id', data.user.id)
    .eq('active', true)
    .single();

  if (!user) throw new AppError('Usuário não encontrado no CRM', 403);

  logger.info('Login bem sucedido', { userId: user.id, email });

  res.json({
    token: data.session.access_token,
    refresh_token: data.session.refresh_token,
    user,
  });
});

// POST /api/auth/register - Registrar usuario (admin only)
router.post('/register', requireAuth, async (req, res) => {
  if (req.user.role !== 'admin') throw new AppError('Apenas admins podem registrar usuários', 403);

  const { email, password, name, role = 'vendedor', phone } = req.body;
  if (!email || !password || !name) throw new AppError('Email, senha e nome obrigatórios');

  // Cria no Supabase Auth
  const { data: authData, error: authError } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (authError) throw new AppError(authError.message);

  // Cria no banco
  const { data: user, error: dbError } = await supabase
    .from('users')
    .insert({
      client_id: req.clientId,
      email,
      name,
      role,
      phone: phone || null,
      auth_id: authData.user.id,
    })
    .select()
    .single();

  if (dbError) throw new AppError(dbError.message);

  logger.info('Usuário registrado', { userId: user.id, email, role });
  res.status(201).json(user);
});

// GET /api/auth/me - Dados do usuario autenticado
router.get('/me', requireAuth, (req, res) => {
  res.json(req.user);
});

// POST /api/auth/refresh - Renovar token
router.post('/refresh', async (req, res) => {
  const { refresh_token } = req.body;
  if (!refresh_token) throw new AppError('Refresh token obrigatório');

  const { data, error } = await supabase.auth.refreshSession({ refresh_token });

  if (error) throw new AppError('Falha ao renovar sessão', 401);

  res.json({
    token: data.session.access_token,
    refresh_token: data.session.refresh_token,
  });
});

module.exports = router;
