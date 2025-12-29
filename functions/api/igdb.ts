// Cloudflare Workers IGDB 프록시 API
import type { PagesFunction } from '@cloudflare/workers-types'

interface Env {
  DB: D1Database
  TOKEN_CACHE: KVNamespace
  IGDB_CLIENT_ID: string
  IGDB_CLIENT_SECRET: string
}

// IGDB 플랫폼 ID 매핑
type PlatformFilter = 'all' | 'pc' | 'playstation' | 'xbox' | 'nintendo'

const IGDB_PLATFORM_IDS: Record<PlatformFilter, number[]> = {
  all: [],
  pc: [6], // PC (Windows)
  playstation: [167, 48, 9, 8, 7], // PS5, PS4, PS3, PS2, PS1
  xbox: [169, 49, 12, 11], // Xbox Series, Xbox One, Xbox 360, Xbox
  nintendo: [130, 41, 5, 37], // Switch, Wii U, Wii, 3DS
}

// IGDB 응답 타입
interface IGDBGame {
  id: number
  name: string
  slug: string
  cover?: { id: number; image_id: string }
  first_release_date?: number
  total_rating?: number
  platforms?: { id: number; name: string; slug: string }[]
  genres?: { id: number; name: string; slug: string }[]
}

// 앱 Game 타입 (프론트엔드와 호환)
interface Game {
  id: number
  name: string
  slug: string
  backgroundImage: string | null
  released: string | null
  metacritic: number | null
  platforms: { id: number; name: string; slug: string }[]
  genres: { id: number; name: string; slug: string }[]
}

// IGDB 이미지 URL 생성
function getIGDBImageUrl(imageId: string, size: string = 'cover_big'): string {
  return `https://images.igdb.com/igdb/image/upload/t_${size}/${imageId}.jpg`
}

// IGDB 응답을 앱 타입으로 변환
function transformIGDBGame(igdbGame: IGDBGame): Game {
  return {
    id: igdbGame.id,
    name: igdbGame.name,
    slug: igdbGame.slug,
    backgroundImage: igdbGame.cover?.image_id
      ? getIGDBImageUrl(igdbGame.cover.image_id)
      : null,
    released: igdbGame.first_release_date
      ? new Date(igdbGame.first_release_date * 1000).toISOString().split('T')[0]
      : null,
    metacritic: igdbGame.total_rating ? Math.round(igdbGame.total_rating) : null,
    platforms: igdbGame.platforms || [],
    genres: igdbGame.genres || [],
  }
}

// Twitch OAuth2 토큰 발급 및 캐싱
async function getAccessToken(env: Env): Promise<string> {
  // KV에서 캐시된 토큰 확인
  const cached = await env.TOKEN_CACHE.get('igdb_token')
  if (cached) {
    const { token, expiresAt } = JSON.parse(cached)
    // 만료 1분 전까지 유효
    if (Date.now() < expiresAt - 60000) {
      return token
    }
  }

  // 새 토큰 발급
  const response = await fetch(
    `https://id.twitch.tv/oauth2/token?` +
      `client_id=${env.IGDB_CLIENT_ID}&` +
      `client_secret=${env.IGDB_CLIENT_SECRET}&` +
      `grant_type=client_credentials`,
    { method: 'POST' }
  )

  if (!response.ok) {
    throw new Error('Failed to get IGDB access token')
  }

  const data = (await response.json()) as { access_token: string; expires_in: number }

  // KV에 저장 (TTL 설정)
  await env.TOKEN_CACHE.put(
    'igdb_token',
    JSON.stringify({
      token: data.access_token,
      expiresAt: Date.now() + data.expires_in * 1000,
    }),
    { expirationTtl: data.expires_in - 60 }
  )

  return data.access_token
}

// IGDB API 호출 (토큰 만료 시 자동 재발급)
async function fetchIGDB(
  env: Env,
  endpoint: string,
  body: string
): Promise<IGDBGame[]> {
  let token = await getAccessToken(env)

  let response = await fetch(`https://api.igdb.com/v4/${endpoint}`, {
    method: 'POST',
    headers: {
      'Client-ID': env.IGDB_CLIENT_ID,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'text/plain',
    },
    body,
  })

  // 토큰 만료 시 재시도
  if (response.status === 401) {
    await env.TOKEN_CACHE.delete('igdb_token')
    token = await getAccessToken(env)
    response = await fetch(`https://api.igdb.com/v4/${endpoint}`, {
      method: 'POST',
      headers: {
        'Client-ID': env.IGDB_CLIENT_ID,
        Authorization: `Bearer ${token}`,
        'Content-Type': 'text/plain',
      },
      body,
    })
  }

  // Rate limit
  if (response.status === 429) {
    throw new Error('IGDB API rate limit exceeded. Please try again later.')
  }

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`IGDB API error: ${response.status} - ${errorText}`)
  }

  return response.json()
}

// 플랫폼 필터 쿼리 생성
function getPlatformFilter(platform: PlatformFilter): string {
  const ids = IGDB_PLATFORM_IDS[platform]
  if (ids.length === 0) return ''
  return `& platforms = (${ids.join(',')})`
}

// 공통 필드 선택
const GAME_FIELDS =
  'fields id, name, slug, cover.image_id, first_release_date, total_rating, platforms.id, platforms.name, platforms.slug, genres.id, genres.name, genres.slug;'

// 게임 검색
async function searchGames(
  env: Env,
  query: string,
  platform: PlatformFilter,
  page: number,
  pageSize: number
): Promise<{ games: Game[]; hasMore: boolean }> {
  const offset = (page - 1) * pageSize
  const platformFilter = getPlatformFilter(platform)

  // 1개 더 요청해서 hasMore 판단
  const body = `
    ${GAME_FIELDS}
    search "${query}";
    where version_parent = null ${platformFilter};
    limit ${pageSize + 1};
    offset ${offset};
  `

  const results = await fetchIGDB(env, 'games', body)
  const hasMore = results.length > pageSize
  const games = results.slice(0, pageSize).map(transformIGDBGame)

  return { games, hasMore }
}

// 인기 게임 목록
async function getPopularGames(
  env: Env,
  platform: PlatformFilter,
  page: number,
  pageSize: number
): Promise<{ games: Game[]; hasMore: boolean }> {
  const offset = (page - 1) * pageSize
  const platformFilter = getPlatformFilter(platform)

  const body = `
    ${GAME_FIELDS}
    where total_rating >= 80 & total_rating_count >= 10 & version_parent = null ${platformFilter};
    sort total_rating desc;
    limit ${pageSize + 1};
    offset ${offset};
  `

  const results = await fetchIGDB(env, 'games', body)
  const hasMore = results.length > pageSize
  const games = results.slice(0, pageSize).map(transformIGDBGame)

  return { games, hasMore }
}

// 최신 게임 목록
async function getRecentGames(
  env: Env,
  platform: PlatformFilter,
  page: number,
  pageSize: number
): Promise<{ games: Game[]; hasMore: boolean }> {
  const offset = (page - 1) * pageSize
  const platformFilter = getPlatformFilter(platform)

  // 1년 전 Unix timestamp
  const oneYearAgo = Math.floor(Date.now() / 1000) - 365 * 24 * 60 * 60
  const now = Math.floor(Date.now() / 1000)

  const body = `
    ${GAME_FIELDS}
    where first_release_date >= ${oneYearAgo} & first_release_date <= ${now} & version_parent = null ${platformFilter};
    sort first_release_date desc;
    limit ${pageSize + 1};
    offset ${offset};
  `

  const results = await fetchIGDB(env, 'games', body)
  const hasMore = results.length > pageSize
  const games = results.slice(0, pageSize).map(transformIGDBGame)

  return { games, hasMore }
}

// 게임 상세 조회
async function getGameById(env: Env, id: number): Promise<Game | null> {
  const body = `
    ${GAME_FIELDS}
    where id = ${id};
  `

  const results = await fetchIGDB(env, 'games', body)
  return results.length > 0 ? transformIGDBGame(results[0]) : null
}

// 게임 slug로 조회
async function getGameBySlug(env: Env, slug: string): Promise<Game | null> {
  const body = `
    ${GAME_FIELDS}
    where slug = "${slug}";
  `

  const results = await fetchIGDB(env, 'games', body)
  return results.length > 0 ? transformIGDBGame(results[0]) : null
}

// JSON 응답 헬퍼
function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

// 에러 응답 헬퍼
function errorResponse(message: string, status = 400): Response {
  return jsonResponse({ error: message }, status)
}

// GET /api/igdb 핸들러
export const onRequestGet: PagesFunction<Env> = async (context) => {
  const url = new URL(context.request.url)
  const action = url.searchParams.get('action')

  if (!action) {
    return errorResponse('Missing required parameter: action')
  }

  // 공통 파라미터
  const platform = (url.searchParams.get('platform') || 'all') as PlatformFilter
  const page = parseInt(url.searchParams.get('page') || '1', 10)
  const pageSize = parseInt(url.searchParams.get('pageSize') || '20', 10)

  try {
    switch (action) {
      case 'search': {
        const query = url.searchParams.get('query')
        if (!query) {
          return errorResponse('Missing required parameter: query')
        }
        const result = await searchGames(context.env, query, platform, page, pageSize)
        return jsonResponse(result)
      }

      case 'popular': {
        const result = await getPopularGames(context.env, platform, page, pageSize)
        return jsonResponse(result)
      }

      case 'recent': {
        const result = await getRecentGames(context.env, platform, page, pageSize)
        return jsonResponse(result)
      }

      case 'game': {
        const id = url.searchParams.get('id')
        const slug = url.searchParams.get('slug')

        if (id) {
          const game = await getGameById(context.env, parseInt(id, 10))
          if (!game) {
            return errorResponse('Game not found', 404)
          }
          return jsonResponse({ game })
        }

        if (slug) {
          const game = await getGameBySlug(context.env, slug)
          if (!game) {
            return errorResponse('Game not found', 404)
          }
          return jsonResponse({ game })
        }

        return errorResponse('Missing required parameter: id or slug')
      }

      default:
        return errorResponse(`Unknown action: ${action}`)
    }
  } catch (error) {
    console.error('IGDB API Error:', error)
    return errorResponse(
      error instanceof Error ? error.message : 'Internal server error',
      500
    )
  }
}
