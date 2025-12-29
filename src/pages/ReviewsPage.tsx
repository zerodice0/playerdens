import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { SortOption } from '../types'

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'recent', label: '최신순' },
  { value: 'popular', label: '인기순' },
  { value: 'rating', label: '평점순' },
  { value: 'recommended', label: '추천순' },
]

export function ReviewsPage() {
  const [sortBy, setSortBy] = useState<SortOption>('recent')

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold text-white">리뷰</h1>

        {/* 정렬 옵션 */}
        <div className="flex gap-2">
          {SORT_OPTIONS.map((option) => (
            <button
              key={option.value}
              onClick={() => setSortBy(option.value)}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
                sortBy === option.value
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* 리뷰 목록 플레이스홀더 */}
      <div className="rounded-xl bg-slate-800/50 p-8 text-center">
        <p className="mb-4 text-lg text-slate-400">
          아직 작성된 리뷰가 없습니다.
        </p>
        <Link
          to="/reviews/new"
          className="inline-block rounded-lg bg-indigo-600 px-6 py-3 font-medium text-white transition-colors hover:bg-indigo-700"
        >
          첫 번째 리뷰 작성하기
        </Link>
      </div>
    </div>
  )
}
