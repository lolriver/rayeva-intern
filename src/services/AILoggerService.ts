import db from '../db/database';

export type AIModule = 'module1_category' | 'module2_proposal' | 'module3_impact' | 'module4_whatsapp';
export type LogStatus = 'success' | 'error';

export interface LogEntry {
    module: AIModule;
    prompt: string;
    rawResponse: string;
    tokensUsed?: number;
    latencyMs?: number;
    status?: LogStatus;
    errorMessage?: string;
}

/**
 * Saves an AI prompt/response pair to the ai_logs table.
 * Called by every controller after every AI interaction.
 */
export async function logAIInteraction(entry: LogEntry): Promise<void> {
    try {
        await db.execute({
            sql: `INSERT INTO ai_logs (module, prompt, raw_response, tokens_used, latency_ms, status, error_message)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
            args: [
                entry.module,
                entry.prompt,
                entry.rawResponse,
                entry.tokensUsed ?? null,
                entry.latencyMs ?? null,
                entry.status ?? 'success',
                entry.errorMessage ?? null,
            ],
        });
    } catch (err) {
        // Logging should never crash the main application
        console.error('⚠️  Failed to write AI log entry:', err);
    }
}
