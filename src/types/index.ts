export type Platform = 'instagram' | 'linkedin' | 'facebook'
export type PostType = 'single' | 'carousel' | 'video'
export type PostStatus = 'draft' | 'in_review' | 'approved' | 'published'

export const PLATFORM_LABELS: Record<Platform, string> = {
  instagram: 'Instagram',
  linkedin: 'LinkedIn',
  facebook: 'Facebook',
}

export const ALL_PLATFORMS: Platform[] = ['instagram', 'linkedin', 'facebook']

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
  platforms: Platform[]
  captions: Partial<Record<Platform, string>>
  post_type: PostType
  status: PostStatus
  created_at: string
  updated_at: string
  media?: PostMedia[]
  comments?: Comment[]
}

export function getCaption(post: Post, platform: Platform): string {
  return post.captions[platform] ?? ''
}

export const STATUS_LABELS: Record<PostStatus, string> = {
  draft: 'Draft',
  in_review: 'In Review',
  approved: 'Approved',
  published: 'Published',
}

export const STATUS_COLORS: Record<PostStatus, string> = {
  draft: '#6b7280',
  in_review: '#f59e0b',
  approved: '#10b981',
  published: '#13BDCE',
}

export const POST_TYPE_LABELS: Record<PostType, string> = {
  single: 'Single Image',
  carousel: 'Carousel',
  video: 'Video',
}
