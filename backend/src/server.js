require('express-async-errors');
const express = require('express');
const env = require('./config/env');
const logger = require('./utils/logger');
const { errorHandler } = require('./utils/errors');

// Routes
const webhookRoutes = require('./routes/webhook');
const leadsRoutes = require('./routes/leads');
const messagesRoutes = require('./routes/messages');
const metricsRoutes = require('./routes/metrics');

// Jobs
require('./jobs/scheduler');

const app = express();

// Middleware
app.use(express.json());

// CORS
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(200);
  next();
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Routes
app.use('/api', webhookRoutes);
app.use('/api/leads', leadsRoutes);
app.use('/api/messages', messagesRoutes);
app.use('/api/metrics', metricsRoutes);

// Error handler
app.use(errorHandler);

app.listen(env.port, () => {
  logger.info(`CRM Backend rodando na porta ${env.port}`);
});

module.exports = app;
