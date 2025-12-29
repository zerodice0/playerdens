// 리뷰 API 엔드포인트
import type { PagesFunction } from '@cloudflare/workers-types'

interface Env {
  DB: D1Database
}

interface Review {
  id: number
  user_id: string
  game_id: number
  title: string
  content: string
  rating: number
  is_recommended: boolean
  platform: string | null
  playtime_hours: number | null
  created_at: string
  updated_at: string
}

interface CreateReviewBody {
  user_id: string
  game_id: number
  title: string
  content: string
  rating: number
  is_recommended: boolean
  platform?: string
  playtime_hours?: number
}

// GET /api/reviews - 리뷰 목록 조회
export const onRequestGet: PagesFunction<Env> = async (context) => {
  const url = new URL(context.request.url)
  const gameId = url.searchParams.get('game_id')
  const userId = url.searchParams.get('user_id')
  const page = parseInt(url.searchParams.get('page') || '1')
  const pageSize = parseInt(url.searchParams.get('page_size') || '20')
  const sortBy = url.searchParams.get('sort_by') || 'recent' // recent, popular, rating, recommended

  let query = `
    SELECT r.*, u.username as author_name,
           g.name as game_name, g.background_image as game_image,
           (SELECT COUNT(*) FROM likes WHERE review_id = r.id) as likes_count
    FROM reviews r
    LEFT JOIN user_profiles u ON r.user_id = u.id
    LEFT JOIN games g ON r.game_id = g.id
    WHERE 1=1
  `
  const params: (string | number)[] = []

  if (gameId) {
    query += ` AND r.game_id = ?`
    params.push(parseInt(gameId))
  }

  if (userId) {
    query += ` AND r.user_id = ?`
    params.push(userId)
  }

  // 정렬 옵션
  switch (sortBy) {
    case 'popular':
      query += ` ORDER BY likes_count DESC, r.created_at DESC`
      break
    case 'rating':
      query += ` ORDER BY r.rating DESC, r.created_at DESC`
      break
    case 'recommended':
      query += ` ORDER BY r.is_recommended DESC, r.created_at DESC`
      break
    case 'recent':
    default:
      query += ` ORDER BY r.created_at DESC`
  }

  query += ` LIMIT ? OFFSET ?`
  params.push(pageSize, (page - 1) * pageSize)

  const { results } = await context.env.DB.prepare(query).bind(...params).all()

  // 전체 개수 조회
  let countQuery = `SELECT COUNT(*) as total FROM reviews WHERE 1=1`
  const countParams: (string | number)[] = []

  if (gameId) {
    countQuery += ` AND game_id = ?`
    countParams.push(parseInt(gameId))
  }
  if (userId) {
    countQuery += ` AND user_id = ?`
    countParams.push(userId)
  }

  const countResult = await context.env.DB.prepare(countQuery).bind(...countParams).first<{ total: number }>()
  const total = countResult?.total || 0

  return new Response(
    JSON.stringify({
      reviews: results,
      total,
      page,
      pageSize,
      hasMore: page * pageSize < total,
    }),
    {
      headers: { 'Content-Type': 'application/json' },
    }
  )
}

// POST /api/reviews - 리뷰 생성
export const onRequestPost: PagesFunction<Env> = async (context) => {
  const body: CreateReviewBody = await context.request.json()

  // 필수 필드 검증
  if (!body.user_id || !body.game_id || !body.title || !body.content || body.rating === undefined || body.is_recommended === undefined) {
    return new Response(
      JSON.stringify({ error: 'Missing required fields' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    )
  }

  // 평점 범위 검증
  if (body.rating < 1 || body.rating > 10) {
    return new Response(
      JSON.stringify({ error: 'Rating must be between 1 and 10' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    )
  }

  // 중복 리뷰 검사 (같은 사용자가 같은 게임에 리뷰를 작성했는지)
  const existingReview = await context.env.DB.prepare(
    `SELECT id FROM reviews WHERE user_id = ? AND game_id = ?`
  ).bind(body.user_id, body.game_id).first()

  if (existingReview) {
    return new Response(
      JSON.stringify({ error: 'You have already reviewed this game' }),
      { status: 409, headers: { 'Content-Type': 'application/json' } }
    )
  }

  // 리뷰 생성
  const result = await context.env.DB.prepare(`
    INSERT INTO reviews (user_id, game_id, title, content, rating, is_recommended, platform, playtime_hours)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).bind(
    body.user_id,
    body.game_id,
    body.title,
    body.content,
    body.rating,
    body.is_recommended ? 1 : 0,
    body.platform || null,
    body.playtime_hours || null
  ).run()

  // 생성된 리뷰 조회
  const review = await context.env.DB.prepare(
    `SELECT * FROM reviews WHERE id = ?`
  ).bind(result.meta.last_row_id).first()

  return new Response(
    JSON.stringify({ review }),
    { status: 201, headers: { 'Content-Type': 'application/json' } }
  )
}
