'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import AnimeGrid from '@/components/AnimeGrid';
import { ANIME_GENRES } from '@/lib/anime-genres';
import type { AniListAnime, AniListPageInfo } from '@/types';

type Genre = typeof ANIME_GENRES[number];

export default function AnimeGenreBrowser({ children }: { children: ReactNode }) {
  const [genre, setGenre] = useState<Genre | null>(null);
  const [results, setResults] = useState<AniListAnime[]>([]);
  const [page, setPage] = useState(0);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const requestRef = useRef<AbortController | null>(null);

  useEffect(() => () => requestRef.current?.abort(), []);

  async function fetchGenre(selected: Genre, nextPage: number, append: boolean) {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    setLoading(true);
    setError(false);

    try {
      const params = new URLSearchParams({ genres: selected, page: String(nextPage), perPage: '24' });
      const response = await fetch('/api/search?' + params, { signal: controller.signal });
      if (!response.ok) throw new Error('Genre search failed');
      const data: { media: AniListAnime[]; pageInfo: AniListPageInfo } = await response.json();
      if (controller.signal.aborted || requestRef.current !== controller) return;

      setResults(previous => append ? [...previous, ...data.media] : data.media);
      setPage(nextPage);
      setHasNextPage(data.pageInfo.hasNextPage && nextPage < 100);
    } catch {
      if (!controller.signal.aborted && requestRef.current === controller) setError(true);
    } finally {
      if (!controller.signal.aborted && requestRef.current === controller) setLoading(false);
    }
  }

  function selectGenre(selected: Genre | null) {
    if (selected === genre) return;
    requestRef.current?.abort();
    requestRef.current = null;
    setGenre(selected);
    setResults([]);
    setPage(0);
    setHasNextPage(false);
    setError(false);
    setLoading(false);
    if (selected) void fetchGenre(selected, 1, false);
  }

  return (
    <>
      <div className="genre-picker page-gutter" role="group" aria-label="Filter anime by genre">
        {([null, ...ANIME_GENRES] as const).map(option => (
          <button
            key={option ?? 'All'}
            type="button"
            className="genre-button"
            aria-pressed={genre === option}
            aria-controls="anime-genre-results"
            onClick={() => selectGenre(option)}
          >
            {option ?? 'All'}
          </button>
        ))}
      </div>

      <div id="anime-genre-results" className="page-gutter w-full mx-auto py-12 flex flex-col gap-14" aria-busy={loading}>
        {genre === null ? children : (
          <>
            {results.length > 0 && <AnimeGrid title={`${genre.toUpperCase()} ANIME`} anime={results} />}
            {loading && (
              <div role="status" className="flex justify-center py-12">
                <span aria-hidden="true" className="h-10 w-10 rounded-full border-[3px] border-[var(--border-2)] border-t-[var(--red)] motion-safe:animate-spin" />
                <span className="sr-only">Loading {genre} anime…</span>
              </div>
            )}
            {error ? (
              <div role="alert" className="flex flex-col items-center gap-4 py-8 text-center">
                <p>{results.length ? 'More anime could not be loaded.' : 'Anime could not be loaded.'} Please try again.</p>
                <button type="button" className="editorial-button" onClick={() => void fetchGenre(genre, page + 1, page > 0)}>Retry</button>
              </div>
            ) : !loading && results.length === 0 ? (
              <div role="status" className="py-8 text-center">
                <h2>No {genre} anime found</h2>
                <p>Try another genre or select All.</p>
              </div>
            ) : hasNextPage && (
              <div className="flex justify-center">
                <button type="button" className="editorial-button" disabled={loading} onClick={() => void fetchGenre(genre, page + 1, true)}>
                  Load More
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
