import { Router } from 'express';
import {
  getCurrentWeatherHandler,
  getForecastHandler,
} from '../controllers/weather.controller';

/**
 * REST weather API, consumed by the Next.js frontend.
 * Mounted at /api/weather (see routes/index.ts).
 */
const router = Router();

router.get('/current', getCurrentWeatherHandler);
router.get('/forecast', getForecastHandler);

export default router;
