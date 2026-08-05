import { useState } from 'react'
import type { Post, Platform, PostMedia } from '../types'
import { captionFor } from '../types'
import { ChevronLeftIcon, ChevronRightIcon, ImagePlaceholderIcon } from './icons'

const AVATAR = (name: string) => `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=13BDCE&color=2C2C2C&size=40`

/** Shared shell so all three previews sit at the same width in the preview panel. */
const CARD = 'bg-white rounded-xl overflow-hidden w-full max-w-[440px] mx-auto shadow-lg ring-1 ring-black/5 text-black'

const EmptyMedia = ({ iconClass = 'w-12 h-12' }: { iconClass?: string }) => (
  <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-gray-400">
    <ImagePlaceholderIcon className={iconClass} />
    <span className="text-sm">No media yet</span>
  </div>
)

/** Prev/next arrows + the carousel state shared by every platform's media area. */
function useCarousel(media: PostMedia[]) {
  const [slide, setSlide] = useState(0)
  const safeSlide = Math.min(slide, Math.max(media.length - 1, 0))
  return {
    slide: safeSlide,
    current: media[safeSlide],
    hasPrev: safeSlide > 0,
    hasNext: safeSlide < media.length - 1,
    prev: () => setSlide(s => s - 1),
    next: () => setSlide(s => s + 1),
  }
}

function CarouselArrows({ size = 'w-7 h-7', onPrev, onNext, hasPrev, hasNext }: {
  size?: string
  onPrev: () => void
  onNext: () => void
  hasPrev: boolean
  hasNext: boolean
}) {
  const base = `absolute top-1/2 -translate-y-1/2 bg-white/80 rounded-full ${size} flex items-center justify-center shadow text-[#333]`
  return (
    <>
      {hasPrev && (
        <button onClick={onPrev} aria-label="Previous slide" className={`${base} left-2`}>
          <ChevronLeftIcon className="w-4 h-4" />
        </button>
      )}
      {hasNext && (
        <button onClick={onNext} aria-label="Next slide" className={`${base} right-2`}>
          <ChevronRightIcon className="w-4 h-4" />
        </button>
      )}
    </>
  )
}

function MediaFrame({ media }: { media: PostMedia }) {
  return media.file_type.startsWith('video/')
    ? <video src={media.file_url} className="w-full h-full object-cover" controls />
    : <img src={media.file_url} alt="" className="w-full h-full object-cover" />
}

// ── Instagram Preview ──────────────────────────────────────────────────────────
function InstagramPreview({ post, caption }: { post: Post; caption: string }) {
  const media = post.media ?? []
  const carousel = useCarousel(media)

  return (
    <div className={CARD}>
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-100">
        <img src={AVATAR('Your Brand')} alt="" className="w-9 h-9 rounded-full ring-2 ring-brand-teal" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold leading-tight">your_brand</p>
          <p className="text-xs text-gray-500">Sponsored</p>
        </div>
        <svg viewBox="0 0 24 24" fill="none" stroke="#999" strokeWidth="2" className="w-5 h-5">
          <circle cx="12" cy="5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="12" cy="19" r="1"/>
        </svg>
      </div>

      {/* Media */}
      <div className="relative bg-gray-100 aspect-square">
        {carousel.current ? (
          <>
            <MediaFrame media={carousel.current} />
            {media.length > 1 && (
              <>
                <CarouselArrows hasPrev={carousel.hasPrev} hasNext={carousel.hasNext} onPrev={carousel.prev} onNext={carousel.next} />
                <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1">
                  {media.map((m, i) => (
                    <div key={m.id} className={`w-1.5 h-1.5 rounded-full transition-colors ${i === carousel.slide ? 'bg-white' : 'bg-white/40'}`} />
                  ))}
                </div>
              </>
            )}
          </>
        ) : <EmptyMedia />}

        {post.post_type !== 'single' && (
          <div className="absolute top-2 right-2 bg-black/60 rounded-md px-2 py-0.5 text-white text-xs font-medium">
            {post.post_type === 'carousel' ? '🎠 Carousel' : '▶ Video'}
          </div>
        )}
      </div>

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
        <p className="text-sm leading-relaxed whitespace-pre-wrap">
          <span className="font-semibold mr-1">your_brand</span>
          {caption || <span className="text-gray-400 italic">No caption yet…</span>}
        </p>
      </div>
    </div>
  )
}

/** Caption with a "see more" fold, as LinkedIn and Facebook both do. */
function FoldedCaption({ caption, limit }: { caption: string; limit: number }) {
  const [expanded, setExpanded] = useState(false)
  if (!caption) return <span className="text-gray-400 italic">No caption yet…</span>
  if (caption.length <= limit || expanded) return <>{caption}</>
  return (
    <>
      {caption.slice(0, limit)}…{' '}
      <button className="text-gray-500 font-medium" onClick={() => setExpanded(true)}>see more</button>
    </>
  )
}

// ── LinkedIn Preview ───────────────────────────────────────────────────────────
function LinkedInPreview({ post, caption }: { post: Post; caption: string }) {
  const media = post.media ?? []
  const carousel = useCarousel(media)

  return (
    <div className={CARD}>
      {/* Header */}
      <div className="flex items-start gap-3 px-4 pt-4 pb-3">
        <img src={AVATAR('Your Brand')} alt="" className="w-12 h-12 rounded-full" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold leading-tight">Your Brand</p>
          <p className="text-xs text-gray-500">Your company • 1st</p>
          <p className="text-xs text-gray-400">Just now • 🌐</p>
        </div>
        <button className="text-[#0A66C2] text-sm font-semibold border border-[#0A66C2] rounded-full px-3 py-1">Follow</button>
      </div>

      {/* Caption */}
      <div className="px-4 pb-3">
        <p className="text-sm leading-relaxed text-gray-800 whitespace-pre-wrap">
          <FoldedCaption caption={caption} limit={150} />
        </p>
      </div>

      {/* Media */}
      <div className="relative bg-gray-100 aspect-video">
        {carousel.current ? (
          <>
            <MediaFrame media={carousel.current} />
            {media.length > 1 && (
              <>
                <CarouselArrows size="w-8 h-8" hasPrev={carousel.hasPrev} hasNext={carousel.hasNext} onPrev={carousel.prev} onNext={carousel.next} />
                <div className="absolute bottom-3 right-3 bg-black/60 text-white text-xs px-2 py-0.5 rounded">
                  {carousel.slide + 1} / {media.length}
                </div>
              </>
            )}
          </>
        ) : <EmptyMedia iconClass="w-10 h-10" />}
      </div>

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
function FacebookPreview({ post, caption }: { post: Post; caption: string }) {
  const media = post.media ?? []
  const carousel = useCarousel(media)

  return (
    <div className={CARD}>
      {/* Header */}
      <div className="flex items-center gap-3 px-4 pt-4 pb-3">
        <img src={AVATAR('Your Brand')} alt="" className="w-10 h-10 rounded-full" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold leading-tight">Your Brand</p>
          <p className="text-xs text-gray-500">Sponsored · 🌐</p>
        </div>
        <svg viewBox="0 0 24 24" fill="none" stroke="#999" strokeWidth="2" className="w-5 h-5">
          <circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>
        </svg>
      </div>

      {/* Caption */}
      <div className="px-4 pb-3">
        <p className="text-sm leading-relaxed text-gray-800 whitespace-pre-wrap">
          <FoldedCaption caption={caption} limit={200} />
        </p>
      </div>

      {/* Media */}
      <div className="relative bg-gray-100 aspect-[4/3]">
        {carousel.current ? (
          <>
            <MediaFrame media={carousel.current} />
            {media.length > 1 && (
              <>
                <CarouselArrows size="w-8 h-8" hasPrev={carousel.hasPrev} hasNext={carousel.hasNext} onPrev={carousel.prev} onNext={carousel.next} />
                <div className="absolute bottom-3 right-3 bg-black/60 text-white text-xs px-2 py-0.5 rounded">
                  {carousel.slide + 1} / {media.length}
                </div>
              </>
            )}
          </>
        ) : <EmptyMedia iconClass="w-10 h-10" />}
      </div>

      {/* Reactions */}
      <div className="flex items-center justify-between px-4 py-2">
        <div className="flex items-center gap-1 text-xs text-gray-500">
          <span>👍❤️</span>
          <span>238</span>
        </div>
        <span className="text-xs text-gray-500">31 comments · 12 shares</span>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-around px-2 py-1 border-t border-gray-100">
        {[['👍', 'Like'], ['💬', 'Comment'], ['↗', 'Share']].map(([icon, label]) => (
          <button key={label} className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded text-sm font-medium text-[#1877F2] hover:bg-gray-100 transition-colors">
            <span>{icon}</span>{label}
          </button>
        ))}
      </div>
    </div>
  )
}

interface Props {
  post: Post
  /** Which platform to render — independent of `post.platforms`, so the editor can preview all three. */
  platform: Platform
}

export default function PostPreview({ post, platform }: Props) {
  const caption = captionFor(post, platform)
  // Keyed so switching platforms resets carousel/fold state rather than carrying it over.
  if (platform === 'instagram') return <InstagramPreview key="instagram" post={post} caption={caption} />
  if (platform === 'facebook') return <FacebookPreview key="facebook" post={post} caption={caption} />
  return <LinkedInPreview key="linkedin" post={post} caption={caption} />
}
