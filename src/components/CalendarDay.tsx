import { format } from 'date-fns'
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
  const visible = posts.slice(0, 3)
  const overflow = posts.length - 3

  return (
    <div
      onClick={onClick}
      className={`
        relative min-h-[120px] p-2 rounded-lg cursor-pointer border transition-all duration-150 group
        ${isCurrentMonth
          ? 'bg-[#1e1e1e] border-[#333] hover:border-[#13BDCE] hover:bg-[#242424]'
          : 'bg-[#181818] border-[#282828] opacity-40 hover:opacity-60'}
        ${isToday ? 'border-[#13BDCE] ring-1 ring-[#13BDCE]/30' : ''}
      `}
    >
      {/* Day number */}
      <div className="flex items-start justify-between mb-1">
        <span className={`
          text-sm font-semibold w-7 h-7 flex items-center justify-center rounded-full transition-colors
          ${isToday ? 'bg-[#13BDCE] text-[#2C2C2C]' : 'text-gray-300 group-hover:text-white'}
        `}>
          {dayNum}
        </span>
        {posts.length > 0 && (
          <span className="text-xs text-[#13BDCE] font-medium opacity-0 group-hover:opacity-100 transition-opacity">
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
          <div className="text-xs text-[#13BDCE] pl-1">+{overflow} more</div>
        )}
      </div>

      {/* Add button shown on empty days */}
      {posts.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity rounded-lg">
          <div className="w-7 h-7 rounded-full border-2 border-dashed border-[#13BDCE]/60 flex items-center justify-center text-[#13BDCE]/60">
            <span className="text-lg leading-none mb-0.5">+</span>
          </div>
        </div>
      )}
    </div>
  )
}
