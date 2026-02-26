import { z } from 'zod';

/**
 * Zod schemas for Module 2: AI B2B Proposal Generator.
 */

const ProductLineItemSchema = z.object({
    product_name: z.string(),
    category: z.string(),
    sustainability_highlights: z.array(z.string()),
    quantity: z.number().int().positive(),
    unit_price_inr: z.number().positive(),
    total_price_inr: z.number().positive(),
    rationale: z.string().describe('Why this product was selected for this client'),
});

const BudgetAllocationSchema = z.object({
    total_budget_inr: z.number().positive(),
    allocated_inr: z.number().positive(),
    remaining_budget_inr: z.number().nonnegative(),
    allocation_percentage: z.number().min(0).max(100),
    allocation_by_category: z.record(z.string(), z.number()).describe('INR split by category'),
});

const CostBreakdownSchema = z.object({
    product_cost_inr: z.number(),
    estimated_shipping_inr: z.number(),
    estimated_taxes_inr: z.number(),
    total_estimated_cost_inr: z.number(),
});

/**
 * Full proposal output schema.
 */
export const ProposalOutputSchema = z.object({
    proposal_title: z.string(),
    product_mix: z.array(ProductLineItemSchema).min(1).max(10),
    budget_allocation: BudgetAllocationSchema,
    cost_breakdown: CostBreakdownSchema,
    impact_positioning_summary: z
        .string()
        .describe(
            'A compelling paragraph summarizing the sustainability impact and B2B value proposition'
        ),
    top_impact_metrics: z.object({
        estimated_plastic_avoided_kg: z.number().nonnegative(),
        estimated_co2_avoided_kg: z.number().nonnegative(),
        local_sourcing_percentage: z.number().min(0).max(100),
    }),
    recommended_next_steps: z.array(z.string()),
});

export type ProposalOutput = z.infer<typeof ProposalOutputSchema>;

/**
 * Request body schema for proposal generation.
 */
export const ProposalRequestSchema = z.object({
    clientName: z.string().min(2, 'Client name is required'),
    budgetLimitInr: z
        .number()
        .positive('Budget must be a positive number')
        .max(10_000_000, 'Budget exceeds maximum supported limit'),
    requirements: z
        .string()
        .min(20, 'Please describe requirements in at least 20 characters'),
    preferredCategories: z
        .array(z.string())
        .optional()
        .describe('Optional list of product categories to prioritize'),
    sustainabilityFocus: z
        .string()
        .optional()
        .describe('e.g. plastic-free, vegan, zero-waste'),
    deliveryTimeline: z
        .string()
        .optional()
        .describe('e.g. "within 2 weeks", "end of quarter"'),
});

export type ProposalRequest = z.infer<typeof ProposalRequestSchema>;
