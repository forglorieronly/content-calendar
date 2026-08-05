import { useRef, useState } from 'react'
import { format } from 'date-fns'
import type { Post } from '../types'
import { FacebookPreview, InstagramPreview, LinkedInPreview } from './PostPreview'
import { XIcon, FacebookGlyphIcon, InstagramGlyphIcon, LinkedInGlyphIcon } from './icons'
import { useEscapeKey, useFocusTrap } from '../lib/useModalA11y'

type PreviewPlatform = 'facebook' | 'instagram' | 'linkedin'

const PLATFORMS: { key: PreviewPlatform; label: string; icon: typeof FacebookGlyphIcon }[] = [
  { key: 'facebook', label: 'Facebook', icon: FacebookGlyphIcon },
  { key: 'instagram', label: 'Instagram', icon: InstagramGlyphIcon },
  { key: 'linkedin', label: 'LinkedIn', icon: LinkedInGlyphIcon },
]

interface PlatformPreviewModalProps {
  post: Post
  onClose: () => void
}

export default function PlatformPreviewModal({ post, onClose }: PlatformPreviewModalProps) {
  const [platform, setPlatform] = useState<PreviewPlatform>(post.platform === 'linkedin' ? 'linkedin' : 'instagram')
  const dialogRef = useRef<HTMLDivElement>(null)

  useEscapeKey(onClose)
  useFocusTrap(dialogRef)

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="platform-preview-title"
        className="bg-white text-black rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col shadow-2xl border border-gray-200"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 shrink-0">
          <div>
            <h2 id="platform-preview-title" className="text-lg font-bold text-gray-900">Post Preview</h2>
            <p className="text-xs text-gray-500 mt-0.5">{format(new Date(post.date), 'EEEE, MMMM d')}</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-2 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
          >
            <XIcon />
          </button>
        </div>

        {/* Platform switcher */}
        <div className="flex gap-1 bg-gray-100 rounded-xl p-1 mx-5 mt-4">
          {PLATFORMS.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => setPlatform(key)}
              aria-pressed={platform === key}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-sm font-medium transition-all ${
                platform === key ? 'bg-white text-gray-900 shadow' : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5">
          {platform === 'facebook' && <FacebookPreview post={post} />}
          {platform === 'instagram' && <InstagramPreview post={post} />}
          {platform === 'linkedin' && <LinkedInPreview post={post} />}
        </div>
      </div>
    </div>
  )
}
