import { Link } from 'react-router-dom'
import { SignedIn, SignedOut, UserButton, SignInButton } from '@clerk/clerk-react'

export function Header() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-700 bg-slate-900/95 backdrop-blur supports-[backdrop-filter]:bg-slate-900/75">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        {/* 로고 */}
        <Link to="/" className="flex items-center gap-2">
          <span className="text-2xl">🎮</span>
          <span className="text-xl font-bold text-white">Playerdens</span>
        </Link>

        {/* 네비게이션 */}
        <nav className="hidden md:flex items-center gap-6">
          <Link
            to="/games"
            className="text-sm font-medium text-slate-300 transition-colors hover:text-white"
          >
            게임 검색
          </Link>
          <Link
            to="/reviews"
            className="text-sm font-medium text-slate-300 transition-colors hover:text-white"
          >
            리뷰
          </Link>
          <SignedIn>
            <Link
              to="/reviews/new"
              className="text-sm font-medium text-slate-300 transition-colors hover:text-white"
            >
              리뷰 작성
            </Link>
          </SignedIn>
        </nav>

        {/* 사용자 메뉴 */}
        <div className="flex items-center gap-4">
          <SignedIn>
            <UserButton
              afterSignOutUrl="/"
              appearance={{
                elements: {
                  avatarBox: 'w-9 h-9',
                },
              }}
            />
          </SignedIn>
          <SignedOut>
            <SignInButton mode="modal">
              <button className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700">
                로그인
              </button>
            </SignInButton>
          </SignedOut>
        </div>
      </div>
    </header>
  )
}
