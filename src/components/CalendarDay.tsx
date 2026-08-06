import { format, isWeekend } from 'date-fns'
import type { Post, Platform } from '../types'
import { STATUS_COLORS } from '../types'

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
}

export default function CalendarDay({ date, posts, isCurrentMonth, isToday, onClick }: Props) {
  const dayNum = format(date, 'd')
  const weekend = isCurrentMonth && isWeekend(date)
  const visible = posts.slice(0, 3)
  const overflow = posts.length - 3
  const label = `${format(date, 'EEEE, MMMM d')}, ${posts.length} post${posts.length !== 1 ? 's' : ''}`

  return (
    <div
      onClick={onClick}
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
        ${!isCurrentMonth
          ? 'bg-surface-dim border-border-subtle opacity-40 hover:opacity-60'
          : weekend
            ? 'bg-surface-dim border-border-subtle hover:border-brand-teal hover:bg-surface-header'
            : 'bg-surface-card border-border-muted hover:border-brand-teal hover:bg-surface-header'}
        ${isToday ? 'border-brand-teal ring-1 ring-brand-teal/30' : ''}
      `}
    >
      {/* Day number */}
      <div className="flex items-start justify-between mb-1">
        <span className={`
          text-sm font-semibold w-7 h-7 flex items-center justify-center rounded-full transition-colors
          ${isToday
            ? 'bg-brand-teal text-brand-dark'
            : `${weekend ? 'text-gray-400' : 'text-gray-300'} group-hover:text-white`}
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
            className="flex items-center gap-1.5 px-1.5 py-1 rounded text-xs truncate"
            style={{ backgroundColor: STATUS_COLORS[post.status] + '18', borderLeft: `2px solid ${STATUS_COLORS[post.status]}` }}
          >
            <PostTypeIcon type={post.post_type} />
            <span className="truncate text-gray-300" style={{ maxWidth: '80px' }}>
              {post.caption || '—'}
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
