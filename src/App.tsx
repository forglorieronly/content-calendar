import { useCallback, useEffect, useState } from 'react'
import { format, addMonths, subMonths } from 'date-fns'
import Calendar from './components/Calendar'
import PlatformToggle from './components/PlatformToggle'
import PostModal from './components/PostModal'
import { ChevronLeftIcon, ChevronRightIcon, AlertIcon } from './components/icons'
import { usePosts } from './hooks/usePosts'
import { useToast } from './lib/toast'
import { DATE_KEY_FORMAT } from './lib/format'
import { STATUS_COLORS, STATUS_LABELS, type PostStatus } from './types'
import type { Platform, Post } from './types'

interface ModalState {
  date: Date
  posts: Post[]
}

const LEGEND_STATUSES: PostStatus[] = ['draft', 'in_review', 'approved', 'published']

export default function App() {
  const now = new Date()
  const [currentDate, setCurrentDate] = useState(new Date(now.getFullYear(), now.getMonth(), 1))
  const [platform, setPlatform] = useState<Platform>('instagram')
  const [modal, setModal] = useState<ModalState | null>(null)
  const { showToast } = useToast()

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth() + 1

  const { posts, loading, error, refetch } = usePosts(year, month, platform)

  useEffect(() => {
    if (error) {
      showToast(`Couldn't load the calendar: ${error}`, {
        kind: 'error',
        actionLabel: 'Retry',
        onAction: () => { refetch() },
      })
    }
  }, [error, refetch, showToast])

  const handlePrev = () => setCurrentDate(d => subMonths(d, 1))
  const handleNext = () => setCurrentDate(d => addMonths(d, 1))
  const handleToday = () => setCurrentDate(new Date(now.getFullYear(), now.getMonth(), 1))

  const handleDayClick = useCallback((date: Date, dayPosts: Post[]) => {
    setModal({ date, posts: dayPosts })
  }, [])

  const handleModalClose = () => setModal(null)

  const handleRefresh = useCallback(async () => {
    await refetch()
  }, [refetch])

  const modalPosts = modal
    ? posts.filter(p => p.date === format(modal.date, DATE_KEY_FORMAT))
    : []

  const totalPosts = posts.length
  const approvedPosts = posts.filter(p => p.status === 'approved' || p.status === 'published').length

  return (
    <div className="min-h-screen bg-page flex flex-col">
      {/* ── Header ── */}
      <header className="border-b border-border bg-surface sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2.5 mr-2">
            <div className="w-9 h-9 rounded-xl bg-brand-teal-strong text-white flex items-center justify-center shrink-0">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-5 h-5">
                <rect x="3" y="4" width="18" height="18" rx="2"/>
                <path d="M16 2v4M8 2v4M3 10h18"/>
                <path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/>
              </svg>
            </div>
            <div>
              <h1 className="text-base font-bold text-ink leading-tight">Content Calendar</h1>
              <p className="text-xs text-ink-faint leading-tight">Team workspace</p>
            </div>
          </div>

          <PlatformToggle value={platform} onChange={setPlatform} />

          <div className="flex-1" />

          <div className="flex items-center gap-3 sm:gap-4 text-xs sm:text-sm text-ink-faint">
            <span><span className="text-ink font-semibold">{totalPosts}</span> this month</span>
            <span><span className="text-brand-teal-hover font-semibold">{approvedPosts}</span> approved</span>
          </div>
        </div>
      </header>

      {/* ── Main ── */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-3 sm:px-6 py-6">
        {/* Month nav */}
        <div className="flex items-center justify-between mb-5 gap-2 flex-wrap">
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrev}
              aria-label="Previous month"
              className="w-9 h-9 rounded-xl flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface-hover border border-border transition-all"
            >
              <ChevronLeftIcon />
            </button>
            <button
              onClick={handleNext}
              aria-label="Next month"
              className="w-9 h-9 rounded-xl flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface-hover border border-border transition-all"
            >
              <ChevronRightIcon />
            </button>
            <h2 className="text-xl sm:text-2xl font-bold text-ink ml-2">
              {format(currentDate, 'MMMM yyyy')}
            </h2>
          </div>

          <button
            onClick={handleToday}
            className="px-4 py-2 text-sm font-medium rounded-xl border border-border text-ink-muted hover:text-ink hover:border-brand-teal transition-all"
          >
            Today
          </button>
        </div>

        {/* Status legend */}
        <div className="flex items-center gap-4 mb-4 text-xs text-ink-faint flex-wrap">
          {LEGEND_STATUSES.map(status => (
            <div key={status} className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: STATUS_COLORS[status] }} />
              {STATUS_LABELS[status]}
            </div>
          ))}
        </div>

        {/* Calendar grid */}
        {loading ? (
          <div className="flex items-center justify-center h-96">
            <div className="flex flex-col items-center gap-3">
              <svg className="w-8 h-8 animate-spin text-brand-teal-strong" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity=".2" strokeWidth="3"/>
                <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/>
              </svg>
              <span className="text-sm text-ink-faint">Loading calendar…</span>
            </div>
          </div>
        ) : error && posts.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-96 gap-3 text-center px-4">
            <div className="w-10 h-10 rounded-full bg-red-50 text-red-600 flex items-center justify-center">
              <AlertIcon className="w-5 h-5" />
            </div>
            <p className="text-sm text-ink-muted max-w-xs">
              Couldn't reach the calendar data. Check your connection and Supabase configuration.
            </p>
            <button
              onClick={() => refetch()}
              className="px-4 py-2 rounded-xl bg-brand-teal-strong text-white font-bold text-sm hover:bg-brand-teal-hover transition-colors"
            >
              Retry
            </button>
          </div>
        ) : (
          <Calendar
            year={year}
            month={month}
            posts={posts}
            platform={platform}
            onDayClick={handleDayClick}
          />
        )}
      </main>

      {/* ── Post Modal ── */}
      {modal && (
        <PostModal
          date={modal.date}
          platform={platform}
          initialPosts={modalPosts}
          onClose={handleModalClose}
          onRefresh={handleRefresh}
        />
      )}
    </div>
  )
}
