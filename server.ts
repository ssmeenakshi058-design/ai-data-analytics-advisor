import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import analyzeHandler from './api/analyze.ts';
import healthHandler from './api/health.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '512kb' }));

  // Mount the exact same serverless handlers used on Vercel
  app.all('/api/health', (req: Request, res: Response) => {
    healthHandler(req, res);
  });

  app.all('/api/analyze', async (req: Request, res: Response) => {
    await analyzeHandler(req, res);
  });

  // Handle oversized Express JSON payloads cleanly
  app.use((err: unknown, _req: Request, res: Response, next: express.NextFunction) => {
    const typedErr = err as { status?: number; type?: string; message?: string };
    if (typedErr?.type === 'entity.too.large' || typedErr?.status === 413) {
      res.status(413).json({
        error: 'Dataset profile payload exceeds the 512 KB API request limit.',
        code: 'PAYLOAD_TOO_LARGE',
      });
      return;
    }
    if (typedErr?.type === 'entity.parse.failed') {
      res.status(400).json({
        error: 'Request body must be valid JSON.',
        code: 'INVALID_JSON',
      });
      return;
    }
    next(err);
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get(/.*/, (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AI-Powered Data Analytics Advisor server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
