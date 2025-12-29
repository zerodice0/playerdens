import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@clerk/clerk-react'

const PLATFORMS = ['PC', 'PlayStation 5', 'PlayStation 4', 'Xbox Series X|S', 'Xbox One', 'Nintendo Switch']

export function NewReviewPage() {
  const navigate = useNavigate()
  const { isSignedIn } = useAuth()

  const [formData, setFormData] = useState({
    gameSearch: '',
    title: '',
    content: '',
    rating: 7,
    isRecommended: true,
    platform: '',
    playtimeHours: '',
  })

  if (!isSignedIn) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="rounded-xl bg-slate-800/50 p-8 text-center">
          <p className="text-lg text-slate-400">
            리뷰를 작성하려면 로그인이 필요합니다.
          </p>
        </div>
      </div>
    )
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    // TODO: API 호출하여 리뷰 저장
    console.log('Submit review:', formData)
    navigate('/reviews')
  }

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      <h1 className="mb-8 text-3xl font-bold text-white">리뷰 작성</h1>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* 게임 검색 */}
        <div>
          <label className="mb-2 block text-sm font-medium text-slate-300">
            게임 선택 *
          </label>
          <input
            type="text"
            value={formData.gameSearch}
            onChange={(e) => setFormData({ ...formData, gameSearch: e.target.value })}
            placeholder="게임 제목을 검색하세요..."
            className="w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-3 text-white placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
            required
          />
        </div>

        {/* 리뷰 제목 */}
        <div>
          <label className="mb-2 block text-sm font-medium text-slate-300">
            리뷰 제목 *
          </label>
          <input
            type="text"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            placeholder="리뷰 제목을 입력하세요"
            className="w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-3 text-white placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
            required
          />
        </div>

        {/* 리뷰 내용 */}
        <div>
          <label className="mb-2 block text-sm font-medium text-slate-300">
            리뷰 내용 *
          </label>
          <textarea
            value={formData.content}
            onChange={(e) => setFormData({ ...formData, content: e.target.value })}
            placeholder="게임에 대한 솔직한 의견을 작성하세요..."
            rows={8}
            className="w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-3 text-white placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
            required
          />
        </div>

        {/* 평점 */}
        <div>
          <label className="mb-2 block text-sm font-medium text-slate-300">
            평점: {formData.rating}/10
          </label>
          <input
            type="range"
            min="1"
            max="10"
            value={formData.rating}
            onChange={(e) => setFormData({ ...formData, rating: parseInt(e.target.value) })}
            className="w-full accent-indigo-600"
          />
          <div className="flex justify-between text-xs text-slate-500">
            <span>1</span>
            <span>5</span>
            <span>10</span>
          </div>
        </div>

        {/* 추천 여부 */}
        <div>
          <label className="mb-2 block text-sm font-medium text-slate-300">
            이 게임을 추천하시나요? *
          </label>
          <div className="flex gap-4">
            <button
              type="button"
              onClick={() => setFormData({ ...formData, isRecommended: true })}
              className={`flex-1 rounded-lg px-6 py-4 text-center font-medium transition-colors ${
                formData.isRecommended
                  ? 'bg-green-600 text-white'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >
              👍 추천
            </button>
            <button
              type="button"
              onClick={() => setFormData({ ...formData, isRecommended: false })}
              className={`flex-1 rounded-lg px-6 py-4 text-center font-medium transition-colors ${
                !formData.isRecommended
                  ? 'bg-red-600 text-white'
                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
              }`}
            >
              👎 비추천
            </button>
          </div>
        </div>

        {/* 플랫폼 선택 */}
        <div>
          <label className="mb-2 block text-sm font-medium text-slate-300">
            플레이한 플랫폼
          </label>
          <select
            value={formData.platform}
            onChange={(e) => setFormData({ ...formData, platform: e.target.value })}
            className="w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-3 text-white focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
          >
            <option value="">선택하세요</option>
            {PLATFORMS.map((platform) => (
              <option key={platform} value={platform}>
                {platform}
              </option>
            ))}
          </select>
        </div>

        {/* 플레이 시간 */}
        <div>
          <label className="mb-2 block text-sm font-medium text-slate-300">
            플레이 시간 (시간)
          </label>
          <input
            type="number"
            value={formData.playtimeHours}
            onChange={(e) => setFormData({ ...formData, playtimeHours: e.target.value })}
            placeholder="예: 50"
            min="0"
            className="w-full rounded-lg border border-slate-600 bg-slate-800 px-4 py-3 text-white placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
          />
        </div>

        {/* 제출 버튼 */}
        <div className="flex gap-4 pt-4">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="flex-1 rounded-lg border border-slate-600 bg-transparent px-6 py-3 font-medium text-white transition-colors hover:bg-slate-800"
          >
            취소
          </button>
          <button
            type="submit"
            className="flex-1 rounded-lg bg-indigo-600 px-6 py-3 font-medium text-white transition-colors hover:bg-indigo-700"
          >
            리뷰 등록
          </button>
        </div>
      </form>
    </div>
  )
}
