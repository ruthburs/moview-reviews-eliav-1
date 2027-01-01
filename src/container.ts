import { MovieRepository } from './repositories/movie.repository';
import { UserRepository } from './repositories/user.repository';
import { AuthService } from './services/auth.service';
import { MovieService } from './services/movie.service';
import { BcryptPasswordHasher } from './services/password-hasher';
import { TokenService } from './services/token.service';
import { UserService } from './services/user.service';

export interface ContainerOptions {
  jwtSecret: string;
  jwtExpiresIn: string;
  bcryptRounds?: number;
}

/** The single place where the application's objects are created and wired together. */
export function createContainer({ jwtSecret, jwtExpiresIn, bcryptRounds = 12 }: ContainerOptions) {
  const users = new UserRepository();
  const movies = new MovieRepository();
  const hasher = new BcryptPasswordHasher(bcryptRounds);
  const tokens = new TokenService(jwtSecret, jwtExpiresIn);

  return {
    authService: new AuthService(users, hasher, tokens),
    movieService: new MovieService(movies),
    userService: new UserService(users, hasher),
  };
}

export type Container = ReturnType<typeof createContainer>;
