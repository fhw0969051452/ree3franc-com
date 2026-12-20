import { describe, expect, it } from 'vitest';
import { readImageBodyLimited, redirectToImage } from '../../supabase/functions/api/imageProxy';

describe('bounded image proxy response reads', () => {
  it('redirects approved oversized images to their original URL', () => {
    const url = new URL('https://assets-prd.ignimgs.com/image.png');
    const response = redirectToImage(url, { 'Access-Control-Allow-Origin': '*' });
    expect(response.status).toBe(302);
    expect(response.headers.get('location')).toBe(url.toString());
  });

  it('keeps responses within the byte limit', async () => {
    const body = await readImageBodyLimited(new Response(new Uint8Array([1, 2, 3])).body, 3);
    expect(body && Array.from(new Uint8Array(body))).toEqual([1, 2, 3]);
  });

  it('stops reading and signals oversized responses for direct-image fallback', async () => {
    const body = await readImageBodyLimited(new Response(new Uint8Array([1, 2, 3, 4])).body, 3);
    expect(body).toBeNull();
  });
});
