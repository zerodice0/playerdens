import { useState, useEffect } from 'react'
import { useGameSearch, usePopularGames } from '../hooks'
import { GameCard } from '../components/games'
import type { PlatformFilter } from '../types'

const PLATFORM_OPTIONS: { value: PlatformFilter; label: string }[] = [
  { value: 'all', label: '전체' },
  { value: 'pc', label: 'PC' },
  { value: 'playstation', label: 'PlayStation' },
  { value: 'xbox', label: 'Xbox' },
  { value: 'nintendo', label: 'Nintendo' },
]

export function GamesPage() {
  const [searchInput, setSearchInput] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [selectedPlatform, setSelectedPlatform] = useState<PlatformFilter>('all')
  const [page, setPage] = useState(1)

  // 검색어 debounce (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput)
      setPage(1) // 검색어 변경 시 페이지 리셋
    }, 300)
    return () => clearTimeout(timer)
  }, [searchInput])

  // 플랫폼 변경 시 페이지 리셋
  useEffect(() => {
    setPage(1)
  }, [selectedPlatform])

  // 검색 쿼리
  const {
    data: searchData,
    isLoading: isSearchLoading,
    error: searchError,
  } = useGameSearch(debouncedQuery, {
    platform: selectedPlatform,
    page,
    pageSize: 20,
    enabled: debouncedQuery.length >= 2,
  })

  // 인기 게임 (검색어가 없을 때 표시)
  const {
    data: popularData,
    isLoading: isPopularLoading,
  } = usePopularGames({ page, pageSize: 20 })

  // 현재 표시할 데이터 결정
  const isSearchMode = debouncedQuery.length >= 2
  const currentData = isSearchMode ? searchData : popularData
  const isLoading = isSearchMode ? isSearchLoading : isPopularLoading
  const games = currentData?.games || []
  const hasMore = currentData?.hasMore || false
  const total = currentData?.total || 0

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="mb-8 text-3xl font-bold text-white">게임 검색</h1>

      {/* 검색 폼 */}
      <div className="mb-8">
        <div className="flex flex-col gap-4 md:flex-row">
          {/* 검색 입력 */}
          <div className="flex-1">
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="게임 제목을 검색하세요... (최소 2글자)"
              className="w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-3 text-white placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
            />
          </div>

          {/* 플랫폼 필터 */}
          <div className="flex flex-wrap gap-2">
            {PLATFORM_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setSelectedPlatform(option.value)}
                className={`rounded-lg px-4 py-3 text-sm font-medium transition-colors ${
                  selectedPlatform === option.value
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 검색 결과 헤더 */}
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-semibold text-white">
          {isSearchMode ? `"${debouncedQuery}" 검색 결과` : '인기 게임'}
        </h2>
        {total > 0 && (
          <span className="text-sm text-slate-400">
            총 {total.toLocaleString()}개
          </span>
        )}
      </div>

      {/* 에러 표시 */}
      {searchError && (
        <div className="mb-6 rounded-lg bg-red-900/50 p-4 text-red-200">
          <p>게임 데이터를 불러올 수 없습니다. 잠시 후 다시 시도해주세요.</p>
          <p className="mt-1 text-sm text-red-300">
            {searchError instanceof Error ? searchError.message : '알 수 없는 오류'}
          </p>
        </div>
      )}

      {/* 로딩 상태 */}
      {isLoading && (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[...Array(8)].map((_, i) => (
            <div
              key={i}
              className="animate-pulse overflow-hidden rounded-xl bg-slate-800"
            >
              <div className="aspect-video bg-slate-700" />
              <div className="p-4">
                <div className="mb-2 h-6 rounded bg-slate-700" />
                <div className="h-4 w-1/2 rounded bg-slate-700" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 게임 목록 */}
      {!isLoading && games.length > 0 && (
        <>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {games.map((game) => (
              <GameCard
                key={game.id}
                game={game}
                onClick={() => {
                  // TODO: 게임 상세 페이지로 이동
                  console.log('Game clicked:', game)
                }}
              />
            ))}
          </div>

          {/* 페이지네이션 */}
          <div className="mt-8 flex items-center justify-center gap-4">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="rounded-lg bg-slate-700 px-4 py-2 text-white transition-colors hover:bg-slate-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              이전
            </button>
            <span className="text-slate-400">
              {page} 페이지
            </span>
            <button
              onClick={() => setPage((p) => p + 1)}
              disabled={!hasMore}
              className="rounded-lg bg-slate-700 px-4 py-2 text-white transition-colors hover:bg-slate-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              다음
            </button>
          </div>
        </>
      )}

      {/* 검색 결과 없음 */}
      {!isLoading && games.length === 0 && isSearchMode && (
        <div className="rounded-xl bg-slate-800/50 p-8 text-center">
          <p className="text-lg text-slate-400">
            "{debouncedQuery}"에 대한 검색 결과가 없습니다.
          </p>
          <p className="mt-2 text-sm text-slate-500">
            다른 검색어를 입력하거나 플랫폼 필터를 변경해보세요.
          </p>
        </div>
      )}

      {/* 초기 상태 (검색어 미입력) */}
      {!isLoading && games.length === 0 && !isSearchMode && !popularData && (
        <div className="rounded-xl bg-slate-800/50 p-8 text-center">
          <p className="text-lg text-slate-400">
            게임을 검색하여 리뷰를 확인하거나 새 리뷰를 작성하세요.
          </p>
          <p className="mt-2 text-sm text-slate-500">
            IGDB에서 제공하는 수십만 개의 게임 데이터를 검색할 수 있습니다.
          </p>
        </div>
      )}
    </div>
  )
}
