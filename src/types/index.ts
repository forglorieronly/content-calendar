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

export interface Post {
  id: string
  date: string
  platform: Platform
  post_type: PostType
  /** Instagram / primary copy. Kept as `caption` so existing rows keep working. */
  caption: string
  caption_linkedin: string
  caption_facebook: string
  status: PostStatus
  created_at: string
  updated_at: string
  media?: PostMedia[]
  comments?: Comment[]
}

/** Which column on `posts` holds the copy for a given platform. */
export const CAPTION_FIELD = {
  instagram: 'caption',
  linkedin: 'caption_linkedin',
  facebook: 'caption_facebook',
} as const satisfies Record<Platform, keyof Post>

export type CaptionField = (typeof CAPTION_FIELD)[Platform]

/** Reads a post's copy for one platform, tolerating rows written before the migration. */
export function captionFor(post: Post, platform: Platform): string {
  return post[CAPTION_FIELD[platform]] ?? ''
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
