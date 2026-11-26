import type { ConnectorImpl } from './types';

/**
 * Stripe. Source of truth for cash.
 * GET https://api.stripe.com/v1/charges?created[gte]={unix}&limit=100  (paginate with starting_after)
 * Match each charge to a contact by customer email, then to the open deal.
 * Refunds: GET /v1/refunds, written as negative payments.
 */
export const stripeConnector: ConnectorImpl = {
  id: 'stripe',
  name: 'Stripe',
  writes: ['payments'],
  async sync(orgId, since) {
    if (!process.env.STRIPE_SECRET_KEY) throw new Error('STRIPE_SECRET_KEY is required');
    // TODO: page through charges since `since`, upsert into payments keyed on stripe_charge_id.
    throw new Error(`Stripe sync not implemented yet (org ${orgId}, since ${since.toISOString()})`);
  },
};
