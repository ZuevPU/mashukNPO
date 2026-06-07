import { Router } from 'express';
import {
  getDiagnosticBlocks,
  getDiagnosticProgress,
  saveDiagnosticAnswer,
  getDiagnosticResults,
} from '../controllers/diagnostics.controller.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

router.use(authMiddleware);

router.get('/blocks', getDiagnosticBlocks);
router.get('/progress', getDiagnosticProgress);
router.post('/answer', saveDiagnosticAnswer);
router.get('/results', getDiagnosticResults);

export default router;