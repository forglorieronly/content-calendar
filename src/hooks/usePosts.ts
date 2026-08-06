import { useState, useEffect, useCallback } from 'react'
import { supabase, STORAGE_BUCKET } from '../lib/supabase'
import type { Post, Platform, PostType, PostStatus, PostMedia, Captions } from '../types'

export function usePosts(year: number, month: number, platform: Platform) {
  const [posts, setPosts] = useState<Post[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchPosts = useCallback(async () => {
    setLoading(true)
    setError(null)
    const startDate = `${year}-${String(month).padStart(2, '0')}-01`
    const endDate = new Date(year, month, 0).toISOString().split('T')[0]

    const { data, error } = await supabase
      .from('posts')
      .select('*, media:post_media(*)')
      // `platforms` is a text[]; a post shows up under every network it targets.
      .contains('platforms', [platform])
      .gte('date', startDate)
      .lte('date', endDate)
      .order('created_at', { ascending: true })

    if (error) {
      setError(error.message)
    } else {
      setPosts(data as Post[])
    }
    setLoading(false)
  }, [year, month, platform])

  useEffect(() => { fetchPosts() }, [fetchPosts])

  return { posts, loading, error, refetch: fetchPosts }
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
