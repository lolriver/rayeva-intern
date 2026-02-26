import { Router, Request, Response, NextFunction } from 'express';
import db from '../db/database';

const router = Router();

/**
 * GET /api/logs
 * Returns recent AI interaction logs for auditing.
 * Supports filtering by module and status.
 */
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { module, status, limit = '50' } = req.query;
        const limitNum = Math.min(parseInt(limit as string, 10) || 50, 500);

        // Build query dynamically based on optional filters
        const conditions: string[] = [];
        const args: (string | number)[] = [];

        if (module) {
            conditions.push('module = ?');
            args.push(module as string);
        }
        if (status) {
            conditions.push('status = ?');
            args.push(status as string);
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
        const sql = `SELECT * FROM ai_logs ${whereClause} ORDER BY created_at DESC LIMIT ?`;
        args.push(limitNum);

        const result = await db.execute({ sql, args });
        res.json({ success: true, count: result.rows.length, data: result.rows });
    } catch (err) {
        next(err);
    }
});

export default router;
