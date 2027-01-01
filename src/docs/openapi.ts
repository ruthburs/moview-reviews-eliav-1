import { OpenAPIRegistry, OpenApiGeneratorV3, type RouteConfig } from '@asteasolutions/zod-to-openapi';
import type { z } from 'zod';
import { idParams } from '../schemas/common.schema';
import { createMovieBody, listMoviesQuery, updateMovieBody } from '../schemas/movie.schema';
import { createReviewBody, listReviewsQuery, movieIdParams, updateReviewBody } from '../schemas/review.schema';
import { changeRoleBody, listUsersQuery, loginBody, registerBody } from '../schemas/user.schema';
import { authResponse, errorResponse, movieResponse, paged, reviewResponse, single, userResponse } from './responses';

const ERRORS = {
  400: 'Invalid input',
  401: 'Missing, invalid or expired token',
  403: 'Not allowed for this user',
  404: 'Not found',
  409: 'Conflicts with existing data',
  429: 'Too many attempts',
} as const;

interface Endpoint {
  method: RouteConfig['method'];
  path: string;
  tag: 'Auth' | 'Users' | 'Movies' | 'Reviews';
  summary: string;
  secured?: boolean;
  params?: z.ZodObject;
  query?: z.ZodObject;
  body?: z.ZodType;
  /** Success status, and the response body unless it is empty. */
  success: [status: number, body?: z.ZodType];
  errors: (keyof typeof ERRORS)[];
}

const endpoints: Endpoint[] = [
  { method: 'post', path: '/auth/register', tag: 'Auth', summary: 'Create an account', body: registerBody, success: [201, single(authResponse)], errors: [400, 409, 429] },
  { method: 'post', path: '/auth/login', tag: 'Auth', summary: 'Log in and receive a JWT', body: loginBody, success: [200, single(authResponse)], errors: [400, 401, 429] },
  { method: 'get', path: '/auth/me', tag: 'Auth', summary: 'Show the signed-in user', secured: true, success: [200, single(userResponse)], errors: [401] },

  { method: 'get', path: '/movies', tag: 'Movies', summary: 'List, search, filter and sort movies', query: listMoviesQuery, success: [200, paged(movieResponse)], errors: [400] },
  { method: 'post', path: '/movies', tag: 'Movies', summary: 'Add a movie (admin)', secured: true, body: createMovieBody, success: [201, single(movieResponse)], errors: [400, 401, 403, 409] },
  { method: 'get', path: '/movies/{id}', tag: 'Movies', summary: 'Show a movie with its average rating and review count', params: idParams, success: [200, single(movieResponse)], errors: [400, 404] },
  { method: 'patch', path: '/movies/{id}', tag: 'Movies', summary: 'Edit a movie (admin)', secured: true, params: idParams, body: updateMovieBody, success: [200, single(movieResponse)], errors: [400, 401, 403, 404, 409] },
  { method: 'delete', path: '/movies/{id}', tag: 'Movies', summary: 'Delete a movie and its reviews (admin)', secured: true, params: idParams, success: [204], errors: [400, 401, 403, 404] },

  { method: 'get', path: '/movies/{movieId}/reviews', tag: 'Reviews', summary: 'List the reviews of a movie', params: movieIdParams, query: listReviewsQuery, success: [200, paged(reviewResponse)], errors: [400, 404] },
  { method: 'post', path: '/movies/{movieId}/reviews', tag: 'Reviews', summary: 'Review a movie (once per user)', secured: true, params: movieIdParams, body: createReviewBody, success: [201, single(reviewResponse)], errors: [400, 401, 404, 409] },
  { method: 'get', path: '/reviews/{id}', tag: 'Reviews', summary: 'Show a review', params: idParams, success: [200, single(reviewResponse)], errors: [400, 404] },
  { method: 'patch', path: '/reviews/{id}', tag: 'Reviews', summary: 'Edit a review (its author)', secured: true, params: idParams, body: updateReviewBody, success: [200, single(reviewResponse)], errors: [400, 401, 403, 404] },
  { method: 'delete', path: '/reviews/{id}', tag: 'Reviews', summary: 'Delete a review (its author or an admin)', secured: true, params: idParams, success: [204], errors: [400, 401, 403, 404] },

  { method: 'get', path: '/users', tag: 'Users', summary: 'List users (admin)', secured: true, query: listUsersQuery, success: [200, paged(userResponse)], errors: [400, 401, 403] },
  { method: 'get', path: '/users/{id}', tag: 'Users', summary: 'Show a user (self or admin)', secured: true, params: idParams, success: [200, single(userResponse)], errors: [400, 401, 403, 404] },
  { method: 'patch', path: '/users/{id}/role', tag: 'Users', summary: "Change a user's role (admin)", secured: true, params: idParams, body: changeRoleBody, success: [200, single(userResponse)], errors: [400, 401, 403, 404, 409] },
  { method: 'delete', path: '/users/{id}', tag: 'Users', summary: 'Delete a user and their reviews (self or admin)', secured: true, params: idParams, success: [204], errors: [400, 401, 403, 404, 409] },
];

const json = (schema: z.ZodType) => ({ 'application/json': { schema } });

/** Request schemas are the very ones used for validation, so the docs cannot drift from the code. */
export function createOpenApiDocument() {
  const registry = new OpenAPIRegistry();
  const bearer = registry.registerComponent('securitySchemes', 'bearerAuth', {
    type: 'http',
    scheme: 'bearer',
    bearerFormat: 'JWT',
  });

  for (const { method, path, tag, summary, secured, params, query, body, success, errors } of endpoints) {
    const [status, responseBody] = success;
    registry.registerPath({
      method,
      path,
      tags: [tag],
      summary,
      ...(secured && { security: [{ [bearer.name]: [] }] }),
      request: { params, query, ...(body && { body: { required: true, content: json(body) } }) },
      responses: {
        [status]: { description: 'Success', ...(responseBody && { content: json(responseBody) }) },
        ...Object.fromEntries(
          errors.map((code) => [code, { description: ERRORS[code], content: json(errorResponse) }]),
        ),
      },
    });
  }

  return new OpenApiGeneratorV3(registry.definitions).generateDocument({
    openapi: '3.0.3',
    info: {
      title: 'Movie Reviews API',
      version: '1.0.0',
      description:
        'A movie catalogue with user reviews. Reading is public. To write, log in, copy the token and press **Authorize**.',
    },
    servers: [{ url: '/api/v1' }],
  });
}
