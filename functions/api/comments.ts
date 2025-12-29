// 댓글 API 엔드포인트
import type { PagesFunction } from '@cloudflare/workers-types'

interface Env {
  DB: D1Database
}

interface CreateCommentBody {
  user_id: string
  review_id: number
  content: string
}

// GET /api/comments - 댓글 목록 조회
export const onRequestGet: PagesFunction<Env> = async (context) => {
  const url = new URL(context.request.url)
  const reviewId = url.searchParams.get('review_id')
  const page = parseInt(url.searchParams.get('page') || '1')
  const pageSize = parseInt(url.searchParams.get('page_size') || '20')

  if (!reviewId) {
    return new Response(
      JSON.stringify({ error: 'review_id is required' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    )
  }

  const { results } = await context.env.DB.prepare(`
    SELECT c.*, u.username as author_name,
           (SELECT COUNT(*) FROM likes WHERE comment_id = c.id) as likes_count
    FROM comments c
    LEFT JOIN user_profiles u ON c.user_id = u.id
    WHERE c.review_id = ?
    ORDER BY c.created_at ASC
    LIMIT ? OFFSET ?
  `).bind(reviewId, pageSize, (page - 1) * pageSize).all()

  // 전체 개수 조회
  const countResult = await context.env.DB.prepare(
    `SELECT COUNT(*) as total FROM comments WHERE review_id = ?`
  ).bind(reviewId).first<{ total: number }>()

  const total = countResult?.total || 0

  return new Response(
    JSON.stringify({
      comments: results,
      total,
      page,
      pageSize,
      hasMore: page * pageSize < total,
    }),
    { headers: { 'Content-Type': 'application/json' } }
  )
}

// POST /api/comments - 댓글 생성
export const onRequestPost: PagesFunction<Env> = async (context) => {
  const body: CreateCommentBody = await context.request.json()

  // 필수 필드 검증
  if (!body.user_id || !body.review_id || !body.content) {
    return new Response(
      JSON.stringify({ error: 'Missing required fields' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    )
  }

  // 리뷰 존재 확인
  const review = await context.env.DB.prepare(
    `SELECT id FROM reviews WHERE id = ?`
  ).bind(body.review_id).first()

  if (!review) {
    return new Response(
      JSON.stringify({ error: 'Review not found' }),
      { status: 404, headers: { 'Content-Type': 'application/json' } }
    )
  }

  // 댓글 생성
  const result = await context.env.DB.prepare(`
    INSERT INTO comments (user_id, review_id, content)
    VALUES (?, ?, ?)
  `).bind(body.user_id, body.review_id, body.content).run()

  // 생성된 댓글 조회
  const comment = await context.env.DB.prepare(`
    SELECT c.*, u.username as author_name
    FROM comments c
    LEFT JOIN user_profiles u ON c.user_id = u.id
    WHERE c.id = ?
  `).bind(result.meta.last_row_id).first()

  return new Response(
    JSON.stringify({ comment }),
    { status: 201, headers: { 'Content-Type': 'application/json' } }
  )
}
