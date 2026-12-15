export interface OfficialMap2Meta {
  exists: boolean;
  name: string | null;
  size: number | null;
  updatedAt: number | null;
  url: string | null;
  canSaveOfficial: boolean;
}

const CHUNK_BYTES = 2 * 1024 * 1024; // 2 MB chunks stay safely below reverse-proxy limits

export async function fetchOfficialMap2Meta(): Promise<OfficialMap2Meta> {
  try {
    const res = await fetch('/api/map2-glb/meta', { cache: 'no-store' });
    if (res.ok) {
      const ct = res.headers.get('content-type') || '';
      if (ct.includes('application/json')) {
        return (await res.json()) as OfficialMap2Meta;
      }
    }
  } catch {
    // Fall back to static asset probe
  }

  try {
    const head = await fetch('/assets/map2_official.glb', { method: 'HEAD', cache: 'no-store' });
    if (head.ok) {
      const ct = head.headers.get('content-type') || '';
      if (!ct.includes('text/html')) {
        return {
          exists: true,
          name: 'Công trình 3D',
          size: Number(head.headers.get('content-length') || 0) || null,
          updatedAt: null,
          url: '/assets/map2_official.glb',
          canSaveOfficial: false,
        };
      }
    }
  } catch {
    // ignore
  }

  return {
    exists: false,
    name: null,
    size: null,
    updatedAt: null,
    url: null,
    canSaveOfficial: false,
  };
}

export async function uploadMap2GlbToServer(
  buffer: ArrayBuffer,
  fileName: string,
): Promise<OfficialMap2Meta | null> {
  const bytes = new Uint8Array(buffer);
  if (bytes.byteLength === 0) return null;

  const totalChunks = Math.max(1, Math.ceil(bytes.byteLength / CHUNK_BYTES));
  const uploadId = `u_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;

  for (let i = 0; i < totalChunks; i++) {
    const start = i * CHUNK_BYTES;
    const end = Math.min(bytes.byteLength, start + CHUNK_BYTES);
    const slice = bytes.slice(start, end);
    const res = await fetch('/api/map2-glb/chunk', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/octet-stream',
        'X-Requested-With': 'fetch',
        'X-Upload-Id': uploadId,
        'X-Chunk-Index': String(i),
      },
      body: slice,
    });
    if (!res.ok) return null;
  }

  const commitRes = await fetch('/api/map2-glb/commit', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'fetch',
    },
    body: JSON.stringify({ uploadId, totalChunks, fileName }),
  });
  if (!commitRes.ok) return null;
  const data = (await commitRes.json()) as {
    url: string;
    name: string;
    size: number;
    updatedAt: number;
  };
  return {
    exists: true,
    name: data.name,
    size: data.size,
    updatedAt: data.updatedAt,
    url: data.url,
    canSaveOfficial: true,
  };
}

export async function deleteOfficialMap2FromServer(): Promise<void> {
  try {
    await fetch('/api/map2-glb', {
      method: 'DELETE',
      headers: { 'X-Requested-With': 'fetch' },
    });
  } catch {
    // ignore
  }
}
