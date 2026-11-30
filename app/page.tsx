import { getTrending, getPopular, getSeasonalAnime, getCurrentSeason } from "@/lib/anilist";
import AnimeHeroCarousel from "@/components/AnimeHeroCarousel";
import AnimeGrid from "@/components/AnimeGrid";
import AnimeGenreBrowser from '@/components/AnimeGenreBrowser';
import { ANIME_GENRES } from '@/lib/anime-genres';
import ProviderUnavailable from '@/components/ProviderUnavailable';
import { UpstreamError } from '@/lib/server/outbound';
import { connection } from 'next/server';
import { unstable_rethrow } from 'next/navigation';

export const revalidate = 3600;

export default async function HomePage() {
  await connection();
  const { season, year } = getCurrentSeason();

  let discovery;
  try {
    discovery = await Promise.all([
      getTrending(1, 20),
      getPopular(1, 18),
      getSeasonalAnime(season, year, 1, 18),
    ]);
  } catch (error) {
    unstable_rethrow(error);
    if (!(error instanceof UpstreamError)) throw error;
    return <main><ProviderUnavailable title="Anime library temporarily unavailable"
      message="Anime data cannot be loaded right now. Please retry shortly or browse another library."
      backHref="/manga" backLabel="Browse manga" retryHref="/" /></main>;
  }
  const [trending, popular, seasonal] = discovery;

  return (
    <main>
      {/* Hero */}
      <AnimeHeroCarousel items={trending.media.slice(0, 8)} />

      <div
        aria-hidden="true"
        className="overflow-hidden py-3 border-t"
        style={{ borderColor: 'var(--border)', background: 'var(--ink-2)' }}
      >
        <div className="marquee-inner">
          {[...ANIME_GENRES, ...ANIME_GENRES].map((name, index) => (
            <span
              key={index}
              style={{
                fontFamily: 'var(--font-condensed, Arial)',
                fontSize: '0.65rem',
                letterSpacing: '0.16em',
                color: 'var(--muted)',
                padding: '0 20px',
                whiteSpace: 'nowrap',
                textTransform: 'uppercase',
              }}
            >
              {name}
              <span style={{ color: 'var(--red)', marginLeft: '20px' }}>·</span>
            </span>
          ))}
        </div>
      </div>

      <AnimeGenreBrowser>
        <AnimeGrid title="TRENDING NOW" anime={trending.media.slice(1)} />
        <AnimeGrid
          title={`${season} ${year}`}
          anime={seasonal.media}
        />
        <AnimeGrid title="ALL-TIME POPULAR" anime={popular.media} />
      </AnimeGenreBrowser>
    </main>
  );
}
