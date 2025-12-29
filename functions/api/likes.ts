// 좋아요 API 엔드포인트
import type { PagesFunction } from '@cloudflare/workers-types'

interface Env {
  DB: D1Database
}

interface LikeBody {
  user_id: string
  review_id?: number
  comment_id?: number
}

// POST /api/likes - 좋아요 토글
export const onRequestPost: PagesFunction<Env> = async (context) => {
  const body: LikeBody = await context.request.json()

  // 필수 필드 검증
  if (!body.user_id || (!body.review_id && !body.comment_id)) {
    return new Response(
      JSON.stringify({ error: 'user_id and either review_id or comment_id are required' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    )
  }

  // 기존 좋아요 확인
  let existingLike
  if (body.review_id) {
    existingLike = await context.env.DB.prepare(
      `SELECT id FROM likes WHERE user_id = ? AND review_id = ?`
    ).bind(body.user_id, body.review_id).first()
  } else if (body.comment_id) {
    existingLike = await context.env.DB.prepare(
      `SELECT id FROM likes WHERE user_id = ? AND comment_id = ?`
    ).bind(body.user_id, body.comment_id).first()
  }

  // 토글: 이미 좋아요가 있으면 삭제, 없으면 추가
  if (existingLike) {
    await context.env.DB.prepare(
      `DELETE FROM likes WHERE id = ?`
    ).bind((existingLike as { id: number }).id).run()

    return new Response(
      JSON.stringify({ liked: false, message: 'Like removed' }),
      { headers: { 'Content-Type': 'application/json' } }
    )
  }

  // 좋아요 추가
  await context.env.DB.prepare(`
    INSERT INTO likes (user_id, review_id, comment_id)
    VALUES (?, ?, ?)
  `).bind(
    body.user_id,
    body.review_id || null,
    body.comment_id || null
  ).run()

  return new Response(
    JSON.stringify({ liked: true, message: 'Like added' }),
    { status: 201, headers: { 'Content-Type': 'application/json' } }
  )
}

// GET /api/likes - 좋아요 상태 확인
export const onRequestGet: PagesFunction<Env> = async (context) => {
  const url = new URL(context.request.url)
  const userId = url.searchParams.get('user_id')
  const reviewId = url.searchParams.get('review_id')
  const commentId = url.searchParams.get('comment_id')

  if (!userId || (!reviewId && !commentId)) {
    return new Response(
      JSON.stringify({ error: 'user_id and either review_id or comment_id are required' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    )
  }

  let like
  if (reviewId) {
    like = await context.env.DB.prepare(
      `SELECT id FROM likes WHERE user_id = ? AND review_id = ?`
    ).bind(userId, reviewId).first()
  } else if (commentId) {
    like = await context.env.DB.prepare(
      `SELECT id FROM likes WHERE user_id = ? AND comment_id = ?`
    ).bind(userId, commentId).first()
  }

  return new Response(
    JSON.stringify({ liked: !!like }),
    { headers: { 'Content-Type': 'application/json' } }
  )
}
