import { ConflictError, ForbiddenError, NotFoundError } from '../errors/app-error';
import type { UserRepository } from '../repositories/user.repository';
import type { Actor, Page, PageRequest, Role, User } from '../types/domain';
import type { Credentials } from './auth.service';
import type { PasswordHasher } from './password-hasher';
import type { ReviewService } from './review.service';

export class UserService {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly reviews: ReviewService,
  ) {}

  list(page: PageRequest): Promise<Page<User>> {
    return this.users.list(page);
  }

  async get(actor: Actor, id: string): Promise<User> {
    this.assertSelfOrAdmin(actor, id);
    return this.getExisting(id);
  }

  async changeRole(id: string, role: Role): Promise<User> {
    const user = await this.getExisting(id);
    if (role !== 'admin') await this.assertNotLastAdmin(user);
    const updated = await this.users.updateRole(id, role);
    if (!updated) throw new NotFoundError('User');
    return updated;
  }

  async delete(actor: Actor, id: string): Promise<void> {
    this.assertSelfOrAdmin(actor, id);
    await this.assertNotLastAdmin(await this.getExisting(id));
    await this.users.delete(id);
    await this.reviews.deleteAllByAuthor(id);
  }

  /** Creates the first admin. Does nothing, and returns false, if an admin already exists. */
  async ensureAdmin({ name, email, password }: Credentials & { name: string }): Promise<boolean> {
    if ((await this.users.countByRole('admin')) > 0) return false;
    const passwordHash = await this.hasher.hash(password);
    await this.users.create({ name, email: email.toLowerCase(), passwordHash, role: 'admin' });
    return true;
  }

  private async getExisting(id: string): Promise<User> {
    const user = await this.users.findById(id);
    if (!user) throw new NotFoundError('User');
    return user;
  }

  private assertSelfOrAdmin(actor: Actor, id: string): void {
    if (actor.role !== 'admin' && actor.id !== id.toLowerCase()) throw new ForbiddenError();
  }

  private async assertNotLastAdmin(user: User): Promise<void> {
    if (user.role === 'admin' && (await this.users.countByRole('admin')) <= 1) {
      throw new ConflictError('The system must always have at least one admin');
    }
  }
}
