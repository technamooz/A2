// Request boundary helpers. Body limits are enforced before any route calls request.json().

export const BODY_LIMITS = Object.freeze({
  public: 128 * 1024,
  admin: 256 * 1024,
  telegram: 512 * 1024
});

export async function boundRequestBody(request, maxBytes) {
  if (!request || request.method === 'GET' || request.method === 'HEAD' || request.method === 'OPTIONS') {
    return { request, error: null };
  }
  const declared = Number(request.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > maxBytes) {
    return { request: null, error: 'payload_too_large' };
  }
  const body = await request.arrayBuffer();
  if (body.byteLength > maxBytes) return { request: null, error: 'payload_too_large' };
  return {
    request: new Request(request, { body }),
    error: null
  };
}
