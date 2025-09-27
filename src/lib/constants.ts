// Game configuration constants
export const GAME_TYPES = {
  FIVE_ZERO_ONE: '501',
  CRICKET: 'cricket',
  AROUND_THE_CLOCK: 'around_the_clock'
} as const;

export const MAX_PLAYERS = 6;
export const MIN_PLAYERS = 2;
export const MAX_THROWS_PER_TURN = 3;

// Dartboard configuration
export const DARTBOARD_CONFIG = {
  BULLSEYE_RADIUS: 0.05,
  OUTER_BULL_RADIUS: 0.1,
  TRIPLE_INNER_RADIUS: 0.25,
  TRIPLE_OUTER_RADIUS: 0.3,
  DOUBLE_INNER_RADIUS: 0.45,
  DOUBLE_OUTER_RADIUS: 0.5,
  NUMBERS: [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5]
};

// Detection configuration
export const DETECTION_CONFIG = {
  DARKNESS_THRESHOLD: 100,
  MIN_RADIUS: 5,
  MAX_RADIUS: 20,
  SCAN_STEP: 10,
  MIN_DARK_PIXEL_RATIO: 0.6
};

// Camera configuration
export const CAMERA_CONFIG = {
  IDEAL_WIDTH: 1280,
  IDEAL_HEIGHT: 720,
  FACING_MODE: 'environment'
};