import { model, Schema, type Types } from 'mongoose';
import { GENRES, type MovieData } from '../types/domain';

export interface MovieRecord extends MovieData {
  _id: Types.ObjectId;
  /** Kept next to the average so that each review change is one exact, atomic update. */
  ratingSum: number;
  reviewCount: number;
  averageRating: number | null;
  createdAt: Date;
  updatedAt: Date;
}

const movieSchema = new Schema<MovieRecord>(
  {
    title: { type: String, required: true },
    releaseYear: { type: Number, required: true, index: true },
    genres: { type: [{ type: String, enum: GENRES }], required: true, index: true },
    director: { type: String, required: true },
    cast: { type: [String], required: true },
    description: { type: String, default: '' },
    ratingSum: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
    averageRating: { type: Number, default: null, index: true },
  },
  { timestamps: true, versionKey: false },
);

// Remakes may share a title, so a duplicate means the same title, year and director.
movieSchema.index(
  { title: 1, releaseYear: 1, director: 1 },
  { unique: true, collation: { locale: 'en', strength: 2 } },
);

export const MovieModel = model<MovieRecord>('Movie', movieSchema);
