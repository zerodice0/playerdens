import type { Game } from '../../types'

interface GameCardProps {
  game: Game
  onClick?: () => void
}

export function GameCard({ game, onClick }: GameCardProps) {
  return (
    <div
      onClick={onClick}
      className="group cursor-pointer overflow-hidden rounded-xl bg-slate-800 transition-all hover:scale-[1.02] hover:bg-slate-700"
    >
      {/* 게임 이미지 */}
      <div className="aspect-video w-full overflow-hidden bg-slate-700">
        {game.backgroundImage ? (
          <img
            src={game.backgroundImage}
            alt={game.name}
            className="h-full w-full object-cover transition-transform group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-slate-500">
            <svg className="h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
            </svg>
          </div>
        )}
      </div>

      {/* 게임 정보 */}
      <div className="p-4">
        <h3 className="mb-2 line-clamp-2 text-lg font-semibold text-white group-hover:text-indigo-400">
          {game.name}
        </h3>

        {/* 메타크리틱 점수 */}
        {game.metacritic && (
          <div className="mb-2">
            <span
              className={`inline-block rounded px-2 py-0.5 text-sm font-bold ${
                game.metacritic >= 75
                  ? 'bg-green-600 text-white'
                  : game.metacritic >= 50
                    ? 'bg-yellow-600 text-white'
                    : 'bg-red-600 text-white'
              }`}
            >
              {game.metacritic}
            </span>
          </div>
        )}

        {/* 출시일 */}
        {game.released && (
          <p className="mb-2 text-sm text-slate-400">
            {new Date(game.released).toLocaleDateString('ko-KR')}
          </p>
        )}

        {/* 플랫폼 */}
        {game.platforms && game.platforms.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {game.platforms.slice(0, 4).map((platform) => (
              <span
                key={platform.id}
                className="rounded bg-slate-700 px-2 py-0.5 text-xs text-slate-300"
              >
                {platform.name}
              </span>
            ))}
            {game.platforms.length > 4 && (
              <span className="rounded bg-slate-700 px-2 py-0.5 text-xs text-slate-300">
                +{game.platforms.length - 4}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
