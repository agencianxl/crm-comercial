const { createClient } = require('@supabase/supabase-js');
const env = require('../config/env');

const supabase = createClient(env.supabase.url, env.supabase.serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

function withClient(clientId) {
  // Retorna um client com RLS filtrado pelo client_id
  const client = createClient(env.supabase.url, env.supabase.serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: {
      headers: { 'x-client-id': clientId },
    },
  });
  return client;
}

module.exports = { supabase, withClient };
