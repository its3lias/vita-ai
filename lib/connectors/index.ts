import type { ConnectorImpl } from './types';
import { metaConnector } from './meta';
import { stripeConnector } from './stripe';

/**
 * Build order that gets real numbers on screen fastest:
 * 1. Stripe (cash)  2. Meta (spend)  3. GHL or Calendly (appointments + show/no-show)
 * 4. Close (dials)  5. Instantly (cold email)  6. Fathom (call notes)
 */
export const CONNECTORS: ConnectorImpl[] = [stripeConnector, metaConnector];
export const connectorById = (id: string) => CONNECTORS.find(c => c.id === id);
