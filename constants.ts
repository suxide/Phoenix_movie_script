// constants.ts

import { ProjectConfig } from './types';

// FIX: Remove 'series' and 'commercial' to simplify the UI as requested by the user.
export const VIDEO_TYPES: ProjectConfig['videoType'][] = [
    'animated_short',
    'movie',
];

export const GENRES = [
  { value: 'action', label: 'Action' },
  { value: 'drama', label: 'Drama' },
  { value: 'comedy', label: 'Comedy', popular: true },
  { value: 'fantasy', label: 'Fantasy', popular: true },
  { value: 'sci-fi', label: 'Sci-Fi', popular: true },
  { value: 'horror', label: 'Horror' },
  { value: 'romance', label: 'Romance' },
  { value: 'mystery', label: 'Mystery' },
  { value: 'thriller', label: 'Thriller' },
  { value: 'custom', label: 'Custom...' },
];

export const STYLES = [
  { value: 'Ghibli', label: 'Ghibli' },
  // FIX: Corrected typo on 'value' property.
  { value: 'Pixar', label: 'Pixar', popular: true },
  { value: 'Realistic', label: 'Realistic', popular: true },
  { value: 'Anime', label: 'Anime', popular: true },
  { value: 'Cyberpunk', label: 'Cyberpunk' },
  { value: 'Steampunk', label: 'Steampunk' },
  { value: 'Film Noir', label: 'Film Noir' },
  { value: 'Comic Book', label: 'Comic Book' },
  { value: 'Vintage Cartoon', label: 'Vintage Cartoon' },
  { value: 'Gothic', label: 'Gothic', popular: true },
  { value: 'Stop Motion', label: 'Stop Motion' },
  { value: 'Watercolor', label: 'Watercolor' },
  { value: 'Minimalist', label: 'Minimalist' },
  { value: 'Vaporwave', label: 'Vaporwave' },
  { value: 'Photorealistic', label: 'Photorealistic' },
  { value: 'custom', label: 'Custom...' },
];

export const INITIAL_PROJECT_CONFIG: ProjectConfig = {
  title: "",
  theme: '',
  videoType: 'animated_short',
  genre: 'fantasy', // A popular, creative default
  length: '5',
  style: 'Pixar', // A popular, creative default
  product: '',
};