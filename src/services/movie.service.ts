import { NotFoundError } from '../errors/app-error';
import type { MovieRepository, MovieSearch } from '../repositories/movie.repository';
import type { ReviewRepository } from '../repositories/review.repository';
import type { Movie, MovieData, Page } from '../types/domain';

export class MovieService {
  constructor(
    private readonly movies: MovieRepository,
    private readonly reviews: ReviewRepository,
  ) {}

  create(data: MovieData): Promise<Movie> {
    return this.movies.create(data);
  }

  search(search: MovieSearch): Promise<Page<Movie>> {
    return this.movies.search(search);
  }

  async get(id: string): Promise<Movie> {
    const movie = await this.movies.findById(id);
    if (!movie) throw new NotFoundError('Movie');
    return movie;
  }

  async update(id: string, changes: Partial<MovieData>): Promise<Movie> {
    const movie = await this.movies.update(id, changes);
    if (!movie) throw new NotFoundError('Movie');
    return movie;
  }

  async delete(id: string): Promise<void> {
    if (!(await this.movies.delete(id))) throw new NotFoundError('Movie');
    await this.reviews.deleteByMovie(id);
  }
}
