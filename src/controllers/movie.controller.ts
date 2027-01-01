import type { RequestHandler } from 'express';
import { idParams } from '../schemas/common.schema';
import { createMovieBody, listMoviesQuery, updateMovieBody } from '../schemas/movie.schema';
import type { MovieService } from '../services/movie.service';
import { toPageResponse } from '../utils/paginate';
import { validate } from '../utils/validate';

export class MovieController {
  constructor(private readonly movies: MovieService) {}

  list: RequestHandler = async (req, res) => {
    const query = validate(listMoviesQuery, req.query);
    res.json(toPageResponse(await this.movies.search(query), query));
  };

  get: RequestHandler = async (req, res) => {
    const { id } = validate(idParams, req.params);
    res.json({ data: await this.movies.get(id) });
  };

  create: RequestHandler = async (req, res) => {
    const movie = await this.movies.create(validate(createMovieBody, req.body));
    res.status(201).location(`${req.baseUrl}/${movie.id}`).json({ data: movie });
  };

  update: RequestHandler = async (req, res) => {
    const { id } = validate(idParams, req.params);
    res.json({ data: await this.movies.update(id, validate(updateMovieBody, req.body)) });
  };

  delete: RequestHandler = async (req, res) => {
    const { id } = validate(idParams, req.params);
    await this.movies.delete(id);
    res.status(204).end();
  };
}
