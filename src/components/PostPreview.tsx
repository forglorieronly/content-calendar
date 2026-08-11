import { useEffect, useState, type ReactNode } from 'react'
import type { Platform, Post, PostMedia } from '../types'
import { captionFor, primaryPlatform } from '../types'
import { ChevronLeftIcon, ChevronRightIcon, ImagePlaceholderIcon } from './icons'

const BRAND_NAME = 'Glorier'
const BRAND_HANDLE = 'glorier'
const AVATAR = (name: string) => `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=13BDCE&color=2C2C2C&size=40`

// Frame bounds as width / height, matching what each platform actually renders.
// `fallback` is used until the asset reports its real size, so nothing jumps.
const RATIO_BOUNDS: Record<Platform, { min: number; max: number; fallback: number }> = {
  instagram: { min: 0.8, max: 1.91, fallback: 1 },      // 4:5 … 1.91:1
  linkedin: { min: 0.75, max: 1.91, fallback: 16 / 9 }, // 3:4 … 1.91:1
  facebook: { min: 0.8, max: 1.91, fallback: 16 / 9 },  // 4:5 … 1.91:1
}

// Where each platform collapses a caption behind its own "see more" affordance.
const TRUNCATE_AT: Record<Platform, number> = {
  instagram: 125,
  linkedin: 150,
  facebook: 477,
}

// ── Shared self-sizing media frame ─────────────────────────────────────────────
// The frame takes its aspect ratio from the first slide's real dimensions, read
// on load (nothing is stored on PostMedia), clamped to the platform bounds.
// `object-contain` keeps the whole asset visible: it is pixel-identical to
// `cover` when the ratios match, and letterboxes only when they can't.
function PreviewMedia({
  media,
  platform,
  slide,
  onSlide,
  children,
}: {
  media: PostMedia[]
  platform: Platform
  slide: number
  onSlide: (next: number) => void
  children?: ReactNode
}) {
  const [ratios, setRatios] = useState<Record<string, number>>({})
  const bounds = RATIO_BOUNDS[platform]
  const currentMedia = media[slide]

  const recordRatio = (id: string, width: number, height: number) => {
    if (!width || !height) return
    setRatios(r => (r[id] === width / height ? r : { ...r, [id]: width / height }))
  }

  // Carousels lock to the first slide, so the card doesn't jump height on paging.
  const firstRatio = media[0] ? ratios[media[0].id] : undefined
  const frameRatio = Math.min(bounds.max, Math.max(bounds.min, firstRatio ?? bounds.fallback))

  return (
    <div className="relative bg-gray-100 overflow-hidden" style={{ aspectRatio: frameRatio }}>
      {currentMedia.file_type.startsWith('video/') ? (
        <video
          src={currentMedia.file_url}
          className="w-full h-full object-contain"
          controls
          onLoadedMetadata={e => recordRatio(currentMedia.id, e.currentTarget.videoWidth, e.currentTarget.videoHeight)}
        />
      ) : (
        <img
          src={currentMedia.file_url}
          alt=""
          className="w-full h-full object-contain"
          onLoad={e => recordRatio(currentMedia.id, e.currentTarget.naturalWidth, e.currentTarget.naturalHeight)}
        />
      )}

      {media.length > 1 && (
        <>
          {slide > 0 && (
            <button onClick={() => onSlide(slide - 1)} aria-label="Previous slide" className="absolute left-2 top-1/2 -translate-y-1/2 bg-white/80 rounded-full w-8 h-8 flex items-center justify-center shadow text-[#333]">
              <ChevronLeftIcon className="w-4 h-4" />
            </button>
          )}
          {slide < media.length - 1 && (
            <button onClick={() => onSlide(slide + 1)} aria-label="Next slide" className="absolute right-2 top-1/2 -translate-y-1/2 bg-white/80 rounded-full w-8 h-8 flex items-center justify-center shadow text-[#333]">
              <ChevronRightIcon className="w-4 h-4" />
            </button>
          )}
        </>
      )}

      {children}
    </div>
  )
}

// Cut at a word boundary so "see more" never slices a word in half.
function truncateCaption(caption: string, limit: number) {
  const slice = caption.slice(0, limit)
  const lastSpace = slice.search(/\s\S*$/)
  return (lastSpace > limit / 2 ? slice.slice(0, lastSpace) : slice).trimEnd()
}

// Shared caption state: guards a null caption and collapses again when it changes.
function useCaption(post: Post, platform: Platform) {
  const [expanded, setExpanded] = useState(false)
  const caption = captionFor(post, platform)
  const limit = TRUNCATE_AT[platform]

  useEffect(() => { setExpanded(false) }, [caption])

  return {
    caption,
    expanded,
    expand: () => setExpanded(true),
    needsTruncate: caption.length > limit,
    truncated: truncateCaption(caption, limit),
  }
}

// The media strip can shrink under a selected slide (deleting in the editor).
function useSlide(media: PostMedia[]) {
  const [rawSlide, setSlide] = useState(0)
  return [Math.min(rawSlide, media.length - 1), setSlide] as const
}

// ── Instagram Preview ──────────────────────────────────────────────────────────
function InstagramPreview({ post }: { post: Post }) {
  const media = post.media ?? []
  const hasMedia = media.length > 0
  const [slide, setSlide] = useSlide(media)
  const { caption, expanded, expand, needsTruncate, truncated } = useCaption(post, 'instagram')

  const typeBadge = post.post_type !== 'single' && (
    <div className="absolute top-2 right-2 bg-black/60 rounded-md px-2 py-0.5 text-white text-xs font-medium">
      {post.post_type === 'carousel' ? '🎠 Carousel' : '▶ Video'}
    </div>
  )

  return (
    <div className="bg-white rounded-xl overflow-hidden w-full max-w-[380px] mx-auto shadow-2xl text-black">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-100">
        <img src={AVATAR(BRAND_NAME)} alt={`${BRAND_NAME} avatar`} className="w-9 h-9 rounded-full ring-2 ring-brand-teal" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold leading-tight">{BRAND_HANDLE}</p>
          <p className="text-xs text-gray-500">Sponsored</p>
        </div>
        <svg viewBox="0 0 24 24" fill="none" stroke="#999" strokeWidth="2" className="w-5 h-5">
          <circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>
        </svg>
      </div>

      {/* Media */}
      {hasMedia ? (
        <PreviewMedia media={media} platform="instagram" slide={slide} onSlide={setSlide}>
          {media.length > 1 && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1">
              {media.map((_, i) => (
                <div key={i} className={`w-1.5 h-1.5 rounded-full transition-colors ${i === slide ? 'bg-white' : 'bg-white/40'}`} />
              ))}
            </div>
          )}
          {typeBadge}
        </PreviewMedia>
      ) : (
        <div className="relative bg-gray-100 aspect-square flex flex-col items-center justify-center gap-2 text-gray-400">
          <ImagePlaceholderIcon className="w-12 h-12" />
          <span className="text-sm">No media yet</span>
          {typeBadge}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-between px-4 py-2">
        <div className="flex items-center gap-4">
          <svg viewBox="0 0 24 24" fill="none" stroke="#333" strokeWidth="2" className="w-6 h-6"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>
          <svg viewBox="0 0 24 24" fill="none" stroke="#333" strokeWidth="2" className="w-6 h-6"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
          <svg viewBox="0 0 24 24" fill="none" stroke="#333" strokeWidth="2" className="w-6 h-6"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
        </div>
        <svg viewBox="0 0 24 24" fill="none" stroke="#333" strokeWidth="2" className="w-6 h-6"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>
      </div>

      {/* Caption */}
      <div className="px-4 pb-4">
        <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">
          <span className="font-semibold mr-1">{BRAND_HANDLE}</span>
          {caption
            ? (needsTruncate && !expanded
              ? <>{truncated}... <button className="text-gray-400 font-medium" onClick={expand}>more</button></>
              : caption)
            : <span className="text-gray-400 italic">No caption yet…</span>
          }
        </p>
      </div>
    </div>
  )
}

// ── LinkedIn Preview ───────────────────────────────────────────────────────────
function LinkedInPreview({ post }: { post: Post }) {
  const media = post.media ?? []
  const hasMedia = media.length > 0
  const [slide, setSlide] = useSlide(media)
  const { caption, expanded, expand, needsTruncate, truncated } = useCaption(post, 'linkedin')

  return (
    <div className="bg-white rounded-xl overflow-hidden w-full max-w-[420px] mx-auto shadow-2xl text-black">
      {/* Header */}
      <div className="flex items-start gap-3 px-4 pt-4 pb-3">
        <img src={AVATAR(BRAND_NAME)} alt={`${BRAND_NAME} avatar`} className="w-12 h-12 rounded-full" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold leading-tight">{BRAND_NAME}</p>
          <p className="text-xs text-gray-500">Your company • 1st</p>
          <p className="text-xs text-gray-400">Just now • 🌐</p>
        </div>
        <button className="text-[#0A66C2] text-sm font-semibold border border-[#0A66C2] rounded-full px-3 py-1 shrink-0">Follow</button>
      </div>

      {/* Caption */}
      <div className="px-4 pb-3">
        <p className="text-sm leading-relaxed text-gray-800 whitespace-pre-wrap break-words">
          {caption
            ? (needsTruncate && !expanded
              ? <>{truncated}… <button className="text-gray-500 font-medium" onClick={expand}>see more</button></>
              : caption)
            : <span className="text-gray-400 italic">No caption yet…</span>
          }
        </p>
      </div>

      {/* Media */}
      {hasMedia && (
        <PreviewMedia media={media} platform="linkedin" slide={slide} onSlide={setSlide}>
          {media.length > 1 && (
            <div className="absolute bottom-3 right-3 bg-black/60 text-white text-xs px-2 py-0.5 rounded">
              {slide + 1} / {media.length}
            </div>
          )}
        </PreviewMedia>
      )}

      {!hasMedia && (
        <div className="bg-gray-100 h-48 flex flex-col items-center justify-center gap-2 text-gray-400">
          <ImagePlaceholderIcon className="w-10 h-10" />
          <span className="text-sm">No media yet</span>
        </div>
      )}

      {/* Reactions */}
      <div className="flex items-center justify-between px-4 py-1 border-b border-gray-100">
        <div className="flex items-center gap-1 text-xs text-gray-500">
          <span>👍❤️🔥</span>
          <span>142</span>
        </div>
        <span className="text-xs text-gray-500">18 comments</span>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-around px-2 py-1">
        {[['👍', 'Like'], ['💬', 'Comment'], ['🔁', 'Repost'], ['📤', 'Send']].map(([icon, label]) => (
          <button key={label} className="flex items-center gap-1.5 px-3 py-2 rounded text-xs font-medium text-gray-600 hover:bg-gray-100 transition-colors">
            <span>{icon}</span>{label}
          </button>
        ))}
      </div>
    </div>
  )
}

// ── Facebook Preview ───────────────────────────────────────────────────────────
function FacebookPreview({ post, groupName }: { post: Post; groupName?: string }) {
  const media = post.media ?? []
  const hasMedia = media.length > 0
  const [slide, setSlide] = useSlide(media)
  const { caption, expanded, expand, needsTruncate, truncated } = useCaption(post, 'facebook')

  return (
    <div className="bg-white rounded-xl overflow-hidden w-full max-w-[420px] mx-auto shadow-2xl text-black">
      {/* Header — in a group, Facebook leads with the group and credits the poster below */}
      <div className="flex items-start gap-3 px-4 pt-4 pb-3">
        <img
          src={AVATAR(groupName ?? BRAND_NAME)}
          alt={`${groupName ?? BRAND_NAME} avatar`}
          className="w-10 h-10 rounded-full"
        />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold leading-tight truncate">{groupName ?? BRAND_NAME}</p>
          <p className="text-xs text-gray-500 flex items-center gap-1">
            {groupName ? `${BRAND_NAME} · Just now ·` : 'Just now ·'}
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-3 h-3"><circle cx="12" cy="12" r="10"/></svg>
          </p>
        </div>
        <svg viewBox="0 0 24 24" fill="none" stroke="#999" strokeWidth="2" className="w-5 h-5 shrink-0">
          <circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>
        </svg>
      </div>

      {/* Caption */}
      <div className="px-4 pb-3">
        <p className="text-sm leading-relaxed text-gray-800 whitespace-pre-wrap break-words">
          {caption
            ? (needsTruncate && !expanded
              ? <>{truncated}… <button className="text-gray-500 font-medium" onClick={expand}>See more</button></>
              : caption)
            : <span className="text-gray-400 italic">No caption yet…</span>
          }
        </p>
      </div>

      {/* Media */}
      {hasMedia && (
        <PreviewMedia media={media} platform="facebook" slide={slide} onSlide={setSlide}>
          {media.length > 1 && (
            <div className="absolute bottom-3 right-3 bg-black/60 text-white text-xs px-2 py-0.5 rounded">
              {slide + 1} / {media.length}
            </div>
          )}
        </PreviewMedia>
      )}

      {!hasMedia && (
        <div className="bg-gray-100 h-48 flex flex-col items-center justify-center gap-2 text-gray-400">
          <ImagePlaceholderIcon className="w-10 h-10" />
          <span className="text-sm">No media yet</span>
        </div>
      )}

      {/* Reactions */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-gray-100">
        <div className="flex items-center gap-1 text-xs text-gray-500">
          <span>👍❤️😆</span>
          <span>96</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <span>12 comments</span>
          <span>4 shares</span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-around px-2 py-1">
        {[['👍', 'Like'], ['💬', 'Comment'], ['↪', 'Share']].map(([icon, label]) => (
          <button key={label} className="flex items-center gap-1.5 px-3 py-2 rounded text-xs font-medium text-gray-600 hover:bg-gray-100 transition-colors">
            <span>{icon}</span>{label}
          </button>
        ))}
      </div>
    </div>
  )
}

export default function PostPreview(
  { post, platform, authorName }: { post: Post; platform?: Platform; authorName?: string },
) {
  const resolved = platform ?? primaryPlatform(post)
  if (resolved === 'instagram') return <InstagramPreview post={post} />
  if (resolved === 'linkedin') return <LinkedInPreview post={post} />
  // `authorName` is only meaningful on Facebook, where it names the group.
  return <FacebookPreview post={post} groupName={authorName} />
}
