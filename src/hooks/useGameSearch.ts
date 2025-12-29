import { useQuery } from '@tanstack/react-query'
import { searchGames, getPopularGames, getRecentGames } from '../lib/api/igdb'
import type { PlatformFilter } from '../types'

export function useGameSearch(
  query: string,
  options: {
    platform?: PlatformFilter
    page?: number
    pageSize?: number
    enabled?: boolean
  } = {}
) {
  const { platform = 'all', page = 1, pageSize = 20, enabled = true } = options

  return useQuery({
    queryKey: ['games', 'search', query, platform, page, pageSize],
    queryFn: () => searchGames(query, { platform, page, pageSize }),
    enabled: enabled && query.length >= 2, // 최소 2글자 이상일 때만 검색
    staleTime: 1000 * 60 * 5, // 5분간 캐시 유지
    placeholderData: (previousData) => previousData, // 이전 데이터 유지
  })
}

export function usePopularGames(
  options: {
    page?: number
    pageSize?: number
  } = {}
) {
  const { page = 1, pageSize = 20 } = options

  return useQuery({
    queryKey: ['games', 'popular', page, pageSize],
    queryFn: () => getPopularGames({ page, pageSize }),
    staleTime: 1000 * 60 * 10, // 10분간 캐시 유지
  })
}

export function useRecentGames(
  options: {
    page?: number
    pageSize?: number
  } = {}
) {
  const { page = 1, pageSize = 20 } = options

  return useQuery({
    queryKey: ['games', 'recent', page, pageSize],
    queryFn: () => getRecentGames({ page, pageSize }),
    staleTime: 1000 * 60 * 10, // 10분간 캐시 유지
  })
}
