import { Router } from 'express';
import { handleHealth } from '../controllers/health.controller';

const router = Router();

// GET /health
router.get('/', handleHealth);

export default router;
