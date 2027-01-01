import type { RequestHandler } from 'express';
import { currentUser } from '../middlewares/auth';
import { idParams } from '../schemas/common.schema';
import { changeRoleBody, listUsersQuery } from '../schemas/user.schema';
import type { UserService } from '../services/user.service';
import { toPageResponse } from '../utils/paginate';
import { validate } from '../utils/validate';

export class UserController {
  constructor(private readonly users: UserService) {}

  list: RequestHandler = async (req, res) => {
    const query = validate(listUsersQuery, req.query);
    res.json(toPageResponse(await this.users.list(query), query));
  };

  get: RequestHandler = async (req, res) => {
    const { id } = validate(idParams, req.params);
    res.json({ data: await this.users.get(currentUser(res), id) });
  };

  changeRole: RequestHandler = async (req, res) => {
    const { id } = validate(idParams, req.params);
    const { role } = validate(changeRoleBody, req.body);
    res.json({ data: await this.users.changeRole(id, role) });
  };

  delete: RequestHandler = async (req, res) => {
    const { id } = validate(idParams, req.params);
    await this.users.delete(currentUser(res), id);
    res.status(204).end();
  };
}
