import { Router } from 'express';
import { generateProposal, getAllProposals, getProposalById } from '../controllers/proposalController';

const router = Router();

/**
 * POST /api/proposals/generate
 * Body: { clientName, budgetLimitInr, requirements, preferredCategories?, sustainabilityFocus?, deliveryTimeline? }
 */
router.post('/generate', generateProposal);

/**
 * GET /api/proposals
 * Returns all proposals stored in the DB.
 */
router.get('/', getAllProposals);

/**
 * GET /api/proposals/:id
 * Returns a single proposal by ID.
 */
router.get('/:id', getProposalById);

export default router;
