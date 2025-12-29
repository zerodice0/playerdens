// 사용자 프로필 API 엔드포인트
import type { PagesFunction } from '@cloudflare/workers-types'

interface Env {
  DB: D1Database
}

interface CreateUserBody {
  id: string  // Clerk user ID
  username: string
  bio?: string
}

// GET /api/users - 사용자 프로필 조회 (ID 또는 username)
export const onRequestGet: PagesFunction<Env> = async (context) => {
  const url = new URL(context.request.url)
  const userId = url.searchParams.get('id')
  const username = url.searchParams.get('username')

  if (!userId && !username) {
    return new Response(
      JSON.stringify({ error: 'id or username is required' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    )
  }

  let user
  if (userId) {
    user = await context.env.DB.prepare(`
      SELECT u.*,
             (SELECT COUNT(*) FROM reviews WHERE user_id = u.id) as reviews_count,
             (SELECT COUNT(*) FROM follows WHERE following_id = u.id) as followers_count,
             (SELECT COUNT(*) FROM follows WHERE follower_id = u.id) as following_count
      FROM user_profiles u
      WHERE u.id = ?
    `).bind(userId).first()
  } else {
    user = await context.env.DB.prepare(`
      SELECT u.*,
             (SELECT COUNT(*) FROM reviews WHERE user_id = u.id) as reviews_count,
             (SELECT COUNT(*) FROM follows WHERE following_id = u.id) as followers_count,
             (SELECT COUNT(*) FROM follows WHERE follower_id = u.id) as following_count
      FROM user_profiles u
      WHERE u.username = ?
    `).bind(username).first()
  }

  if (!user) {
    return new Response(
      JSON.stringify({ error: 'User not found' }),
      { status: 404, headers: { 'Content-Type': 'application/json' } }
    )
  }

  return new Response(
    JSON.stringify({ user }),
    { headers: { 'Content-Type': 'application/json' } }
  )
}

// POST /api/users - 사용자 프로필 생성 (Clerk 회원가입 후 호출)
export const onRequestPost: PagesFunction<Env> = async (context) => {
  const body: CreateUserBody = await context.request.json()

  // 필수 필드 검증
  if (!body.id || !body.username) {
    return new Response(
      JSON.stringify({ error: 'id and username are required' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    )
  }

  // username 중복 검사
  const existingUsername = await context.env.DB.prepare(
    `SELECT id FROM user_profiles WHERE username = ?`
  ).bind(body.username).first()

  if (existingUsername) {
    return new Response(
      JSON.stringify({ error: 'Username already exists' }),
      { status: 409, headers: { 'Content-Type': 'application/json' } }
    )
  }

  // 이미 존재하는 사용자인지 확인
  const existingUser = await context.env.DB.prepare(
    `SELECT id FROM user_profiles WHERE id = ?`
  ).bind(body.id).first()

  if (existingUser) {
    return new Response(
      JSON.stringify({ error: 'User already exists' }),
      { status: 409, headers: { 'Content-Type': 'application/json' } }
    )
  }

  // 사용자 프로필 생성
  await context.env.DB.prepare(`
    INSERT INTO user_profiles (id, username, bio)
    VALUES (?, ?, ?)
  `).bind(body.id, body.username, body.bio || null).run()

  // 생성된 프로필 조회
  const user = await context.env.DB.prepare(
    `SELECT * FROM user_profiles WHERE id = ?`
  ).bind(body.id).first()

  return new Response(
    JSON.stringify({ user }),
    { status: 201, headers: { 'Content-Type': 'application/json' } }
  )
}

// PUT /api/users - 사용자 프로필 수정
export const onRequestPut: PagesFunction<Env> = async (context) => {
  const body: Partial<CreateUserBody> & { id: string } = await context.request.json()

  if (!body.id) {
    return new Response(
      JSON.stringify({ error: 'id is required' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    )
  }

  // 사용자 존재 확인
  const existingUser = await context.env.DB.prepare(
    `SELECT id FROM user_profiles WHERE id = ?`
  ).bind(body.id).first()

  if (!existingUser) {
    return new Response(
      JSON.stringify({ error: 'User not found' }),
      { status: 404, headers: { 'Content-Type': 'application/json' } }
    )
  }

  // username 변경 시 중복 검사
  if (body.username) {
    const existingUsername = await context.env.DB.prepare(
      `SELECT id FROM user_profiles WHERE username = ? AND id != ?`
    ).bind(body.username, body.id).first()

    if (existingUsername) {
      return new Response(
        JSON.stringify({ error: 'Username already exists' }),
        { status: 409, headers: { 'Content-Type': 'application/json' } }
      )
    }
  }

  // 동적 업데이트 쿼리 생성
  const updates: string[] = []
  const params: (string | null)[] = []

  if (body.username !== undefined) {
    updates.push('username = ?')
    params.push(body.username)
  }
  if (body.bio !== undefined) {
    updates.push('bio = ?')
    params.push(body.bio || null)
  }

  if (updates.length === 0) {
    return new Response(
      JSON.stringify({ error: 'No fields to update' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    )
  }

  params.push(body.id)

  await context.env.DB.prepare(`
    UPDATE user_profiles SET ${updates.join(', ')} WHERE id = ?
  `).bind(...params).run()

  // 업데이트된 프로필 조회
  const user = await context.env.DB.prepare(
    `SELECT * FROM user_profiles WHERE id = ?`
  ).bind(body.id).first()

  return new Response(
    JSON.stringify({ user }),
    { headers: { 'Content-Type': 'application/json' } }
  )
}
