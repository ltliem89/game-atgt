import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const ROOT_DIR = process.cwd();
const PUBLIC_ASSETS_DIR = path.resolve(ROOT_DIR, 'public', 'assets');
const DIST_DIR = path.resolve(ROOT_DIR, 'dist');
const DIST_ASSETS_DIR = path.resolve(DIST_DIR, 'assets');
const TMP_UPLOAD_DIR = path.resolve(ROOT_DIR, '.tmp_map2_uploads');

const OFFICIAL_GLB_NAME = 'map2_official.glb';
const OFFICIAL_META_NAME = 'map2_official.meta.json';
const MAX_GLB_BYTES = 150 * 1024 * 1024;
const MAX_CHUNKS = 200;

interface OfficialMeta {
  name: string;
  size: number;
  updatedAt: number;
}

function resolveConfined(baseDir: string, ...segments: string[]): string {
  const resolved = path.resolve(baseDir, ...segments);
  const baseWithSep = baseDir.endsWith(path.sep) ? baseDir : `${baseDir}${path.sep}`;
  if (resolved !== baseDir && !resolved.startsWith(baseWithSep)) {
    throw new Error('Invalid path outside confined directory');
  }
  return resolved;
}

function verifyDevMutationRequest(req: Request, res: Response, next: NextFunction): void {
  if (IS_PROD) {
    res.status(403).json({ error: 'Official model upload is disabled in production' });
    return;
  }
  if (req.get('x-requested-with') !== 'fetch') {
    res.status(403).json({ error: 'Missing required request header' });
    return;
  }
  const origin = req.get('origin');
  const host = req.get('x-forwarded-host') || req.get('host');
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host) {
        res.status(403).json({ error: 'Origin mismatch' });
        return;
      }
    } catch {
      res.status(403).json({ error: 'Invalid origin' });
      return;
    }
  }
  next();
}

function sanitizeDisplayFileName(rawName: unknown): string {
  const base = path.basename(typeof rawName === 'string' ? rawName.trim() : '');
  const cleaned = base.replace(/[\r\n\0<>:"/\\|?*]/g, '_').slice(0, 120);
  return cleaned || 'map2_official.glb';
}

function isValidUploadId(id: unknown): id is string {
  return typeof id === 'string' && /^[a-zA-Z0-9_-]{8,40}$/.test(id);
}

function isValidGlbHeader(buf: Buffer): boolean {
  if (buf.length >= 4 && buf[0] === 0x67 && buf[1] === 0x6c && buf[2] === 0x54 && buf[3] === 0x46) {
    return true; // Binary glTF ("glTF")
  }
  const prefix = buf.subarray(0, Math.min(buf.length, 64)).toString('utf8').trimStart();
  return prefix.startsWith('{'); // ASCII .gltf JSON
}

async function readOfficialGlbInfo(): Promise<{
  exists: boolean;
  glbPath: string;
  meta: OfficialMeta | null;
}> {
  const candidateDirs = IS_PROD ? [DIST_ASSETS_DIR, PUBLIC_ASSETS_DIR] : [PUBLIC_ASSETS_DIR];
  for (const dir of candidateDirs) {
    const glbPath = resolveConfined(dir, OFFICIAL_GLB_NAME);
    const metaPath = resolveConfined(dir, OFFICIAL_META_NAME);
    if (fs.existsSync(glbPath)) {
      const stat = await fsp.stat(glbPath);
      let meta: OfficialMeta | null = null;
      if (fs.existsSync(metaPath)) {
        try {
          const parsed = JSON.parse(await fsp.readFile(metaPath, 'utf8')) as Partial<OfficialMeta>;
          meta = {
            name: sanitizeDisplayFileName(parsed.name),
            size: typeof parsed.size === 'number' ? parsed.size : stat.size,
            updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : stat.mtimeMs,
          };
        } catch {
          meta = null;
        }
      }
      if (!meta) {
        meta = { name: OFFICIAL_GLB_NAME, size: stat.size, updatedAt: stat.mtimeMs };
      }
      return { exists: true, glbPath, meta };
    }
  }
  return {
    exists: false,
    glbPath: resolveConfined(PUBLIC_ASSETS_DIR, OFFICIAL_GLB_NAME),
    meta: null,
  };
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);

  app.get('/api/map2-glb/meta', async (_req, res) => {
    try {
      const info = await readOfficialGlbInfo();
      res.json({
        exists: info.exists,
        name: info.meta?.name ?? null,
        size: info.meta?.size ?? null,
        updatedAt: info.meta?.updatedAt ?? null,
        url: info.exists ? `/assets/${OFFICIAL_GLB_NAME}` : null,
        canSaveOfficial: !IS_PROD,
      });
    } catch {
      res.status(500).json({ error: 'Failed to inspect official Map 2 model' });
    }
  });

  // Always serve the official GLB straight from disk without stale middleware caching
  app.get(`/assets/${OFFICIAL_GLB_NAME}`, async (_req, res, next) => {
    try {
      const info = await readOfficialGlbInfo();
      if (!info.exists) {
        next();
        return;
      }
      res.setHeader('Content-Type', 'model/gltf-binary');
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(info.glbPath);
    } catch {
      next();
    }
  });

  app.post(
    '/api/map2-glb/chunk',
    verifyDevMutationRequest,
    express.raw({ type: 'application/octet-stream', limit: '4mb' }),
    async (req, res) => {
      try {
        const uploadId = req.get('x-upload-id');
        const chunkIndexRaw = req.get('x-chunk-index');
        const chunkIndex = Number(chunkIndexRaw);
        if (
          !isValidUploadId(uploadId) ||
          !Number.isInteger(chunkIndex) ||
          chunkIndex < 0 ||
          chunkIndex >= MAX_CHUNKS
        ) {
          res.status(400).json({ error: 'Invalid upload metadata' });
          return;
        }
        const chunk = req.body;
        if (!Buffer.isBuffer(chunk) || chunk.length === 0) {
          res.status(400).json({ error: 'Empty chunk payload' });
          return;
        }
        if (chunkIndex === 0 && !isValidGlbHeader(chunk)) {
          res.status(400).json({ error: 'File is not a valid .glb or .gltf model' });
          return;
        }

        const uploadDir = resolveConfined(TMP_UPLOAD_DIR, uploadId);
        await fsp.mkdir(uploadDir, { recursive: true });

        // Enforce aggregate size limit across all chunks in this upload
        const existingFiles = await fsp.readdir(uploadDir);
        let accumulated = chunk.length;
        for (const f of existingFiles) {
          if (f === `part_${chunkIndex}`) continue;
          const st = await fsp.stat(resolveConfined(uploadDir, f));
          accumulated += st.size;
        }
        if (accumulated > MAX_GLB_BYTES) {
          await fsp.rm(uploadDir, { recursive: true, force: true });
          res.status(413).json({ error: 'Model exceeds maximum allowed size' });
          return;
        }

        const chunkPath = resolveConfined(uploadDir, `part_${chunkIndex}`);
        await fsp.writeFile(chunkPath, chunk);
        res.json({ ok: true, chunkIndex, bytes: chunk.length });
      } catch {
        res.status(500).json({ error: 'Failed to store chunk' });
      }
    },
  );

  app.post(
    '/api/map2-glb/commit',
    verifyDevMutationRequest,
    express.json({ limit: '16kb' }),
    async (req, res) => {
      try {
        const body = req.body as { uploadId?: unknown; totalChunks?: unknown; fileName?: unknown };
        const totalChunks = Number(body.totalChunks);
        if (
          !isValidUploadId(body.uploadId) ||
          !Number.isInteger(totalChunks) ||
          totalChunks < 1 ||
          totalChunks > MAX_CHUNKS
        ) {
          res.status(400).json({ error: 'Invalid commit parameters' });
          return;
        }

        const uploadDir = resolveConfined(TMP_UPLOAD_DIR, body.uploadId);
        if (!fs.existsSync(uploadDir)) {
          res.status(404).json({ error: 'Upload session not found' });
          return;
        }

        await fsp.mkdir(PUBLIC_ASSETS_DIR, { recursive: true });
        const stageName = `.${OFFICIAL_GLB_NAME}.${crypto.randomBytes(6).toString('hex')}.tmp`;
        const stagePath = resolveConfined(PUBLIC_ASSETS_DIR, stageName);
        const targetPath = resolveConfined(PUBLIC_ASSETS_DIR, OFFICIAL_GLB_NAME);
        const metaPath = resolveConfined(PUBLIC_ASSETS_DIR, OFFICIAL_META_NAME);

        let totalSize = 0;
        const outHandle = await fsp.open(stagePath, 'w');
        try {
          for (let i = 0; i < totalChunks; i++) {
            const partPath = resolveConfined(uploadDir, `part_${i}`);
            if (!fs.existsSync(partPath)) {
              throw new Error(`Missing chunk ${i}`);
            }
            const partBuf = await fsp.readFile(partPath);
            if (i === 0 && !isValidGlbHeader(partBuf)) {
              throw new Error('Invalid GLB header');
            }
            totalSize += partBuf.length;
            if (totalSize > MAX_GLB_BYTES) {
              throw new Error('File exceeds maximum allowed size');
            }
            await outHandle.write(partBuf);
          }
        } finally {
          await outHandle.close();
        }

        await fsp.rename(stagePath, targetPath);
        const meta: OfficialMeta = {
          name: sanitizeDisplayFileName(body.fileName),
          size: totalSize,
          updatedAt: Date.now(),
        };
        await fsp.writeFile(metaPath, JSON.stringify(meta, null, 2), 'utf8');
        await fsp.rm(uploadDir, { recursive: true, force: true });

        res.json({
          ok: true,
          url: `/assets/${OFFICIAL_GLB_NAME}`,
          name: meta.name,
          size: meta.size,
          updatedAt: meta.updatedAt,
        });
      } catch {
        res.status(500).json({ error: 'Failed to finalize official Map 2 model' });
      }
    },
  );

  app.delete('/api/map2-glb', verifyDevMutationRequest, async (_req, res) => {
    try {
      const targetPath = resolveConfined(PUBLIC_ASSETS_DIR, OFFICIAL_GLB_NAME);
      const metaPath = resolveConfined(PUBLIC_ASSETS_DIR, OFFICIAL_META_NAME);
      if (fs.existsSync(targetPath)) await fsp.unlink(targetPath);
      if (fs.existsSync(metaPath)) await fsp.unlink(metaPath);
      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Failed to delete official Map 2 model' });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(DIST_DIR));
    app.get('/{*path}', (_req, res) => {
      res.sendFile(resolveConfined(DIST_DIR, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
