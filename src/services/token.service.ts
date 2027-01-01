import jwt, { type SignOptions } from 'jsonwebtoken';
import { UnauthorizedError } from '../errors/app-error';

const ALGORITHM = 'HS256';

export class TokenService {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: string,
  ) {}

  issue(userId: string): string {
    return jwt.sign({}, this.secret, {
      subject: userId,
      algorithm: ALGORITHM,
      expiresIn: this.expiresIn as SignOptions['expiresIn'],
    });
  }

  /** Returns the user id held by a valid token. */
  verify(token: string): string {
    try {
      const payload = jwt.verify(token, this.secret, { algorithms: [ALGORITHM] });
      if (typeof payload !== 'string' && payload.sub) return payload.sub;
    } catch {
      // Falls through: every kind of bad token gets the same answer.
    }
    throw new UnauthorizedError('Invalid or expired token');
  }
}
