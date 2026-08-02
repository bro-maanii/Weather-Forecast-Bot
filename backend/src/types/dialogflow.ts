/**
 * Minimal typings for the Dialogflow ES v2 fulfillment webhook contract.
 * Reference: https://cloud.google.com/dialogflow/es/docs/fulfillment-webhook
 *
 * Only the fields this service relies on are modelled — the real payloads
 * carry considerably more. This keeps the contract explicit and type-safe
 * without pretending to be an exhaustive mirror of the API.
 */

export interface DialogflowParameters {
  [key: string]: unknown;
}

export interface DialogflowContext {
  name: string;
  lifespanCount?: number;
  parameters?: DialogflowParameters;
}

export interface DialogflowIntent {
  name?: string;
  displayName?: string;
}

export interface DialogflowQueryResult {
  queryText?: string;
  parameters?: DialogflowParameters;
  intent?: DialogflowIntent;
  outputContexts?: DialogflowContext[];
  languageCode?: string;
}

/** Body Dialogflow POSTs to the fulfillment webhook. */
export interface WebhookRequest {
  responseId?: string;
  session?: string;
  queryResult: DialogflowQueryResult;
  originalDetectIntentRequest?: unknown;
}

/** A simple text message in Dialogflow's `fulfillmentMessages` format. */
export interface DialogflowTextMessage {
  text: { text: string[] };
}

/** Body the webhook returns to Dialogflow. */
export interface WebhookResponse {
  fulfillmentText?: string;
  fulfillmentMessages?: DialogflowTextMessage[];
  source?: string;
  outputContexts?: DialogflowContext[];
}
