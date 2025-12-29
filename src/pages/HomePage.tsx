import { Link } from 'react-router-dom'
import { SignedIn, SignedOut, SignInButton } from '@clerk/clerk-react'

export function HomePage() {
  return (
    <div className="flex flex-col">
      {/* 히어로 섹션 */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-900 to-slate-900 py-24">
        <div className="container mx-auto px-4 text-center">
          <h1 className="mb-6 text-5xl font-bold tracking-tight text-white md:text-6xl">
            게임 리뷰를 공유하세요
          </h1>
          <p className="mx-auto mb-10 max-w-2xl text-lg text-slate-300">
            Playerdens에서 좋아하는 게임에 대한 솔직한 리뷰를 작성하고,
            다른 플레이어들의 의견을 확인하세요.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link
              to="/games"
              className="rounded-lg bg-indigo-600 px-8 py-3 text-lg font-semibold text-white transition-colors hover:bg-indigo-700"
            >
              게임 검색하기
            </Link>
            <SignedOut>
              <SignInButton mode="modal">
                <button className="rounded-lg border border-slate-500 bg-transparent px-8 py-3 text-lg font-semibold text-white transition-colors hover:bg-slate-800">
                  시작하기
                </button>
              </SignInButton>
            </SignedOut>
            <SignedIn>
              <Link
                to="/reviews/new"
                className="rounded-lg border border-slate-500 bg-transparent px-8 py-3 text-lg font-semibold text-white transition-colors hover:bg-slate-800"
              >
                리뷰 작성하기
              </Link>
            </SignedIn>
          </div>
        </div>
      </section>

      {/* 기능 소개 섹션 */}
      <section className="bg-slate-800 py-20">
        <div className="container mx-auto px-4">
          <h2 className="mb-12 text-center text-3xl font-bold text-white">
            주요 기능
          </h2>
          <div className="grid gap-8 md:grid-cols-3">
            {/* 게임 검색 */}
            <div className="rounded-xl bg-slate-700/50 p-6">
              <div className="mb-4 text-4xl">🔍</div>
              <h3 className="mb-2 text-xl font-semibold text-white">
                게임 검색
              </h3>
              <p className="text-slate-400">
                Steam, PlayStation, Xbox, Nintendo 등 다양한 플랫폼의 게임을
                검색하고 정보를 확인하세요.
              </p>
            </div>

            {/* 리뷰 작성 */}
            <div className="rounded-xl bg-slate-700/50 p-6">
              <div className="mb-4 text-4xl">✍️</div>
              <h3 className="mb-2 text-xl font-semibold text-white">
                리뷰 작성
              </h3>
              <p className="text-slate-400">
                플레이한 게임에 대한 솔직한 리뷰를 작성하고 추천 여부를
                공유하세요.
              </p>
            </div>

            {/* 추천 시스템 */}
            <div className="rounded-xl bg-slate-700/50 p-6">
              <div className="mb-4 text-4xl">👍</div>
              <h3 className="mb-2 text-xl font-semibold text-white">
                추천 시스템
              </h3>
              <p className="text-slate-400">
                다른 플레이어들의 추천 비율을 확인하고 게임 구매 결정에
                참고하세요.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA 섹션 */}
      <section className="bg-slate-900 py-20">
        <div className="container mx-auto px-4 text-center">
          <h2 className="mb-4 text-3xl font-bold text-white">
            지금 바로 시작하세요
          </h2>
          <p className="mx-auto mb-8 max-w-xl text-slate-400">
            무료로 가입하고 게임 커뮤니티의 일원이 되세요.
          </p>
          <SignedOut>
            <SignInButton mode="modal">
              <button className="rounded-lg bg-indigo-600 px-8 py-3 text-lg font-semibold text-white transition-colors hover:bg-indigo-700">
                무료로 가입하기
              </button>
            </SignInButton>
          </SignedOut>
          <SignedIn>
            <Link
              to="/reviews"
              className="inline-block rounded-lg bg-indigo-600 px-8 py-3 text-lg font-semibold text-white transition-colors hover:bg-indigo-700"
            >
              리뷰 둘러보기
            </Link>
          </SignedIn>
        </div>
      </section>
    </div>
  )
}
