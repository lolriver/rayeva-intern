import 'dotenv/config';
import express from 'express';
import path from 'path';
import { initializeDatabase } from './db/database';
import productRoutes from './routes/productRoutes';
import proposalRoutes from './routes/proposalRoutes';
import logRoutes from './routes/logRoutes';
import { errorHandler } from './middleware/errorHandler';

const app = express();
const PORT = process.env.PORT || 3000;

// --- Middleware ---
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// --- Serve Frontend Dashboard ---
app.use(express.static(path.join(__dirname, '..', 'public')));

// --- Health Check ---
app.get('/health', (_req, res) => {
    res.json({
        status: 'ok',
        service: 'Rayeva AI Modules',
        version: '1.0.0',
        timestamp: new Date().toISOString(),
        modules: [
            'Module 1: AI Auto-Category & Tag Generator → POST /api/products/categorize',
            'Module 2: AI B2B Proposal Generator       → POST /api/proposals/generate',
        ],
    });
});

// --- Routes ---
app.use('/api/products', productRoutes);
app.use('/api/proposals', proposalRoutes);
app.use('/api/logs', logRoutes);

// --- 404 handler ---
app.use((_req, res) => {
    res.status(404).json({ success: false, error: 'Route not found.' });
});

// --- Global Error Handler (must be last) ---
app.use(errorHandler);

// --- Start Server ---
async function main() {
    try {
        // Initialize DB schema before starting server
        initializeDatabase();
        app.listen(PORT, () => {
            console.log(`\n🌿 Rayeva AI Modules server running at http://localhost:${PORT}`);
            console.log(`   Health:    http://localhost:${PORT}/health`);
            console.log(`   Module 1:  POST http://localhost:${PORT}/api/products/categorize`);
            console.log(`   Module 2:  POST http://localhost:${PORT}/api/proposals/generate`);
            console.log(`   AI Logs:   GET  http://localhost:${PORT}/api/logs\n`);
        });
    } catch (err) {
        console.error('❌ Failed to start server:', err);
        process.exit(1);
    }
}

main();
