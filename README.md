# Movie Reviews API

REST API for a movie catalogue with user reviews and ratings.
Node.js, Express, TypeScript, MongoDB (Mongoose), JWT, Swagger, Jest.

## Quick start (no database needed)

```bash
npm install
npm run dev:memory
```

Open <http://localhost:3000/api-docs>. This uses a temporary MongoDB with sample movies; the data
is lost when you stop it. The first run downloads a MongoDB binary.

Demo admin, for this mode only: `admin@example.com` / `demo-admin-1`.
In Swagger, run `POST /auth/login`, copy the `token`, press **Authorize** and paste it.

> **Node version:** Node 20.19 or newer is required. `npm install` also places Node 22 inside
> `node_modules`, and every `npm run …` command uses it, so an older system Node still works in
> development (npm may print `EBADENGINE` warnings). Production servers need a suitable Node.

## Running with a real database

1. Have a MongoDB available: installed locally, in Docker, or a free MongoDB Atlas cluster.
2. `cp .env.example .env`, then fill in `MONGODB_URI`, `JWT_SECRET`, `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
3. `npm run seed` (optional sample movies), then `npm run dev`.

For production: `npm run build`, then `npm start`.

## Endpoints

All paths start with `/api/v1`. Full details are in Swagger (`/api-docs`, raw at `/api-docs.json`).

| Method | Path | Who | What |
|---|---|---|---|
| POST | `/auth/register` | anyone | Create an account, receive a JWT |
| POST | `/auth/login` | anyone | Receive a JWT |
| GET | `/auth/me` | signed in | Own profile |
| GET | `/movies` | anyone | List, search, filter, sort |
| GET | `/movies/:id` | anyone | Details with average rating and review count |
| POST, PATCH, DELETE | `/movies`, `/movies/:id` | admin | Manage movies |
| GET | `/movies/:movieId/reviews` | anyone | Reviews of a movie |
| POST | `/movies/:movieId/reviews` | signed in | Add a review |
| GET | `/reviews/:id` | anyone | One review |
| PATCH | `/reviews/:id` | author | Edit a review |
| DELETE | `/reviews/:id` | author, admin | Delete a review |
| GET | `/users` | admin | List users |
| GET, DELETE | `/users/:id` | self, admin | Show or delete a user |
| PATCH | `/users/:id/role` | admin | Change a role |

Movie search example: `/movies?search=dream&genre=sci-fi&yearFrom=2000&minRating=7&sortBy=averageRating`

Success responses are `{ "data": … }`, with `pagination` for lists.
Errors are `{ "error": { "code", "message", "details"? } }`.

## Behaviour decisions

- Ratings are whole numbers from 1 to 10, and a review needs both a rating and text.
- Each user can review a movie once, and can edit that review later.
- Admins can delete any review but cannot rewrite someone else's words.
- A movie without reviews has `averageRating: null`, not 0. Averages have two decimals.
- Two movies are duplicates if title, year and director all match (ignoring case).
- Deleting a movie deletes its reviews. Deleting a user deletes their reviews and corrects the ratings.
- Nobody can register as an admin. The first admin comes from `.env`; admins can promote others.
- The last admin cannot be demoted or deleted.
- Role changes and account deletion apply immediately, even to tokens already issued.
- Register and login are limited to 20 attempts per IP address in 15 minutes.

## Structure

```
src/
  routes/        URLs and required permissions
  controllers/   HTTP in and out
  schemas/       input validation (also generates the Swagger docs)
  services/      business rules
  repositories/  database access
  models/        Mongoose schemas and indexes
  middlewares/   authentication, rate limit, error handling
  docs/          OpenAPI document
  container.ts   creates and connects the objects above
tests/
  unit/          business rules and validation, without a database
  integration/   repositories and services with a real MongoDB
  api/           full HTTP requests
```

Requests flow in one direction: route → controller → service → repository → model.

The average and the review count are stored on the movie and adjusted by one atomic database update
per review change. Reading and sorting by rating stays fast, and simultaneous reviews stay correct.

## Tests

```bash
npm test                  # everything
npm run test:unit
npm run test:integration
npm run test:api
npm run test:coverage
```

The project was developed test-first: in the git history each feature has a failing `test:` commit
followed by the `feat:` commit that makes it pass.
