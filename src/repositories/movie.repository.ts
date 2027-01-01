import type { QueryFilter } from 'mongoose';
import { MovieModel, type MovieRecord } from '../models/movie.model';
import type { Genre, Movie, MovieData, MovieSortField, Page, PageRequest } from '../types/domain';
import { rethrowDuplicate } from './mongo-errors';

export interface MovieFilter {
  search?: string;
  genre?: Genre;
  director?: string;
  actor?: string;
  yearFrom?: number;
  yearTo?: number;
  minRating?: number;
}

export interface MovieSearch extends MovieFilter, PageRequest {
  sortBy: MovieSortField;
  order: 'asc' | 'desc';
}

const toMovie = (record: MovieRecord): Movie => ({
  id: record._id.toString(),
  title: record.title,
  releaseYear: record.releaseYear,
  genres: [...record.genres],
  director: record.director,
  cast: [...record.cast],
  description: record.description,
  averageRating: record.averageRating,
  reviewCount: record.reviewCount,
  createdAt: record.createdAt,
  updatedAt: record.updatedAt,
});

/** Case-insensitive "contains", with the user's text escaped so it is never run as a pattern. */
const contains = (text: string) => new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

function buildQuery(filter: MovieFilter): QueryFilter<MovieRecord> {
  const query: QueryFilter<MovieRecord> = {};
  if (filter.search) {
    const pattern = contains(filter.search);
    query.$or = [{ title: pattern }, { description: pattern }, { director: pattern }, { cast: pattern }];
  }
  if (filter.genre) query.genres = filter.genre;
  if (filter.director) query.director = contains(filter.director);
  if (filter.actor) query.cast = contains(filter.actor);
  if (filter.yearFrom !== undefined || filter.yearTo !== undefined) {
    query.releaseYear = {
      ...(filter.yearFrom !== undefined && { $gte: filter.yearFrom }),
      ...(filter.yearTo !== undefined && { $lte: filter.yearTo }),
    };
  }
  if (filter.minRating !== undefined) query.averageRating = { $gte: filter.minRating };
  return query;
}

const rethrowDuplicateMovie = rethrowDuplicate(
  'A movie with the same title, release year and director already exists',
);

export class MovieRepository {
  async create(data: MovieData): Promise<Movie> {
    return toMovie(await MovieModel.create(data).catch(rethrowDuplicateMovie));
  }

  async findById(id: string): Promise<Movie | null> {
    const record = await MovieModel.findById(id).lean<MovieRecord>();
    return record && toMovie(record);
  }

  async search({ page, limit, sortBy, order, ...filter }: MovieSearch): Promise<Page<Movie>> {
    const query = buildQuery(filter);
    const direction = order === 'asc' ? 1 : -1;
    const [records, total] = await Promise.all([
      MovieModel.find(query)
        .collation({ locale: 'en', strength: 2 })
        // _id breaks ties, so movies are never repeated or skipped between pages.
        .sort({ [sortBy]: direction, _id: direction })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean<MovieRecord[]>(),
      MovieModel.countDocuments(query),
    ]);
    return { items: records.map(toMovie), total };
  }

  async update(id: string, changes: Partial<MovieData>): Promise<Movie | null> {
    const record = await MovieModel.findByIdAndUpdate(id, changes, {
      returnDocument: 'after',
      runValidators: true,
    })
      .lean<MovieRecord>()
      .catch(rethrowDuplicateMovie);
    return record && toMovie(record);
  }

  async delete(id: string): Promise<boolean> {
    const { deletedCount } = await MovieModel.deleteOne({ _id: id });
    return deletedCount === 1;
  }

  /**
   * Adds the given amounts to the movie's rating totals and refreshes the average, in one
   * atomic update, so simultaneous reviews can never overwrite each other's result.
   * Returns false if the movie does not exist.
   */
  async applyRatingChange(id: string, change: { sum: number; count: number }): Promise<boolean> {
    const { matchedCount } = await MovieModel.updateOne(
      { _id: id },
      [
        {
          $set: {
            ratingSum: { $add: ['$ratingSum', change.sum] },
            reviewCount: { $add: ['$reviewCount', change.count] },
          },
        },
        {
          $set: {
            averageRating: {
              $cond: [
                { $gt: ['$reviewCount', 0] },
                { $round: [{ $divide: ['$ratingSum', '$reviewCount'] }, 2] },
                null,
              ],
            },
          },
        },
      ],
      // A new review is not an edit of the movie, so updatedAt stays as it is.
      { updatePipeline: true, timestamps: false },
    );
    return matchedCount === 1;
  }
}
