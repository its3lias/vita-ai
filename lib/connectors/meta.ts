import type { ConnectorImpl } from './types';

/**
 * Meta Marketing API.
 * Daily spend:  GET /v20.0/act_{AD_ACCOUNT_ID}/insights
 *   ?level=campaign&time_increment=1&fields=campaign_id,campaign_name,spend,impressions,clicks,actions,action_values
 *   &time_range={"since":"YYYY-MM-DD","until":"YYYY-MM-DD"}
 * Lead forms:   GET /v20.0/{FORM_ID}/leads  (store the Meta lead id on contacts.platform_lead_id)
 *
 * Writes "platform says" numbers into ad_spend_daily. Verified leads come from
 * contacts matched to the CRM, and verified revenue from payments matched to Stripe.
 */
export const metaConnector: ConnectorImpl = {
  id: 'meta',
  name: 'Meta Ads',
  writes: ['campaigns', 'ad_spend_daily', 'contacts'],
  async sync(orgId, since) {
    const token = process.env.META_ACCESS_TOKEN, account = process.env.META_AD_ACCOUNT_ID;
    if (!token || !account) throw new Error('META_ACCESS_TOKEN and META_AD_ACCOUNT_ID are required');
    // TODO: fetch insights for each day since `since`, upsert into ad_spend_daily keyed on (campaign_id, date).
    throw new Error(`Meta sync not implemented yet (org ${orgId}, since ${since.toISOString()})`);
  },
};
