// 단일 댓글 API 엔드포인트 (삭제)
import type { PagesFunction } from '@cloudflare/workers-types'

interface Env {
  DB: D1Database
}

// DELETE /api/comments/[id] - 댓글 삭제
export const onRequestDelete: PagesFunction<Env> = async (context) => {
  const commentId = context.params.id as string
  const url = new URL(context.request.url)
  const userId = url.searchParams.get('user_id')

  if (!userId) {
    return new Response(
      JSON.stringify({ error: 'user_id is required' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    )
  }

  // 댓글 존재 및 권한 확인
  const existingComment = await context.env.DB.prepare(
    `SELECT * FROM comments WHERE id = ?`
  ).bind(commentId).first<{ user_id: string }>()

  if (!existingComment) {
    return new Response(
      JSON.stringify({ error: 'Comment not found' }),
      { status: 404, headers: { 'Content-Type': 'application/json' } }
    )
  }

  if (existingComment.user_id !== userId) {
    return new Response(
      JSON.stringify({ error: 'Unauthorized' }),
      { status: 403, headers: { 'Content-Type': 'application/json' } }
    )
  }

  // 관련 좋아요 및 댓글 삭제
  await context.env.DB.batch([
    context.env.DB.prepare(`DELETE FROM likes WHERE comment_id = ?`).bind(commentId),
    context.env.DB.prepare(`DELETE FROM comments WHERE id = ?`).bind(commentId),
  ])

  return new Response(
    JSON.stringify({ success: true }),
    { headers: { 'Content-Type': 'application/json' } }
  )
}
