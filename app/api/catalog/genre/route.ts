import { NextRequest, NextResponse } from 'next/server';
import { MANGA_GENRES, MANGA_SOURCES, NOVEL_GENRES, type MangaSource } from '@/lib/catalog-genres';
import { browseAtsumaruGenre } from '@/lib/atsumaru';
import { browseMangaDexGenre } from '@/lib/mangadex';
import { browseAniListMangaGenre } from '@/lib/anilist';
import { browseWeebCentralGenre, reportWeebCentralFailure } from '@/lib/weebcentral';
import { browseNovelsByGenre } from '@/lib/novelfire';
import { boundedInteger } from '@/lib/server/validation';
import { apiError, rateLimitError, upstreamApiError, ValidationError } from '@/lib/server/api';
import { checkRateLimit, rateLimitHeaders } from '@/lib/server/rate-limit';

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const source = params.get('source') ?? 'atsumaru';
  try {
    const rate = await checkRateLimit(request, 'search');
    const headers = rateLimitHeaders(rate);
    if (!rate.allowed) return rateLimitError(rate, 'Too many catalog requests', headers);
    const kind = params.get('kind');
    if (kind !== 'manga' && kind !== 'novels') throw new ValidationError('Choose manga or novels');
    const genre = params.get('genre') ?? '';
    const genres: readonly string[] = kind === 'manga' ? MANGA_GENRES : NOVEL_GENRES;
    if (!genres.includes(genre)) throw new ValidationError('Unknown genre');
    const page = boundedInteger(params.get('page'), 'page', 1, 1, 100);
    if (kind === 'novels') return NextResponse.json(await browseNovelsByGenre(genre, page), { headers });
    if (!MANGA_SOURCES.includes(source as MangaSource)) throw new ValidationError('Unknown manga source');
    const browse = {
      atsumaru: browseAtsumaruGenre, mangadex: browseMangaDexGenre,
      anilist: browseAniListMangaGenre, weebcentral: browseWeebCentralGenre,
    }[source as MangaSource];
    return NextResponse.json(await browse(genre, page), { headers });
  } catch (error) {
    if (error instanceof ValidationError) return apiError(error.code, error.message, 400);
    if (params.get('kind') === 'manga' && source === 'weebcentral') reportWeebCentralFailure(error, 'search');
    console.error('Genre catalog failed', error instanceof Error ? error.name : 'unknown');
    return upstreamApiError(error, 'Genre catalog is temporarily unavailable');
  }
}
