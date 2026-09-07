import { isIP } from 'node:net';

// Only enable TRUST_PROXY behind a proxy that overwrites X-Real-IP.
export function authRateLimiter() {
  const attempts = new Map();
  return (req, res) => {
    const now = Date.now();
    for (const [key, value] of attempts) if (value.until <= now) attempts.delete(key);
    const forwarded = req.headers['x-real-ip'];
    const ip = process.env.TRUST_PROXY === 'true' && typeof forwarded === 'string' && isIP(forwarded) ? forwarded : req.socket.remoteAddress;
    const entry = attempts.get(ip) || { count: 0, until: now + 60000 };
    if (entry.count >= 5) {
      res.setHeader('Retry-After', String(Math.max(1, Math.ceil((entry.until - now) / 1000))));
      throw Object.assign(new Error('本 IP 每分钟最多尝试 5 次，请稍后再试。'), { status: 429 });
    }
    entry.count++; attempts.set(ip, entry);
  };
}
