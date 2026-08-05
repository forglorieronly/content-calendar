import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import type { Comment } from '../types'

function nestComments(flat: Comment[]): Comment[] {
  const map = new Map<string, Comment>()
  const roots: Comment[] = []
  flat.forEach(c => map.set(c.id, { ...c, replies: [] }))
  map.forEach(c => {
    if (c.parent_id && map.has(c.parent_id)) {
      map.get(c.parent_id)!.replies!.push(c)
    } else {
      roots.push(c)
    }
  })
  return roots
}

export function useComments(postId: string | null) {
  const [comments, setComments] = useState<Comment[]>([])
  const [loading, setLoading] = useState(false)

  const fetchComments = useCallback(async () => {
    if (!postId) return
    setLoading(true)
    const { data } = await supabase
      .from('comments')
      .select('*')
      .eq('post_id', postId)
      .order('created_at', { ascending: true })
    setComments(nestComments((data as Comment[]) ?? []))
    setLoading(false)
  }, [postId])

  useEffect(() => { fetchComments() }, [fetchComments])

  const addComment = async (authorName: string, content: string, parentId: string | null = null) => {
    const { error } = await supabase.from('comments').insert({
      post_id: postId,
      parent_id: parentId,
      author_name: authorName,
      content,
    })
    if (error) throw error
    await fetchComments()
  }

  const deleteComment = async (id: string) => {
    const { error } = await supabase.from('comments').delete().eq('id', id)
    if (error) throw error
    await fetchComments()
  }

  return { comments, loading, addComment, deleteComment, refetch: fetchComments }
}
