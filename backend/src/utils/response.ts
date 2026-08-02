import { WebhookResponse } from '../types/dialogflow';

const SOURCE = 'weather-forecast-bot-webhook';

/**
 * Build a Dialogflow-compatible webhook response from plain text.
 * Sets both `fulfillmentText` (legacy/simple clients) and `fulfillmentMessages`
 * (used by the Dialogflow console + most integrations) so the reply renders
 * reliably in the chat interface.
 */
export function textResponse(text: string): WebhookResponse {
  return {
    fulfillmentText: text,
    fulfillmentMessages: [{ text: { text: [text] } }],
    source: SOURCE,
  };
}
