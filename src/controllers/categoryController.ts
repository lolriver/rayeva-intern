import { Request, Response, NextFunction } from 'express';
import { ZodError } from 'zod';
import { callAI } from '../services/OpenAIService';
import { logAIInteraction } from '../services/AILoggerService';
import {
    CategoryOutputSchema,
    CategoryRequestSchema,
    PRODUCT_CATEGORIES,
    SUSTAINABILITY_FILTERS,
} from '../schemas/CategorySchema';
import db from '../db/database';
import { createError } from '../middleware/errorHandler';

// --- Prompt Engineering ---
const SYSTEM_PROMPT = `
You are an expert product catalog assistant for Rayeva, a sustainable commerce B2B platform.
Your task is to analyze a product and return a STRICT JSON object that categorizes it.

You MUST choose the primary_category from ONLY these options:
${PRODUCT_CATEGORIES.map((c) => `- "${c}"`).join('\n')}

You MUST choose sustainability_filters ONLY from this predefined list:
${SUSTAINABILITY_FILTERS.map((f) => `- "${f}"`).join('\n')}

Rules:
1. seo_tags must be between 5 and 10 items. Focus on B2B, sustainable commerce keywords.
2. sub_category should be a specific niche (e.g., "Bamboo Toothbrushes" within "Personal Care & Hygiene")
3. confidence_score ranges from 0.0 to 1.0 based on how clear the categorization is.
4. reasoning should be 1-2 sentences explaining your primary category choice.
5. Return ONLY valid JSON. No markdown formatting, no explanation outside the JSON.

Output format:
{
  "primary_category": "<one of the allowed categories>",
  "sub_category": "<specific niche>",
  "seo_tags": ["tag1", "tag2", ...],
  "sustainability_filters": ["filter1", "filter2", ...],
  "confidence_score": 0.0 to 1.0,
  "reasoning": "<explanation>"
}
`.trim();

// --- Controller ---

/**
 * POST /api/products/categorize
 */
export async function categorizeProduct(
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    let prompt = '';
    let rawResponse = '';

    try {
        // 1. Validate request body
        const parsedBody = CategoryRequestSchema.safeParse(req.body);
        if (!parsedBody.success) {
            throw createError(
                `Validation failed: ${parsedBody.error.errors.map((e) => `${e.path.join('.')}: ${e.message}`).join(', ')}`,
                400
            );
        }
        const { productName, description, materials, brand } = parsedBody.data;

        // 2. Build the user prompt
        prompt = `Product Name: ${productName}
Description: ${description}
${materials ? `Materials/Ingredients: ${materials}` : ''}
${brand ? `Brand: ${brand}` : ''}

Please categorize this product following the JSON format specified.`;

        // 3. Call AI service
        const aiResult = await callAI({ systemPrompt: SYSTEM_PROMPT, userPrompt: prompt });
        rawResponse = aiResult.content;

        // 4. Validate AI response with Zod
        let parsedAIOutput;
        try {
            parsedAIOutput = CategoryOutputSchema.parse(JSON.parse(rawResponse));
        } catch (zodErr) {
            const errorMsg =
                zodErr instanceof ZodError
                    ? zodErr.errors.map((e) => `${e.path.join('.')}: ${e.message}`).join(', ')
                    : 'Invalid AI response structure';
            await logAIInteraction({
                module: 'module1_category',
                prompt,
                rawResponse,
                tokensUsed: aiResult.tokensUsed,
                latencyMs: aiResult.latencyMs,
                status: 'error',
                errorMessage: errorMsg,
            });
            throw createError(`AI response validation failed: ${errorMsg}`, 502);
        }

        // 5. Log the successful AI interaction
        await logAIInteraction({
            module: 'module1_category',
            prompt,
            rawResponse,
            tokensUsed: aiResult.tokensUsed,
            latencyMs: aiResult.latencyMs,
            status: 'success',
        });

        // 6. Store result in database
        const insertResult = await db.execute({
            sql: `INSERT INTO products (name, description, materials, category, sub_category, seo_tags, sustainability_filters)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
            args: [
                productName,
                description,
                materials ?? null,
                parsedAIOutput.primary_category,
                parsedAIOutput.sub_category,
                JSON.stringify(parsedAIOutput.seo_tags),
                JSON.stringify(parsedAIOutput.sustainability_filters),
            ],
        });

        const newId = Number(insertResult.lastInsertRowid ?? 0);
        const savedRow = await db.execute({ sql: 'SELECT * FROM products WHERE id = ?', args: [newId] });

        res.status(201).json({
            success: true,
            message: 'Product categorized and stored successfully.',
            data: {
                product: savedRow.rows[0],
                ai_output: parsedAIOutput,
                meta: {
                    tokens_used: aiResult.tokensUsed,
                    latency_ms: aiResult.latencyMs,
                },
            },
        });
    } catch (err) {
        next(err);
    }
}

/**
 * GET /api/products
 */
export async function getAllProducts(
    _req: Request,
    res: Response,
    next: NextFunction
): Promise<void> {
    try {
        const result = await db.execute('SELECT * FROM products ORDER BY created_at DESC');
        res.json({ success: true, count: result.rows.length, data: result.rows });
    } catch (err) {
        next(err);
    }
}
