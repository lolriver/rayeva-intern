import { Request, Response, NextFunction } from 'express';

export interface ApiError extends Error {
    statusCode?: number;
}

/**
 * Global Express error handler.
 * Catches all errors thrown by route handlers.
 */
export function errorHandler(
    err: ApiError,
    _req: Request,
    res: Response,
    _next: NextFunction
): void {
    const statusCode = err.statusCode ?? 500;
    const message = err.message || 'An unexpected internal server error occurred.';

    console.error(`[Error] ${statusCode} - ${message}`);
    if (statusCode === 500) {
        console.error(err.stack);
    }

    res.status(statusCode).json({
        success: false,
        error: message,
    });
}

/**
 * Creates a standardized API error with a custom status code.
 */
export function createError(message: string, statusCode: number): ApiError {
    const err: ApiError = new Error(message);
    err.statusCode = statusCode;
    return err;
}
