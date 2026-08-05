export type Platform = 'instagram' | 'linkedin' | 'facebook'
export type PostType = 'single' | 'carousel' | 'video'
export type PostStatus = 'draft' | 'in_review' | 'approved' | 'published'

export const PLATFORMS: Platform[] = ['instagram', 'linkedin', 'facebook']

export interface PostMedia {
  id: string
  post_id: string
  file_url: string
  file_name: string
  file_type: string
  sort_order: number
  created_at: string
}

export interface Comment {
  id: string
  post_id: string
  parent_id: string | null
  author_name: string
  content: string
  created_at: string
  replies?: Comment[]
}

/** Copy keyed by platform, as stored in the `captions` jsonb column. */
export type Captions = Partial<Record<Platform, string>>

export interface Post {
  id: string
  date: string
  /** A post can target several networks at once — `platforms` text[] in Postgres. */
  platforms: Platform[]
  post_type: PostType
  /** One caption per platform — `captions` jsonb in Postgres. */
  captions: Captions
  status: PostStatus
  created_at: string
  updated_at: string
  media?: PostMedia[]
  comments?: Comment[]
}

/** Reads a post's copy for one platform. Rows may have no entry for it yet. */
export function captionFor(post: Post, platform: Platform): string {
  return post.captions?.[platform] ?? ''
}

/** The platform a post is shown as when no filter context is available. */
export function primaryPlatform(post: Post): Platform {
  return post.platforms?.[0] ?? 'instagram'
}

export const PLATFORM_LABELS: Record<Platform, string> = {
  instagram: 'Instagram',
  linkedin: 'LinkedIn',
  facebook: 'Facebook',
}

/** Published caption limits, used for the per-platform character counter. */
export const CAPTION_LIMITS: Record<Platform, number> = {
  instagram: 2200,
  linkedin: 3000,
  facebook: 63206,
}

export const STATUS_LABELS: Record<PostStatus, string> = {
  draft: 'Draft',
  in_review: 'In Review',
  approved: 'Approved',
  published: 'Published',
}

export const STATUS_COLORS: Record<PostStatus, string> = {
  draft: '#6b7280',
  in_review: '#b45309',
  approved: '#047857',
  published: '#0E7C88',
}

export const POST_TYPE_LABELS: Record<PostType, string> = {
  single: 'Single Image',
  carousel: 'Carousel',
  video: 'Video',
}
