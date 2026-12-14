import { describe, expect, it } from 'vitest';
import { readImageBodyLimited, redirectToImage } from '../../supabase/functions/api/imageProxy';

describe('bounded image proxy response reads', () => {
  it('redirects approved oversized images to their original URL', () => {
    const url = new URL('https://assets-prd.ignimgs.com/image.png');
    const response = redirectToImage(url, { 'Access-Control-Allow-Origin': '*' });
    expect(response.status).toBe(302);
    expect(response.headers.get('location')).toBe(url.toString());
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe('*');
  });

  it('keeps responses within the byte limit', async () => {
    const body = await readImageBodyLimited(new Response(new Uint8Array([1, 2, 3])).body, 3);
    expect(body && Array.from(new Uint8Array(body))).toEqual([1, 2, 3]);
  });

  it('stops reading and signals oversized responses for direct-image fallback', async () => {
    const body = await readImageBodyLimited(new Response(new Uint8Array([1, 2, 3, 4])).body, 3);
    expect(body).toBeNull();
  });
  it('cancels a streamed image as soon as accumulated chunks exceed the limit', async () => {
    let cancelled = false;
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array([1, 2]));
        controller.enqueue(new Uint8Array([3, 4]));
      },
      cancel() { cancelled = true; },
    });
    expect(await readImageBodyLimited(stream, 3)).toBeNull();
    expect(cancelled).toBe(true);
  });

});
