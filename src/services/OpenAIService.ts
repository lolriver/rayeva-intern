import OpenAI from 'openai';

if (!process.env.OPENAI_API_KEY) {
    throw new Error('OPENAI_API_KEY environment variable is not set. Please check your .env file.');
}

// Supports OpenRouter and other OpenAI-compatible providers via OPENAI_BASE_URL
const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    baseURL: process.env.OPENAI_BASE_URL, // e.g. https://openrouter.ai/api/v1
});

const DEFAULT_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';

export interface AICallOptions {
    systemPrompt: string;
    userPrompt: string;
    model?: string;
}

export interface AICallResult {
    content: string;
    tokensUsed: number;
    latencyMs: number;
}

/**
 * Core AI calling service.
 * Sends a structured request to OpenAI and returns the raw content string.
 * Enforces JSON response format.
 *
 * Separation of Concerns: This service ONLY handles the AI call.
 * JSON parsing, validation (Zod), and business logic live in the controllers.
 */
export async function callAI(options: AICallOptions): Promise<AICallResult> {
    const { systemPrompt, userPrompt, model = DEFAULT_MODEL } = options;
    const startTime = Date.now();

    const completion = await openai.chat.completions.create({
        model,
        response_format: { type: 'json_object' },
        messages: [
            {
                role: 'system',
                content: systemPrompt,
            },
            {
                role: 'user',
                content: userPrompt,
            },
        ],
        temperature: 0.3, // Low temperature for consistent, structured outputs
    });

    const latencyMs = Date.now() - startTime;
    const content = completion.choices[0]?.message?.content ?? '';
    const tokensUsed = completion.usage?.total_tokens ?? 0;

    if (!content) {
        throw new Error('OpenAI returned an empty response.');
    }

    return { content, tokensUsed, latencyMs };
}

export default openai;
