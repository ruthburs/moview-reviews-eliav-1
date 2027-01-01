import type { Types } from 'mongoose';
import { ReviewModel, type ReviewRecord } from '../models/review.model';
import type { Page, PageRequest, Review, ReviewData, ReviewSortField } from '../types/domain';
import { rethrowDuplicate } from './mongo-errors';

export interface ReviewListing extends PageRequest {
  sortBy: ReviewSortField;
  order: 'asc' | 'desc';
}

type PopulatedReview = Omit<ReviewRecord, 'author'> & {
  author: { _id: Types.ObjectId; name: string } | null;
};

const AUTHOR = { path: 'author', select: 'name' };

const toReview = (record: PopulatedReview): Review => ({
  id: record._id.toString(),
  movieId: record.movie.toString(),
  author: { id: record.author?._id.toString() ?? '', name: record.author?.name ?? 'Deleted user' },
  rating: record.rating,
  text: record.text,
  createdAt: record.createdAt,
  updatedAt: record.updatedAt,
});

export class ReviewRepository {
  async create(data: ReviewData & { movieId: string; authorId: string }): Promise<Review> {
    const { movieId, authorId, rating, text } = data;
    const created = await ReviewModel.create({ movie: movieId, author: authorId, rating, text }).catch(
      rethrowDuplicate('You have already reviewed this movie'),
    );
    const populated = await created.populate<Pick<PopulatedReview, 'author'>>(AUTHOR);
    return toReview(populated);
  }

  async findById(id: string): Promise<Review | null> {
    const record = await ReviewModel.findById(id).populate(AUTHOR).lean<PopulatedReview>();
    return record && toReview(record);
  }

  async listByMovie(movieId: string, { page, limit, sortBy, order }: ReviewListing): Promise<Page<Review>> {
    const direction = order === 'asc' ? 1 : -1;
    const [records, total] = await Promise.all([
      ReviewModel.find({ movie: movieId })
        .sort({ [sortBy]: direction, _id: direction })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate(AUTHOR)
        .lean<PopulatedReview[]>(),
      ReviewModel.countDocuments({ movie: movieId }),
    ]);
    return { items: records.map(toReview), total };
  }

  /** Returns the rating this exact update replaced, so the movie's totals can be adjusted. */
  async update(id: string, changes: Partial<ReviewData>): Promise<{ previousRating: number } | null> {
    const before = await ReviewModel.findByIdAndUpdate(id, changes, {
      returnDocument: 'before',
      runValidators: true,
    }).lean<ReviewRecord>();
    return before && { previousRating: before.rating };
  }

  /** Returns what was deleted, or null if it was already gone. */
  async delete(id: string): Promise<{ movieId: string; rating: number } | null> {
    const deleted = await ReviewModel.findByIdAndDelete(id).lean<ReviewRecord>();
    return deleted && { movieId: deleted.movie.toString(), rating: deleted.rating };
  }

  async findIdsByAuthor(authorId: string): Promise<string[]> {
    const records = await ReviewModel.find({ author: authorId }).select('_id').lean<ReviewRecord[]>();
    return records.map((record) => record._id.toString());
  }

  async deleteByMovie(movieId: string): Promise<void> {
    await ReviewModel.deleteMany({ movie: movieId });
  }
}
