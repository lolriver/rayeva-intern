import { z } from 'zod';

/**
 * Predefined categories Rayeva supports.
 * Enum ensures the AI only picks from valid business categories.
 */
export const PRODUCT_CATEGORIES = [
    'Food & Beverage',
    'Personal Care & Hygiene',
    'Home & Cleaning',
    'Office & Stationery',
    'Packaging & Bags',
    'Fashion & Apparel',
    'Gifting & Lifestyle',
    'Garden & Outdoors',
    'Kids & Baby',
    'Pet Care',
] as const;

export const SUSTAINABILITY_FILTERS = [
    'plastic-free',
    'compostable',
    'vegan',
    'recycled',
    'organic',
    'biodegradable',
    'fair-trade',
    'zero-waste',
    'carbon-neutral',
    'locally-sourced',
    'upcycled',
    'refillable',
] as const;

/**
 * Zod schema for Module 1 output - strictly typed and validated.
 */
export const CategoryOutputSchema = z.object({
    primary_category: z.enum(PRODUCT_CATEGORIES),
    sub_category: z.string().min(1).describe('A more specific niche within the primary category'),
    seo_tags: z
        .array(z.string())
        .min(5)
        .max(10)
        .describe('5-10 SEO-optimized keyword tags for this product'),
    sustainability_filters: z
        .array(z.enum(SUSTAINABILITY_FILTERS))
        .describe('Applicable sustainability properties for this product'),
    confidence_score: z
        .number()
        .min(0)
        .max(1)
        .describe('AI confidence in categorization from 0.0 to 1.0'),
    reasoning: z.string().describe('Brief explanation of why this category was chosen'),
});

export type CategoryOutput = z.infer<typeof CategoryOutputSchema>;

/**
 * Zod schema for the API request body.
 */
export const CategoryRequestSchema = z.object({
    productName: z.string().min(2, 'Product name must be at least 2 characters'),
    description: z.string().min(10, 'Description must be at least 10 characters'),
    materials: z.string().optional().describe('Comma-separated list of materials/ingredients'),
    brand: z.string().optional(),
});

export type CategoryRequest = z.infer<typeof CategoryRequestSchema>;
