import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { callAI } from '../services/OpenAIService';
import { logAIInteraction } from '../services/AILoggerService';
import { ProposalOutputSchema, ProposalRequestSchema } from '../schemas/ProposalSchema';
import db from '../db/database';
import { createError } from '../middleware/errorHandler';

// --- Prompt Engineering ---
function buildSystemPrompt(budgetLimitInr: number): string {
    return `
You are a senior sustainable procurement advisor for Rayeva, a B2B sustainable commerce platform in India.
Your task is to generate a realistic, detailed B2B procurement proposal in strict JSON format.

CRITICAL CONSTRAINT: The total_estimated_cost_inr in cost_breakdown MUST NOT EXCEED ₹${budgetLimitInr.toLocaleString('en-IN')}.
If it does, reduce quantities or select lower-priced sustainable alternatives.

Guidelines:
1. Select 3-8 sustainable products appropriate for the client's industry and needs.
2. All prices should be realistic INR values for sustainable/eco-friendly products in India.
3. estimated_shipping_inr should be 5-8% of product_cost_inr.
4. estimated_taxes_inr (GST) should be 12-18% of product_cost_inr.
5. total_estimated_cost_inr = product_cost_inr + estimated_shipping_inr + estimated_taxes_inr.
6. estimated_plastic_avoided_kg should be a realistic figure based on product quantities.
7. estimated_co2_avoided_kg: use 2.5kg CO2 per 1kg plastic avoided as an approximation.
8. local_sourcing_percentage: estimate what % of products can be sourced locally in India.
9. Impact positioning summary should be a compelling 2-3 sentence business case for sustainability.
10. Return ONLY valid JSON matching this exact schema. No markdown, no extra fields.

Required JSON structure:
{
  "proposal_title": "...",
  "product_mix": [
    {
      "product_name": "...",
      "category": "...",
      "sustainability_highlights": ["...", "..."],
      "quantity": number,
      "unit_price_inr": number,
      "total_price_inr": number,
      "rationale": "..."
    }
  ],
  "budget_allocation": {
    "total_budget_inr": number,
    "allocated_inr": number,
    "remaining_budget_inr": number,
    "allocation_percentage": number,
    "allocation_by_category": { "CategoryName": amountInINR }
  },
  "cost_breakdown": {
    "product_cost_inr": number,
    "estimated_shipping_inr": number,
    "estimated_taxes_inr": number,
    "total_estimated_cost_inr": number
  },
  "impact_positioning_summary": "...",
  "top_impact_metrics": {
    "estimated_plastic_avoided_kg": number,
    "estimated_co2_avoided_kg": number,
    "local_sourcing_percentage": number
  },
  "recommended_next_steps": ["...", "..."]
}
`.trim();
}

// --- Controller ---

/**
 * POST /api/proposals/generate
 */
export async function generateProposal(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    let prompt = '';
    let rawResponse = '';

    try {
        // 1. Validate request body
        const parsedBody = ProposalRequestSchema.safeParse(req.body);
        if (!parsedBody.success) {
            throw createError(
                `Validation failed: ${parsedBody.error.errors.map((e) => `${e.path.join('.')}: ${e.message}`).join(', ')}`,
                400
            );
        }
        const {
            clientName,
            budgetLimitInr,
            requirements,
            preferredCategories,
            sustainabilityFocus,
            deliveryTimeline,
        } = parsedBody.data;

        // 2. Build user prompt
        prompt = `Client Name: ${clientName}
Total Budget: ₹${budgetLimitInr.toLocaleString('en-IN')} INR
Business Requirements: ${requirements}
${preferredCategories?.length ? `Preferred Product Categories: ${preferredCategories.join(', ')}` : ''}
${sustainabilityFocus ? `Sustainability Priority: ${sustainabilityFocus}` : ''}
${deliveryTimeline ? `Delivery Timeline: ${deliveryTimeline}` : ''}

Generate a comprehensive B2B sustainable procurement proposal for this client.
The proposal must stay within the budget of ₹${budgetLimitInr.toLocaleString('en-IN')}.`;

        // 3. Call AI service
        const systemPrompt = buildSystemPrompt(budgetLimitInr);
        const aiResult = await callAI({ systemPrompt, userPrompt: prompt });
        rawResponse = aiResult.content;

        // 4. Validate AI response with Zod
        let parsedAIOutput;
        try {
            parsedAIOutput = ProposalOutputSchema.parse(JSON.parse(rawResponse));
        } catch (zodErr) {
            const errorMsg =
                zodErr instanceof ZodError
                    ? zodErr.errors.map((e) => `${e.path.join('.')}: ${e.message}`).join(', ')
                    : 'Invalid AI response structure';
            await logAIInteraction({
                module: 'module2_proposal',
                prompt,
                rawResponse,
                tokensUsed: aiResult.tokensUsed,
                latencyMs: aiResult.latencyMs,
                status: 'error',
                errorMessage: errorMsg,
            });
            throw createError(`AI response validation failed: ${errorMsg}`, 502);
        }

        // 5. Business logic: enforce budget server-side
        const totalCost = parsedAIOutput.cost_breakdown.total_estimated_cost_inr;
        if (totalCost > budgetLimitInr) {
            await logAIInteraction({
                module: 'module2_proposal',
                prompt,
                rawResponse,
                tokensUsed: aiResult.tokensUsed,
                latencyMs: aiResult.latencyMs,
                status: 'error',
                errorMessage: `Budget exceeded: ₹${totalCost} > limit ₹${budgetLimitInr}`,
            });
            throw createError(
                `AI generated a proposal (₹${totalCost.toLocaleString('en-IN')}) that exceeds the budget (₹${budgetLimitInr.toLocaleString('en-IN')}). Please try again.`,
                502
            );
        }

        // 6. Log success
        await logAIInteraction({
            module: 'module2_proposal',
            prompt,
            rawResponse,
            tokensUsed: aiResult.tokensUsed,
            latencyMs: aiResult.latencyMs,
            status: 'success',
        });

        // 7. Store result in database
        const insertResult = await db.execute({
            sql: `INSERT INTO proposals (client_name, budget_limit, requirements, product_mix, budget_allocation, cost_breakdown, impact_summary, total_estimated_cost)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            args: [
                clientName,
                budgetLimitInr,
                requirements,
                JSON.stringify(parsedAIOutput.product_mix),
                JSON.stringify(parsedAIOutput.budget_allocation),
                JSON.stringify(parsedAIOutput.cost_breakdown),
                parsedAIOutput.impact_positioning_summary,
                totalCost,
            ],
        });

        const newId = Number(insertResult.lastInsertRowid ?? 0);
        const savedRow = await db.execute({ sql: 'SELECT * FROM proposals WHERE id = ?', args: [newId] });

        res.status(201).json({
            success: true,
            message: 'B2B proposal generated and stored successfully.',
            data: {
                proposal: savedRow.rows[0],
                ai_output: parsedAIOutput,
                meta: {
                    tokens_used: aiResult.tokensUsed,
                    latency_ms: aiResult.latencyMs,
                    budget_utilization_percent: ((totalCost / budgetLimitInr) * 100).toFixed(1),
                },
            },
        });
    } catch (err) {
        next(err);
    }
}

/**
 * GET /api/proposals
 */
export async function getAllProposals(
    _req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const result = await db.execute('SELECT * FROM proposals ORDER BY created_at DESC');
        res.json({ success: true, count: result.rows.length, data: result.rows });
    } catch (err) {
        next(err);
    }
}

/**
 * GET /api/proposals/:id
 */
export async function getProposalById(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const result = await db.execute({ sql: 'SELECT * FROM proposals WHERE id = ?', args: [req.params.id] });
        if (!result.rows[0]) {
            throw createError(`Proposal with id ${req.params.id} not found.`, 404);
        }
        res.json({ success: true, data: result.rows[0] });
    } catch (err) {
        next(err);
    }
}
