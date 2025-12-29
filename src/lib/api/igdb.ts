import type { Game, PlatformFilter } from '../../types'

// IGDB 프록시 API URL (Cloudflare Workers)
const IGDB_PROXY_URL = '/api/igdb'

// API 응답 타입
interface GamesResponse {
  games: Game[]
  hasMore: boolean
}

interface GameResponse {
  game: Game
}

// API 요청 헬퍼
async function fetchIGDB<T>(params: Record<string, string>): Promise<T> {
  const url = new URL(IGDB_PROXY_URL, window.location.origin)

  Object.entries(params).forEach(([key, value]) => {
    if (value) {
      url.searchParams.set(key, value)
    }
  })

  const response = await fetch(url.toString())

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }))
    throw new Error(error.error || `API error: ${response.status}`)
  }

  return response.json()
}

// 게임 검색
export async function searchGames(
  query: string,
  options: {
    platform?: PlatformFilter
    page?: number
    pageSize?: number
  } = {}
): Promise<{ games: Game[]; total: number; hasMore: boolean }> {
  const { platform = 'all', page = 1, pageSize = 20 } = options

  const response = await fetchIGDB<GamesResponse>({
    action: 'search',
    query,
    platform,
    page: page.toString(),
    pageSize: pageSize.toString(),
  })

  return {
    games: response.games,
    total: response.games.length, // IGDB는 total을 제공하지 않음
    hasMore: response.hasMore,
  }
}

// 게임 상세 정보 조회
export async function getGameById(id: number): Promise<Game> {
  const response = await fetchIGDB<GameResponse>({
    action: 'game',
    id: id.toString(),
  })

  return response.game
}

// 게임 slug로 조회
export async function getGameBySlug(slug: string): Promise<Game> {
  const response = await fetchIGDB<GameResponse>({
    action: 'game',
    slug,
  })

  return response.game
}

// 인기 게임 목록
export async function getPopularGames(
  options: {
    platform?: PlatformFilter
    page?: number
    pageSize?: number
  } = {}
): Promise<{ games: Game[]; total: number; hasMore: boolean }> {
  const { platform = 'all', page = 1, pageSize = 20 } = options

  const response = await fetchIGDB<GamesResponse>({
    action: 'popular',
    platform,
    page: page.toString(),
    pageSize: pageSize.toString(),
  })

  return {
    games: response.games,
    total: response.games.length,
    hasMore: response.hasMore,
  }
}

// 최신 게임 목록
export async function getRecentGames(
  options: {
    platform?: PlatformFilter
    page?: number
    pageSize?: number
  } = {}
): Promise<{ games: Game[]; total: number; hasMore: boolean }> {
  const { platform = 'all', page = 1, pageSize = 20 } = options

  const response = await fetchIGDB<GamesResponse>({
    action: 'recent',
    platform,
    page: page.toString(),
    pageSize: pageSize.toString(),
  })

  return {
    games: response.games,
    total: response.games.length,
    hasMore: response.hasMore,
  }
}
