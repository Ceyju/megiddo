'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import MangaCard from '@/components/MangaCard';
import NovelCard from '@/components/NovelReleaseCard';
import MediaCardGrid from '@/components/MediaCardGrid';
import { MANGA_GENRES, NOVEL_GENRES, type MangaSource } from '@/lib/catalog-genres';
import type { MDManga } from '@/lib/mangadex';
import type { NFListNovel } from '@/lib/novelfire';

type Item = MDManga | NFListNovel;

export default function CatalogGenreBrowser({ kind, source, children }: {
  kind: 'manga' | 'novels';
  source?: MangaSource;
  children: ReactNode;
}) {
  const [genre, setGenre] = useState<string | null>(null);
  const [results, setResults] = useState<Item[]>([]);
  const [page, setPage] = useState(0);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const requestRef = useRef<AbortController | null>(null);
  const genres = kind === 'manga' ? MANGA_GENRES : NOVEL_GENRES;
  const resultsId = `${kind}-genre-results`;

  useEffect(() => () => requestRef.current?.abort(), []);

  async function fetchGenre(selected: string, nextPage: number, append: boolean) {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    setLoading(true);
    setError(false);
    try {
      const params = new URLSearchParams({ kind, genre: selected, page: String(nextPage) });
      if (source) params.set('source', source);
      const response = await fetch('/api/catalog/genre?' + params, { signal: controller.signal });
      if (!response.ok) throw new Error('Genre search failed');
      const data: { items: Item[]; hasNextPage: boolean } = await response.json();
      if (controller.signal.aborted || requestRef.current !== controller) return;
      setResults(previous => append
        ? [...new Map([...previous, ...data.items].map(item => ['id' in item ? item.id : item.slug, item])).values()]
        : data.items);
      setPage(nextPage);
      setHasNextPage(data.hasNextPage && nextPage < 100);
    } catch {
      if (!controller.signal.aborted && requestRef.current === controller) setError(true);
    } finally {
      if (!controller.signal.aborted && requestRef.current === controller) setLoading(false);
    }
  }

  function selectGenre(selected: string | null) {
    if (selected === genre) return;
    requestRef.current?.abort();
    requestRef.current = null;
    setGenre(selected);
    setResults([]);
    setPage(0);
    setHasNextPage(false);
    setLoading(false);
    setError(false);
    if (selected) void fetchGenre(selected, 1, false);
  }

  return (
    <>
      <div className="genre-picker page-gutter" role="group" aria-label={`Filter ${kind} by genre`}>
        {([null, ...genres]).map(option => (
          <button key={option ?? 'All'} type="button" className="genre-button"
            aria-pressed={genre === option} aria-controls={resultsId} onClick={() => selectGenre(option)}>
            {option ?? 'All'}
          </button>
        ))}
      </div>
      <div id={resultsId} className="page-gutter py-12" aria-busy={loading}>
        {genre === null ? children : (
          <>
            {results.length > 0 && (
              <section>
                <h2 className="genre-results-heading">{genre} {kind}</h2>
                <MediaCardGrid>
                  {results.map((item, index) => 'id' in item
                    ? <MangaCard key={item.id} manga={item} />
                    : <NovelCard key={item.slug} volume={item} index={index} />)}
                </MediaCardGrid>
              </section>
            )}
            {loading && (
              <div role="status" className="flex justify-center py-12">
                <span aria-hidden="true" className="h-10 w-10 rounded-full border-[3px] border-[var(--border-2)] border-t-[var(--red)] motion-safe:animate-spin" />
                <span className="sr-only">Loading {genre} {kind}…</span>
              </div>
            )}
            {error ? (
              <div role="alert" className="flex flex-col items-center gap-4 py-8 text-center">
                <p>{results.length ? 'More titles could not be loaded.' : 'Titles could not be loaded.'} Please try again.</p>
                <button type="button" className="editorial-button" onClick={() => void fetchGenre(genre, page + 1, page > 0)}>Retry</button>
              </div>
            ) : !loading && results.length === 0 ? (
              <div role="status" className="py-8 text-center">
                <h2>No {genre} {kind} found</h2>
                <p>Try another genre or select All.</p>
              </div>
            ) : hasNextPage && (
              <div className="flex justify-center mt-10">
                <button type="button" className="editorial-button" disabled={loading} onClick={() => void fetchGenre(genre, page + 1, true)}>Load More</button>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
