// 단일 리뷰 API 엔드포인트 (조회, 수정, 삭제)
import type { PagesFunction } from '@cloudflare/workers-types'

interface Env {
  DB: D1Database
}

interface UpdateReviewBody {
  title?: string
  content?: string
  rating?: number
  is_recommended?: boolean
  platform?: string
  playtime_hours?: number
}

// GET /api/reviews/[id] - 단일 리뷰 조회
export const onRequestGet: PagesFunction<Env> = async (context) => {
  const reviewId = context.params.id as string

  const review = await context.env.DB.prepare(`
    SELECT r.*, u.username as author_name,
           g.name as game_name, g.background_image as game_image,
           (SELECT COUNT(*) FROM likes WHERE review_id = r.id) as likes_count,
           (SELECT COUNT(*) FROM comments WHERE review_id = r.id) as comments_count
    FROM reviews r
    LEFT JOIN user_profiles u ON r.user_id = u.id
    LEFT JOIN games g ON r.game_id = g.id
    WHERE r.id = ?
  `).bind(reviewId).first()

  if (!review) {
    return new Response(
      JSON.stringify({ error: 'Review not found' }),
      { status: 404, headers: { 'Content-Type': 'application/json' } }
    )
  }

  return new Response(
    JSON.stringify({ review }),
    { headers: { 'Content-Type': 'application/json' } }
  )
}

// PUT /api/reviews/[id] - 리뷰 수정
export const onRequestPut: PagesFunction<Env> = async (context) => {
  const reviewId = context.params.id as string
  const body: UpdateReviewBody & { user_id: string } = await context.request.json()

  // 리뷰 존재 및 권한 확인
  const existingReview = await context.env.DB.prepare(
    `SELECT * FROM reviews WHERE id = ?`
  ).bind(reviewId).first<{ user_id: string }>()

  if (!existingReview) {
    return new Response(
      JSON.stringify({ error: 'Review not found' }),
      { status: 404, headers: { 'Content-Type': 'application/json' } }
    )
  }

  if (existingReview.user_id !== body.user_id) {
    return new Response(
      JSON.stringify({ error: 'Unauthorized' }),
      { status: 403, headers: { 'Content-Type': 'application/json' } }
    )
  }

  // 평점 범위 검증
  if (body.rating !== undefined && (body.rating < 1 || body.rating > 10)) {
    return new Response(
      JSON.stringify({ error: 'Rating must be between 1 and 10' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    )
  }

  // 동적 업데이트 쿼리 생성
  const updates: string[] = []
  const params: (string | number | null)[] = []

  if (body.title !== undefined) {
    updates.push('title = ?')
    params.push(body.title)
  }
  if (body.content !== undefined) {
    updates.push('content = ?')
    params.push(body.content)
  }
  if (body.rating !== undefined) {
    updates.push('rating = ?')
    params.push(body.rating)
  }
  if (body.is_recommended !== undefined) {
    updates.push('is_recommended = ?')
    params.push(body.is_recommended ? 1 : 0)
  }
  if (body.platform !== undefined) {
    updates.push('platform = ?')
    params.push(body.platform || null)
  }
  if (body.playtime_hours !== undefined) {
    updates.push('playtime_hours = ?')
    params.push(body.playtime_hours || null)
  }

  if (updates.length === 0) {
    return new Response(
      JSON.stringify({ error: 'No fields to update' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    )
  }

  updates.push('updated_at = CURRENT_TIMESTAMP')
  params.push(reviewId)

  await context.env.DB.prepare(`
    UPDATE reviews SET ${updates.join(', ')} WHERE id = ?
  `).bind(...params).run()

  // 업데이트된 리뷰 조회
  const review = await context.env.DB.prepare(
    `SELECT * FROM reviews WHERE id = ?`
  ).bind(reviewId).first()

  return new Response(
    JSON.stringify({ review }),
    { headers: { 'Content-Type': 'application/json' } }
  )
}

// DELETE /api/reviews/[id] - 리뷰 삭제
export const onRequestDelete: PagesFunction<Env> = async (context) => {
  const reviewId = context.params.id as string
  const url = new URL(context.request.url)
  const userId = url.searchParams.get('user_id')

  if (!userId) {
    return new Response(
      JSON.stringify({ error: 'user_id is required' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    )
  }

  // 리뷰 존재 및 권한 확인
  const existingReview = await context.env.DB.prepare(
    `SELECT * FROM reviews WHERE id = ?`
  ).bind(reviewId).first<{ user_id: string }>()

  if (!existingReview) {
    return new Response(
      JSON.stringify({ error: 'Review not found' }),
      { status: 404, headers: { 'Content-Type': 'application/json' } }
    )
  }

  if (existingReview.user_id !== userId) {
    return new Response(
      JSON.stringify({ error: 'Unauthorized' }),
      { status: 403, headers: { 'Content-Type': 'application/json' } }
    )
  }

  // 관련 데이터 삭제 (좋아요, 댓글)
  await context.env.DB.batch([
    context.env.DB.prepare(`DELETE FROM likes WHERE review_id = ?`).bind(reviewId),
    context.env.DB.prepare(`DELETE FROM comments WHERE review_id = ?`).bind(reviewId),
    context.env.DB.prepare(`DELETE FROM reviews WHERE id = ?`).bind(reviewId),
  ])

  return new Response(
    JSON.stringify({ success: true }),
    { headers: { 'Content-Type': 'application/json' } }
  )
}
