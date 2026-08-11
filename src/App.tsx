import { useCallback, useEffect, useRef, useState } from 'react'
import { format, addMonths, subMonths, isSameMonth, startOfMonth } from 'date-fns'
import Calendar from './components/Calendar'
import PanelTabs from './components/PanelTabs'
import PlatformToggle from './components/PlatformToggle'
import PostModal from './components/PostModal'
import { ChevronLeftIcon, ChevronRightIcon, AlertIcon } from './components/icons'
import { panelById } from './config/panels'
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

/** The panel is the app's top-level context, so it's worth surviving a reload. */
const PANEL_STORAGE_KEY = 'content-calendar:panel'

export default function App() {
  const now = new Date()
  const [currentDate, setCurrentDate] = useState(new Date(now.getFullYear(), now.getMonth(), 1))
  const [platform, setPlatform] = useState<Platform>('instagram')
  const [panelId, setPanelId] = useState(() => panelById(localStorage.getItem(PANEL_STORAGE_KEY)).id)
  const [modal, setModal] = useState<ModalState | null>(null)
  const { showToast } = useToast()

  const panel = panelById(panelId)

  useEffect(() => { localStorage.setItem(PANEL_STORAGE_KEY, panelId) }, [panelId])

  // Derived rather than stored, so leaving a single-network panel restores
  // whichever network was selected before instead of resetting it.
  const activePlatform = panel.platforms.includes(platform) ? platform : panel.platforms[0]

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth() + 1

  const { posts, loading, error, refetch, movePost } = usePosts(year, month, activePlatform, panel.groupSlug)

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

  // A toast's Undo action outlives the render that created it, so it must not
  // close over a stale month window — read both through a ref instead.
  const latest = useRef({ movePost, currentDate })
  latest.current = { movePost, currentDate }

  const applyMove = useCallback(async (postId: string, to: string) => {
    await latest.current.movePost(postId, to)
    // Follow the post across months so it never silently leaves the view.
    const target = new Date(`${to}T00:00:00`)
    if (!isSameMonth(target, latest.current.currentDate)) {
      setCurrentDate(startOfMonth(target))
    }
  }, [])

  // Reschedule by drag.
  const handlePostMove = useCallback(async (postId: string, targetDate: Date) => {
    const post = posts.find(p => p.id === postId)
    if (!post) return

    const to = format(targetDate, DATE_KEY_FORMAT)
    const from = post.date
    if (to === from) return

    try {
      await applyMove(postId, to)
      showToast(`Moved to ${format(targetDate, 'EEE, MMM d')}`, {
        actionLabel: 'Undo',
        onAction: () => {
          applyMove(postId, from).catch(() => {
            showToast('Could not undo the move. Please try again.', { kind: 'error' })
          })
        },
      })
    } catch {
      showToast('Could not move the post. Please try again.', { kind: 'error' })
    }
  }, [posts, applyMove, showToast])

  const modalPosts = modal
    ? posts.filter(p => p.date === format(modal.date, DATE_KEY_FORMAT))
    : []

  const totalPosts = posts.length
  const approvedPosts = posts.filter(p => p.status === 'approved' || p.status === 'published').length

  return (
    <div className="min-h-screen bg-surface flex flex-col">
      {/* ── Header ── */}
      <header className="border-b border-border bg-surface-header sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 pb-3 flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-3 mr-2 min-w-0">
            <img
              src="/glorier-logo.svg"
              alt="Glorier"
              className="h-7 w-auto shrink-0"
            />
            <div className="h-8 w-px bg-border shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h1 className="text-base font-bold text-gray-900 leading-tight truncate">Content Calendar</h1>
              <p className="text-xs text-gray-600 leading-tight truncate">{panel.subtitle}</p>
            </div>
          </div>

          <div className="flex-1" />

          <div className="flex items-center gap-3 sm:gap-4 text-xs sm:text-sm text-gray-600">
            <span><span className="text-gray-900 font-semibold">{totalPosts}</span> this month</span>
            <span><span className="text-brand-teal font-semibold">{approvedPosts}</span> approved</span>
          </div>
        </div>

        {/* Which workspace, then which network within it. */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pb-3 flex items-center gap-3 flex-wrap">
          <PanelTabs value={panel.id} onChange={setPanelId} />
          {panel.platforms.length > 1 && (
            <PlatformToggle value={activePlatform} onChange={setPlatform} />
          )}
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
              className="w-9 h-9 rounded-xl flex items-center justify-center text-gray-500 hover:text-gray-900 hover:bg-surface-hover border border-border transition-all"
            >
              <ChevronLeftIcon />
            </button>
            <button
              onClick={handleNext}
              aria-label="Next month"
              className="w-9 h-9 rounded-xl flex items-center justify-center text-gray-500 hover:text-gray-900 hover:bg-surface-hover border border-border transition-all"
            >
              <ChevronRightIcon />
            </button>
            <h2 className="text-xl sm:text-2xl font-bold text-gray-900 ml-2">
              {format(currentDate, 'MMMM yyyy')}
            </h2>
          </div>

          <button
            onClick={handleToday}
            className="px-4 py-2 text-sm font-medium rounded-xl border border-border text-gray-500 hover:text-gray-900 hover:border-brand-teal/50 transition-all"
          >
            Today
          </button>
        </div>

        {/* Status legend */}
        <div className="flex items-center gap-4 mb-4 text-xs text-gray-600 flex-wrap">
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
              <svg className="w-8 h-8 animate-spin text-brand-teal" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity=".2" strokeWidth="3"/>
                <path d="M12 2a10 10 0 0 1 10 10" stroke="#13BDCE" strokeWidth="3" strokeLinecap="round"/>
              </svg>
              <span className="text-sm text-gray-600">Loading calendar…</span>
            </div>
          </div>
        ) : error && posts.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-96 gap-3 text-center px-4">
            <div className="w-10 h-10 rounded-full bg-red-500/10 text-red-400 flex items-center justify-center">
              <AlertIcon className="w-5 h-5" />
            </div>
            <p className="text-sm text-gray-500 max-w-xs">
              Couldn't reach the calendar data. Check your connection and Supabase configuration.
            </p>
            <button
              onClick={() => refetch()}
              className="px-4 py-2 rounded-xl bg-brand-teal text-brand-dark font-bold text-sm hover:bg-brand-teal-hover transition-colors"
            >
              Retry
            </button>
          </div>
        ) : (
          <Calendar
            year={year}
            month={month}
            posts={posts}
            platform={activePlatform}
            onDayClick={handleDayClick}
            onPostMove={handlePostMove}
          />
        )}
      </main>

      {/* ── Post Modal ── */}
      {modal && (
        <PostModal
          date={modal.date}
          platform={activePlatform}
          platformOptions={panel.platforms}
          groupSlug={panel.groupSlug}
          groupLabel={panel.groupSlug ? panel.label : null}
          initialPosts={modalPosts}
          onClose={handleModalClose}
          onRefresh={handleRefresh}
        />
      )}
    </div>
  )
}
