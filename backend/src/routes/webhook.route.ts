import { Router } from 'express';
import { handleWebhook } from '../controllers/webhook.controller';

const router = Router();

// POST /webhook  (Dialogflow fulfillment target)
router.post('/', handleWebhook);

export default router;
