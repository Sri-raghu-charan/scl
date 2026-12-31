import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import type { RedisService } from "../infrastructure/redis.service.js";
import type { AuthSession } from "./types.js";

export const SESSION_COOKIE_NAME = "scl_session";

export interface AuthenticatedRequest extends Request {
  requestId: string;
  session?: AuthSession;
}

export function createSessionMiddleware(redis: RedisService) {
  return async (
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> => {
    const areq = req as AuthenticatedRequest;
    const incomingId = req.headers["x-request-id"];
    areq.requestId =
      typeof incomingId === "string" && incomingId.length <= 128
        ? incomingId
        : randomUUID();
    res.setHeader("X-Request-Id", areq.requestId);

    const sessionId = (
      req.cookies as Record<string, string | undefined> | undefined
    )?.[SESSION_COOKIE_NAME];
    if (sessionId) {
      try {
        const session = await redis.getSession(sessionId);
        if (session) {
          areq.session = session;
        }
      } catch {
        // Fail closed: treat unavailable session store as unauthenticated
      }
    }
    next();
  };
}
