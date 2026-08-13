/**
 * Rate Limiter Middleware for API Endpoints
 */

import { Request, Response, NextFunction } from 'express';

interface RateLimitRecord {
  count: number;
  resetTime: number;
}

const memoryStore = new Map<string, RateLimitRecord>();

/**
 * In-memory IP/Key rate limiter helper
 */
export function createRateLimiter(options: { windowMs: number; max: number; message: string }) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = (req.headers['x-forwarded-for'] as string) || req.socket.remoteAddress || 'unknown-ip';
    const key = `${req.path}:${ip}`;
    const now = Date.now();

    const record = memoryStore.get(key);

    if (!record || now > record.resetTime) {
      memoryStore.set(key, {
        count: 1,
        resetTime: now + options.windowMs,
      });
      return next();
    }

    if (record.count >= options.max) {
      res.status(429).json({ error: options.message });
      return;
    }

    record.count += 1;
    memoryStore.set(key, record);
    next();
  };
}

// Pre-configured rate limiters
export const voteRateLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  max: 5, // max 5 voting attempts per minute per IP
  message: 'Too many voting requests from this IP. Please wait a minute before trying again.',
});

export const authRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  message: 'Too many authentication attempts. Please try again later.',
});
