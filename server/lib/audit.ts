import type { Request } from 'express';
import { prisma } from './prisma';

export async function logActivity(
  req: Request,
  userId: string,
  action: string,
  details = ''
) {
  try {
    const forwarded = req.headers['x-forwarded-for'];
    const rawIp = Array.isArray(forwarded)
      ? forwarded[0]
      : typeof forwarded === 'string'
        ? forwarded.split(',')[0]
        : req.socket?.remoteAddress || '127.0.0.1';
    const ipAddress = rawIp.replace('::ffff:', '').trim().slice(0, 64);
    const userAgent = String(req.headers['user-agent'] || '').slice(0, 220);

    await prisma.accessLog.create({
      data: {
        userId,
        action,
        details: details.slice(0, 300),
        ipAddress,
        userAgent,
      },
    });
  } catch {
    // Non-blocking audit logger
  }
}
