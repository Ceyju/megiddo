'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { MANGA_SOURCES, type MangaSource } from '@/lib/catalog-genres';

const OPTIONS: Array<{ id: MangaSource; label: string }> = [
  { id: 'weebcentral', label: 'Weeb Central' },
  { id: 'atsumaru', label: 'Atsumaru' },
  { id: 'anilist', label: 'AniList' },
  { id: 'mangadex', label: 'MangaDex' },
];

export default function MangaSourceSelect() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const requested = params.get('source') as MangaSource | null;
  const detailSource = MANGA_SOURCES.find(source =>
    pathname.startsWith(`/manga/${source}:`) || pathname.startsWith(`/manga/${source}%3A`));
  const catalog = pathname === '/manga' || pathname === '/manga/search';
  let current = detailSource ?? (catalog && requested && MANGA_SOURCES.includes(requested) ? requested : catalog ? 'atsumaru' : 'mangadex');
  // Title search currently uses MangaDex for AniList's catalog.
  if (pathname === '/manga/search' && current === 'anilist') current = 'mangadex';

  return (
    <>
      <label className="sr-only" htmlFor="manga-source">Manga source</label>
      <select id="manga-source" className="manga-source-select" value={current}
        onChange={event => router.push(`/manga?source=${event.target.value}`)}>
        {OPTIONS.map(source => <option key={source.id} value={source.id}>{source.label}</option>)}
      </select>
    </>
  );
}
