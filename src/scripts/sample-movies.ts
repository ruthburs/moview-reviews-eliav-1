import { ConflictError } from '../errors/app-error';
import type { MovieService } from '../services/movie.service';
import type { MovieData } from '../types/domain';

const SAMPLE_MOVIES: MovieData[] = [
  {
    title: 'Inception', releaseYear: 2010, genres: ['sci-fi', 'thriller'], director: 'Christopher Nolan',
    cast: ['Leonardo DiCaprio', 'Joseph Gordon-Levitt', 'Elliot Page'],
    description: 'A thief who steals secrets through dreams is asked to plant an idea instead.',
  },
  {
    title: 'The Godfather', releaseYear: 1972, genres: ['crime', 'drama'], director: 'Francis Ford Coppola',
    cast: ['Marlon Brando', 'Al Pacino', 'James Caan'],
    description: 'The ageing head of a crime family hands control to his reluctant son.',
  },
  {
    title: 'Spirited Away', releaseYear: 2001, genres: ['animation', 'fantasy', 'family'], director: 'Hayao Miyazaki',
    cast: ['Rumi Hiiragi', 'Miyu Irino'],
    description: 'A girl enters a world of spirits and works to free her parents.',
  },
  {
    title: 'ואלס עם באשיר', releaseYear: 2008, genres: ['animation', 'documentary', 'war'], director: 'ארי פולמן',
    cast: ['ארי פולמן'],
    description: 'במאי מנסה לשחזר את זיכרונותיו ממלחמת לבנון.',
  },
];

/** Safe to run repeatedly: movies that already exist are skipped. */
export async function addSampleMovies(movieService: MovieService): Promise<number> {
  let added = 0;
  for (const movie of SAMPLE_MOVIES) {
    try {
      await movieService.create(movie);
      added += 1;
    } catch (error) {
      if (!(error instanceof ConflictError)) throw error;
    }
  }
  return added;
}
