import { useState, useEffect, useCallback, useMemo } from 'react'
import { format } from 'date-fns'
import { supabase, STORAGE_BUCKET } from '../lib/supabase'
import { DATE_KEY_FORMAT } from '../lib/format'
import type { Post, Platform, PostType, PostStatus, PostMedia, Captions } from '../types'

/**
 * Loads one month of posts for a single network within a single panel.
 * `groupSlug` is the panel's `group_slug`: null selects the main brand accounts,
 * a slug selects that Facebook group. The two sets never overlap.
 */
export function usePosts(
  year: number,
  month: number,
  platform: Platform,
  groupSlug: string | null,
) {
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // The loaded window, shared by the fetch and the optimistic move below.
  // Formatted locally on purpose: toISOString() shifts to UTC, which in any
  // timezone ahead of it rolled the month's last day back a day and hid its posts.
  const [startDate, endDate] = useMemo(() => [
    format(new Date(year, month - 1, 1), DATE_KEY_FORMAT),
    format(new Date(year, month, 0), DATE_KEY_FORMAT),
  ], [year, month])

  const fetchPosts = useCallback(async () => {
    setLoading(true)
    setError(null)

    const query = supabase
      .from('posts')
      .select('*, media:post_media(*)')
      // `platforms` is a text[]; a post shows up under every network it targets.
      .contains('platforms', [platform])
      .gte('date', startDate)
      .lte('date', endDate)

    // A null slug is the brand accounts, and needs IS NULL — `eq` never matches null.
    const scoped = groupSlug === null
      ? query.is('group_slug', null)
      : query.eq('group_slug', groupSlug)

    const { data, error } = await scoped.order('created_at', { ascending: true })

    if (error) {
      setError(error.message)
    } else {
      setPosts(data as Post[])
    }
    setLoading(false)
  }, [startDate, endDate, platform, groupSlug])

  useEffect(() => { fetchPosts() }, [fetchPosts])

  /**
   * Reschedules a post, updating the grid before the round trip so a drag feels
   * immediate. A post moved outside the loaded month drops out of the list; the
   * caller is expected to navigate there. Rolls back and rethrows on failure.
   */
  const movePost = useCallback(async (postId: string, newDate: string) => {
    const previous = posts
    setPosts(
      previous
        .map(p => (p.id === postId ? { ...p, date: newDate } : p))
        .filter(p => p.date >= startDate && p.date <= endDate)
    )
    try {
      await updatePost(postId, { date: newDate })
    } catch (e) {
      setPosts(previous)
      throw e
    }
  }, [posts, startDate, endDate])

  return { posts, loading, error, refetch: fetchPosts, movePost }
}

export function usePost(postId: string | null) {
  const [post, setPost] = useState<Post | null>(null)
  const [loading, setLoading] = useState(false)

  const fetchPost = useCallback(async () => {
    if (!postId) return
    setLoading(true)
    const { data } = await supabase
      .from('posts')
      .select('*, media:post_media(*), comments(*)')
      .eq('id', postId)
      .single()
    setPost(data as Post)
    setLoading(false)
  }, [postId])

  useEffect(() => { fetchPost() }, [fetchPost])

  return { post, loading, refetch: fetchPost }
}

export async function createPost(data: {
  date: string
  platforms: Platform[]
  post_type: PostType
  captions: Captions
  status: PostStatus
  /** The panel the post belongs to; null for the main brand accounts. */
  group_slug: string | null
}): Promise<Post | null> {
  const { data: post, error } = await supabase
    .from('posts')
    .insert(data)
    .select()
    .single()
  if (error) throw error
  return post as Post
}

export async function updatePost(id: string, data: Partial<Post>): Promise<void> {
  const { error } = await supabase
    .from('posts')
    .update(data)
    .eq('id', id)
  if (error) throw error
}

export async function deletePost(id: string): Promise<void> {
  const { error } = await supabase.from('posts').delete().eq('id', id)
  if (error) throw error
}

export async function uploadMedia(postId: string, file: File, sortOrder: number): Promise<PostMedia> {
  const ext = file.name.split('.').pop()
  const path = `${postId}/${Date.now()}-${sortOrder}.${ext}`

  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(path, file, { upsert: false })
  if (uploadError) throw uploadError

  const { data: { publicUrl } } = supabase.storage
    .from(STORAGE_BUCKET)
    .getPublicUrl(path)

  const { data, error } = await supabase
    .from('post_media')
    .insert({
      post_id: postId,
      file_url: publicUrl,
      file_name: file.name,
      file_type: file.type,
      sort_order: sortOrder,
    })
    .select()
    .single()
  if (error) throw error
  return data as PostMedia
}

export async function deleteMedia(mediaId: string, fileUrl: string): Promise<void> {
  const url = new URL(fileUrl)
  const path = url.pathname.split(`/${STORAGE_BUCKET}/`)[1]
  if (path) await supabase.storage.from(STORAGE_BUCKET).remove([path])
  await supabase.from('post_media').delete().eq('id', mediaId)
}
