// 팔로우 API 엔드포인트
import type { PagesFunction } from '@cloudflare/workers-types'

interface Env {
  DB: D1Database
}

interface FollowBody {
  follower_id: string  // 팔로우하는 사람
  following_id: string // 팔로우 받는 사람
}

// POST /api/follows - 팔로우 토글
export const onRequestPost: PagesFunction<Env> = async (context) => {
  const body: FollowBody = await context.request.json()

  // 필수 필드 검증
  if (!body.follower_id || !body.following_id) {
    return new Response(
      JSON.stringify({ error: 'follower_id and following_id are required' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    )
  }

  // 자기 자신을 팔로우할 수 없음
  if (body.follower_id === body.following_id) {
    return new Response(
      JSON.stringify({ error: 'Cannot follow yourself' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    )
  }

  // 기존 팔로우 확인
  const existingFollow = await context.env.DB.prepare(
    `SELECT id FROM follows WHERE follower_id = ? AND following_id = ?`
  ).bind(body.follower_id, body.following_id).first()

  // 토글: 이미 팔로우 중이면 언팔로우, 아니면 팔로우
  if (existingFollow) {
    await context.env.DB.prepare(
      `DELETE FROM follows WHERE id = ?`
    ).bind((existingFollow as { id: number }).id).run()

    return new Response(
      JSON.stringify({ following: false, message: 'Unfollowed' }),
      { headers: { 'Content-Type': 'application/json' } }
    )
  }

  // 팔로우 대상이 존재하는지 확인
  const targetUser = await context.env.DB.prepare(
    `SELECT id FROM user_profiles WHERE id = ?`
  ).bind(body.following_id).first()

  if (!targetUser) {
    return new Response(
      JSON.stringify({ error: 'User not found' }),
      { status: 404, headers: { 'Content-Type': 'application/json' } }
    )
  }

  // 팔로우 추가
  await context.env.DB.prepare(`
    INSERT INTO follows (follower_id, following_id)
    VALUES (?, ?)
  `).bind(body.follower_id, body.following_id).run()

  return new Response(
    JSON.stringify({ following: true, message: 'Followed' }),
    { status: 201, headers: { 'Content-Type': 'application/json' } }
  )
}

// GET /api/follows - 팔로우/팔로워 목록 조회
export const onRequestGet: PagesFunction<Env> = async (context) => {
  const url = new URL(context.request.url)
  const userId = url.searchParams.get('user_id')
  const type = url.searchParams.get('type') || 'followers' // followers or following
  const page = parseInt(url.searchParams.get('page') || '1')
  const pageSize = parseInt(url.searchParams.get('page_size') || '20')

  if (!userId) {
    return new Response(
      JSON.stringify({ error: 'user_id is required' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    )
  }

  let query: string
  let countQuery: string

  if (type === 'following') {
    // 내가 팔로우하는 사람들
    query = `
      SELECT u.*, f.created_at as followed_at
      FROM follows f
      JOIN user_profiles u ON f.following_id = u.id
      WHERE f.follower_id = ?
      ORDER BY f.created_at DESC
      LIMIT ? OFFSET ?
    `
    countQuery = `SELECT COUNT(*) as total FROM follows WHERE follower_id = ?`
  } else {
    // 나를 팔로우하는 사람들
    query = `
      SELECT u.*, f.created_at as followed_at
      FROM follows f
      JOIN user_profiles u ON f.follower_id = u.id
      WHERE f.following_id = ?
      ORDER BY f.created_at DESC
      LIMIT ? OFFSET ?
    `
    countQuery = `SELECT COUNT(*) as total FROM follows WHERE following_id = ?`
  }

  const { results } = await context.env.DB.prepare(query)
    .bind(userId, pageSize, (page - 1) * pageSize)
    .all()

  const countResult = await context.env.DB.prepare(countQuery)
    .bind(userId)
    .first<{ total: number }>()

  const total = countResult?.total || 0

  return new Response(
    JSON.stringify({
      users: results,
      total,
      page,
      pageSize,
      hasMore: page * pageSize < total,
    }),
    { headers: { 'Content-Type': 'application/json' } }
  )
}
