import { Router } from 'express';
import healthRoute from './health.route';
import webhookRoute from './webhook.route';
import weatherRoute from './weather.route';

/** Aggregates feature routers under their base paths. */
const router = Router();

router.use('/health', healthRoute);
router.use('/webhook', webhookRoute); // Dialogflow fulfillment (unchanged)
router.use('/api/weather', weatherRoute); // REST API for the web frontend

export default router;
