const { supabase } = require('../utils/supabaseClient');
const logger = require('../utils/logger');

async function saveAnalysis(leadId, clientId, messageId, analysisData) {
  const { data, error } = await supabase
    .from('lead_analysis')
    .insert({
      lead_id: leadId,
      client_id: clientId,
      message_id: messageId,
      intent: analysisData.intent,
      product_interest: analysisData.product_interest,
      urgency: analysisData.urgency,
      sentiment: analysisData.sentiment,
      objections: analysisData.objections || [],
      summary: analysisData.summary,
      raw_response: analysisData.raw_response,
      tokens_used: analysisData.tokens_used || 0,
    })
    .select()
    .single();

  if (error) throw error;

  logger.info('Análise salva', { leadId, intent: analysisData.intent, urgency: analysisData.urgency });
  return data;
}

async function getLatestAnalysis(leadId) {
  const { data } = await supabase
    .from('lead_analysis')
    .select('*')
    .eq('lead_id', leadId)
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  return data;
}

async function getAnalysisHistory(leadId) {
  const { data, error } = await supabase
    .from('lead_analysis')
    .select('*')
    .eq('lead_id', leadId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

module.exports = { saveAnalysis, getLatestAnalysis, getAnalysisHistory };
