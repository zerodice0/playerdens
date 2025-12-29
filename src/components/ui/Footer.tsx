export function Footer() {
  return (
    <footer className="border-t border-slate-700 bg-slate-900 py-8">
      <div className="container mx-auto px-4">
        <div className="flex flex-col items-center justify-between gap-4 md:flex-row">
          {/* 로고 및 설명 */}
          <div className="flex items-center gap-2">
            <span className="text-xl">🎮</span>
            <span className="text-lg font-semibold text-white">Playerdens</span>
          </div>

          {/* 링크 */}
          <div className="flex gap-6 text-sm text-slate-400">
            <a
              href="https://igdb.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors"
            >
              Powered by IGDB
            </a>
          </div>

          {/* 저작권 */}
          <p className="text-sm text-slate-500">
            © {new Date().getFullYear()} Playerdens. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  )
}
