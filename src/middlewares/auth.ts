import type { RequestHandler, Response } from 'express';
import { ForbiddenError, UnauthorizedError } from '../errors/app-error';
import type { AuthService } from '../services/auth.service';
import type { Role, User } from '../types/domain';

export function authenticate(authService: AuthService): RequestHandler {
  return async (req, res, next) => {
    const token = /^Bearer (\S+)$/i.exec(req.headers.authorization ?? '')?.[1];
    if (!token) throw new UnauthorizedError();
    res.locals.user = await authService.authenticate(token);
    next();
  };
}

/** Must run after `authenticate`. */
export function requireRole(role: Role): RequestHandler {
  return (_req, res, next) => {
    if (currentUser(res).role !== role) throw new ForbiddenError();
    next();
  };
}

export function currentUser(res: Response): User {
  const user = res.locals.user as User | undefined;
  if (!user) throw new UnauthorizedError();
  return user;
}
