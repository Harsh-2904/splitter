const CACHE_NAME = 'splitter-models-v1';

export type LoadProgress = (loaded: number, total: number) => void;

export async function loadModelBuffer(
  url: string,
  onProgress?: LoadProgress,
): Promise<ArrayBuffer> {
  const cache = await caches.open(CACHE_NAME);

  const cached = await cache.match(url);
  if (cached) {
    const buf = await cached.arrayBuffer();
    onProgress?.(buf.byteLength, buf.byteLength);
    return buf;
  }

  const res = await fetch(url);
  if (!res.ok || !res.body) {
    throw new Error(`Failed to fetch model: ${res.status} ${res.statusText}`);
  }
  const total = Number(res.headers.get('content-length') || '0');

  const chunks: Uint8Array[] = [];
  let loaded = 0;
  const reader = res.body.getReader();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    loaded += value.byteLength;
    onProgress?.(loaded, total);
  }

  const buffer = new ArrayBuffer(loaded);
  const view = new Uint8Array(buffer);
  let offset = 0;
  for (const c of chunks) {
    view.set(c, offset);
    offset += c.byteLength;
  }

  try {
    await cache.put(
      url,
      new Response(buffer.slice(0), {
        status: 200,
        headers: {
          'Content-Type': 'application/octet-stream',
          'Content-Length': String(loaded),
        },
      }),
    );
  } catch (e) {
    console.warn('[modelCache] failed to cache model — will redownload next time', e);
  }

  return buffer;
}

export async function isModelCached(url: string): Promise<boolean> {
  const cache = await caches.open(CACHE_NAME);
  return (await cache.match(url)) !== undefined;
}
