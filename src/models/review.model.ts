import { model, Schema, type Types } from 'mongoose';

export interface ReviewRecord {
  _id: Types.ObjectId;
  movie: Types.ObjectId;
  author: Types.ObjectId;
  rating: number;
  text: string;
  createdAt: Date;
  updatedAt: Date;
}

const reviewSchema = new Schema<ReviewRecord>(
  {
    movie: { type: Schema.Types.ObjectId, ref: 'Movie', required: true },
    author: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    rating: { type: Number, required: true, min: 1, max: 10 },
    text: { type: String, required: true },
  },
  { timestamps: true, versionKey: false },
);

// One review per user per movie. Also serves listing a movie's reviews.
reviewSchema.index({ movie: 1, author: 1 }, { unique: true });

export const ReviewModel = model<ReviewRecord>('Review', reviewSchema);
