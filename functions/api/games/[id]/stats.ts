// 게임 추천 통계 API
import type { PagesFunction } from '@cloudflare/workers-types'

interface Env {
  DB: D1Database
}

// GET /api/games/[id]/stats - 게임 추천 통계 조회
export const onRequestGet: PagesFunction<Env> = async (context) => {
  const gameId = context.params.id as string

  // 게임별 추천 통계 조회
  const stats = await context.env.DB.prepare(`
    SELECT
      game_id,
      total_reviews,
      recommended_count,
      not_recommended_count,
      recommendation_rate,
      updated_at
    FROM game_recommendation_stats
    WHERE game_id = ?
  `).bind(gameId).first()

  // 통계가 없으면 리뷰에서 직접 계산
  if (!stats) {
    const reviewStats = await context.env.DB.prepare(`
      SELECT
        COUNT(*) as total_reviews,
        SUM(CASE WHEN is_recommended = 1 THEN 1 ELSE 0 END) as recommended_count,
        SUM(CASE WHEN is_recommended = 0 THEN 1 ELSE 0 END) as not_recommended_count
      FROM reviews
      WHERE game_id = ?
    `).bind(gameId).first<{
      total_reviews: number
      recommended_count: number
      not_recommended_count: number
    }>()

    const totalReviews = reviewStats?.total_reviews || 0
    const recommendedCount = reviewStats?.recommended_count || 0
    const notRecommendedCount = reviewStats?.not_recommended_count || 0
    const recommendationRate = totalReviews > 0 ? recommendedCount / totalReviews : 0

    return new Response(
      JSON.stringify({
        stats: {
          game_id: parseInt(gameId),
          total_reviews: totalReviews,
          recommended_count: recommendedCount,
          not_recommended_count: notRecommendedCount,
          recommendation_rate: recommendationRate,
          recommendation_percentage: Math.round(recommendationRate * 100),
        },
      }),
      { headers: { 'Content-Type': 'application/json' } }
    )
  }

  return new Response(
    JSON.stringify({
      stats: {
        ...stats,
        recommendation_percentage: Math.round((stats.recommendation_rate as number) * 100),
      },
    }),
    { headers: { 'Content-Type': 'application/json' } }
  )
}
