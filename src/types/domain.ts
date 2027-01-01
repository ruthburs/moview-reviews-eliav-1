export const ROLES = ['user', 'admin'] as const;
export type Role = (typeof ROLES)[number];

export const GENRES = [
  'action', 'adventure', 'animation', 'biography', 'comedy', 'crime', 'documentary', 'drama',
  'family', 'fantasy', 'history', 'horror', 'music', 'musical', 'mystery', 'romance',
  'sci-fi', 'sport', 'thriller', 'war', 'western',
] as const;
export type Genre = (typeof GENRES)[number];

interface Entity {
  id: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface User extends Entity {
  name: string;
  email: string;
  role: Role;
}

/** Only used while authenticating; never leaves the service layer. */
export interface UserWithPassword extends User {
  passwordHash: string;
}

export interface MovieData {
  title: string;
  releaseYear: number;
  genres: Genre[];
  director: string;
  cast: string[];
  description: string;
}

export interface Movie extends MovieData, Entity {
  /** null while the movie has no reviews. */
  averageRating: number | null;
  reviewCount: number;
}

export const MOVIE_SORT_FIELDS = ['createdAt', 'title', 'releaseYear', 'averageRating', 'reviewCount'] as const;
export type MovieSortField = (typeof MOVIE_SORT_FIELDS)[number];

export const REVIEW_SORT_FIELDS = ['createdAt', 'rating'] as const;
export type ReviewSortField = (typeof REVIEW_SORT_FIELDS)[number];

export interface ReviewData {
  rating: number;
  text: string;
}

export interface Review extends ReviewData, Entity {
  movieId: string;
  author: { id: string; name: string };
}

/** The authenticated user behind a request. */
export interface Actor {
  id: string;
  role: Role;
}

export interface PageRequest {
  page: number;
  limit: number;
}

export interface Page<T> {
  items: T[];
  total: number;
}
