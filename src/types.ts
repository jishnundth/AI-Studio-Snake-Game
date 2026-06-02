export interface Position {
  x: number;
  y: number;
}

export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export type GameState = 'IDLE' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  alpha: number;
  size: number;
  life: number;
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  genre: string;
  bpm: number;
  duration: string;
  color: string; // The neon theme color for this track
  description: string;
}

export interface PlayerState {
  isPlaying: boolean;
  activeTrackId: string;
  volume: number;
  currentTime: number; // in seconds
  speed: number; // playback multiplier
}
