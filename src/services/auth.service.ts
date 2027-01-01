import { UnauthorizedError } from '../errors/app-error';
import type { UserRepository } from '../repositories/user.repository';
import type { User } from '../types/domain';
import type { PasswordHasher } from './password-hasher';
import type { TokenService } from './token.service';

export interface Credentials {
  email: string;
  password: string;
}

export interface AuthResult {
  token: string;
  user: User;
}

export class AuthService {
  /** Compared against when the email is unknown, so both failures take equally long. */
  private dummyHash?: Promise<string>;

  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async register({ name, email, password }: Credentials & { name: string }): Promise<AuthResult> {
    const passwordHash = await this.hasher.hash(password);
    const user = await this.users.create({ name, email, passwordHash, role: 'user' });
    return { token: this.tokens.issue(user.id), user };
  }

  async login({ email, password }: Credentials): Promise<AuthResult> {
    const found = await this.users.findByEmailWithPassword(email);
    const hash = found?.passwordHash ?? (await this.getDummyHash());
    const matches = await this.hasher.compare(password, hash);
    if (!found || !matches) throw new UnauthorizedError('Invalid email or password');

    const { passwordHash: _passwordHash, ...user } = found;
    return { token: this.tokens.issue(user.id), user };
  }

  /** Loads the user on every request, so role changes and deletions apply immediately. */
  async authenticate(token: string): Promise<User> {
    const user = await this.users.findById(this.tokens.verify(token));
    if (!user) throw new UnauthorizedError('Invalid or expired token');
    return user;
  }

  private getDummyHash(): Promise<string> {
    return (this.dummyHash ??= this.hasher.hash('no-such-user'));
  }
}
