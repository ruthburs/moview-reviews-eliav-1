import type { RequestHandler } from 'express';
import { currentUser } from '../middlewares/auth';
import { loginBody, registerBody } from '../schemas/user.schema';
import type { AuthService } from '../services/auth.service';
import { validate } from '../utils/validate';

export class AuthController {
  constructor(private readonly auth: AuthService) {}

  register: RequestHandler = async (req, res) => {
    const result = await this.auth.register(validate(registerBody, req.body));
    res.status(201).json({ data: result });
  };

  login: RequestHandler = async (req, res) => {
    res.json({ data: await this.auth.login(validate(loginBody, req.body)) });
  };

  me: RequestHandler = (_req, res) => {
    res.json({ data: currentUser(res) });
  };
}
