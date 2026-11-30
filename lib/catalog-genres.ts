export const MANGA_SOURCES = ['atsumaru', 'mangadex', 'anilist', 'weebcentral'] as const;
export type MangaSource = typeof MANGA_SOURCES[number];

export const MANGA_GENRES = [
  'Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy', 'Historical', 'Horror',
  'Martial Arts', 'Mystery', 'Psychological', 'Romance', 'Sci-Fi', 'Slice of Life',
  'Supernatural', 'Tragedy',
] as const;

export const NOVEL_GENRES = [
  'Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy', 'Game', 'Harem',
  'Historical', 'Horror', 'Martial Arts', 'Mystery', 'Psychological',
  'Reincarnation', 'Romance', 'Sci-Fi', 'Slice of Life', 'Sports',
  'Supernatural', 'System', 'Tragedy', 'Wuxia', 'Xianxia', 'Xuanhuan',
] as const;
