import { useState } from 'react'
import { format, isWeekend } from 'date-fns'
import type { Post, Platform } from '../types'
import { STATUS_COLORS, captionFor } from '../types'

const PostTypeIcon = ({ type }: { type: Post['post_type'] }) => {
  if (type === 'carousel') return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3 h-3">
      <rect x="2" y="3" width="20" height="14" rx="2"/>
      <path d="M8 21h8M12 17v4"/>
    </svg>
  )
  if (type === 'video') return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3 h-3">
      <polygon points="5 3 19 12 5 21 5 3"/>
    </svg>
  )
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="w-3 h-3">
      <rect x="3" y="3" width="18" height="18" rx="2"/>
      <circle cx="8.5" cy="8.5" r="1.5"/>
      <path d="M21 15l-5-5L5 21"/>
    </svg>
  )
}

interface Props {
  date: Date
  posts: Post[]
  platform: Platform
  isCurrentMonth: boolean
  isToday: boolean
  onClick: () => void
  onPostMove: (postId: string, targetDate: Date) => void
}

export default function CalendarDay({ date, posts, platform, isCurrentMonth, isToday, onClick, onPostMove }: Props) {
  const dayNum = format(date, 'd')
  // Saturday/Sunday regardless of which day the grid starts on.
  const weekend = isWeekend(date)
  const [dragOver, setDragOver] = useState(false)
  const visible = posts.slice(0, 3)
  const overflow = posts.length - 3
  const label = `${format(date, 'EEEE, MMMM d')}, ${posts.length} post${posts.length !== 1 ? 's' : ''}`

  return (
    <div
      onClick={onClick}
      onDragOver={e => {
        // Without preventDefault the browser never fires a drop.
        e.preventDefault()
        e.dataTransfer.dropEffect = 'move'
        setDragOver(true)
      }}
      onDragLeave={e => {
        // Dragging across a child chip fires dragleave on the cell too; ignore
        // those so the highlight doesn't flicker.
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragOver(false)
      }}
      onDrop={e => {
        e.preventDefault()
        setDragOver(false)
        const postId = e.dataTransfer.getData('text/plain')
        if (postId) onPostMove(postId, date)
      }}
      onKeyDown={e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onClick()
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={label}
      className={`
        relative min-h-[110px] p-2 rounded-lg cursor-pointer border transition-all duration-150 group focus-visible:outline-2 focus-visible:outline-brand-teal focus-visible:outline-offset-1
        ${isCurrentMonth
          ? `border-border-muted hover:border-brand-teal ${weekend ? 'bg-surface-inset' : 'bg-surface-card hover:bg-surface-header'}`
          : 'bg-surface-dim border-border-subtle opacity-40 hover:opacity-60'}
        ${isToday ? 'border-brand-teal ring-1 ring-brand-teal/30' : ''}
        ${dragOver ? 'border-brand-teal ring-2 ring-brand-teal/50' : ''}
      `}
    >
      {/* Day number */}
      <div className="flex items-start justify-between mb-1">
        <span className={`
          text-sm font-semibold w-7 h-7 flex items-center justify-center rounded-full transition-colors
          ${isToday ? 'bg-brand-teal text-brand-dark' : 'text-gray-600 group-hover:text-gray-900'}
        `}>
          {dayNum}
        </span>
        {posts.length > 0 && (
          <span className="text-xs text-brand-teal font-medium opacity-0 group-hover:opacity-100 transition-opacity">
            +Add
          </span>
        )}
      </div>

      {/* Post chips */}
      <div className="flex flex-col gap-1">
        {visible.map(post => (
          <div
            key={post.id}
            draggable
            onDragStart={e => {
              e.stopPropagation()
              e.dataTransfer.setData('text/plain', post.id)
              e.dataTransfer.effectAllowed = 'move'
            }}
            title="Drag to another day to reschedule"
            className="flex items-center gap-1.5 px-1.5 py-1 rounded text-xs truncate cursor-grab active:cursor-grabbing"
            style={{ backgroundColor: STATUS_COLORS[post.status] + '18', borderLeft: `2px solid ${STATUS_COLORS[post.status]}` }}
          >
            <PostTypeIcon type={post.post_type} />
            <span className="truncate text-gray-700" style={{ maxWidth: '80px' }}>
              {captionFor(post, platform) || '—'}
            </span>
          </div>
        ))}
        {overflow > 0 && (
          <div className="text-xs text-brand-teal pl-1">+{overflow} more</div>
        )}
      </div>

      {/* Add button shown on empty days */}
      {posts.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-lg">
          <div className="w-7 h-7 rounded-full border-2 border-dashed border-brand-teal/60 flex items-center justify-center text-brand-teal/60">
            <span className="text-lg leading-none mb-0.5">+</span>
          </div>
        </div>
      )}
    </div>
  )
}
