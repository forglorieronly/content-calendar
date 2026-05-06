import { useState, useCallback } from 'react'
import { format, addMonths, subMonths } from 'date-fns'
import Calendar from './components/Calendar'
import PlatformToggle from './components/PlatformToggle'
import PostModal from './components/PostModal'
import { usePosts } from './hooks/usePosts'
import type { Platform, Post } from './types'

const ChevronLeft = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-5 h-5">
    <path d="M15 18l-6-6 6-6"/>
  </svg>
)
const ChevronRight = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="w-5 h-5">
    <path d="M9 18l6-6-6-6"/>
  </svg>
)

interface ModalState {
  date: Date
  posts: Post[]
}

export default function App() {
  const now = new Date()
  const [currentDate, setCurrentDate] = useState(new Date(now.getFullYear(), now.getMonth(), 1))
  const [platform, setPlatform] = useState<Platform>('instagram')
  const [modal, setModal] = useState<ModalState | null>(null)

  const year = currentDate.getFullYear()
  const month = currentDate.getMonth() + 1

  const { posts, loading, refetch } = usePosts(year, month, platform)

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
    ? posts.filter(p => p.date === format(modal.date, 'yyyy-MM-dd'))
    : []

  const totalPosts = posts.length
  const approvedPosts = posts.filter(p => p.status === 'approved' || p.status === 'published').length

  return (
    <div className="min-h-screen bg-[#2C2C2C] flex flex-col">
      {/* ── Header ── */}
      <header className="border-b border-[#383838] bg-[#242424] sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2.5 mr-2">
            <div className="w-9 h-9 rounded-xl bg-[#13BDCE] flex items-center justify-center shrink-0">
              <svg viewBox="0 0 24 24" fill="none" stroke="#2C2C2C" strokeWidth="2.5" className="w-5 h-5">
                <rect x="3" y="4" width="18" height="18" rx="2"/>
                <path d="M16 2v4M8 2v4M3 10h18"/>
                <path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/>
              </svg>
            </div>
            <div>
              <h1 className="text-base font-bold text-white leading-tight">Content Calendar</h1>
              <p className="text-xs text-gray-500 leading-tight">Team workspace</p>
            </div>
          </div>

          <PlatformToggle value={platform} onChange={setPlatform} />

          <div className="flex-1" />

          <div className="hidden sm:flex items-center gap-4 text-sm text-gray-500">
            <span><span className="text-white font-semibold">{totalPosts}</span> posts this month</span>
            <span><span className="text-[#13BDCE] font-semibold">{approvedPosts}</span> approved</span>
          </div>
        </div>
      </header>

      {/* ── Main ── */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-6">
        {/* Month nav */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrev}
              className="w-9 h-9 rounded-xl flex items-center justify-center text-gray-400 hover:text-white hover:bg-[#333] border border-[#383838] transition-all"
            >
              <ChevronLeft />
            </button>
            <button
              onClick={handleNext}
              className="w-9 h-9 rounded-xl flex items-center justify-center text-gray-400 hover:text-white hover:bg-[#333] border border-[#383838] transition-all"
            >
              <ChevronRight />
            </button>
            <h2 className="text-2xl font-bold text-white ml-2">
              {format(currentDate, 'MMMM yyyy')}
            </h2>
          </div>

          <button
            onClick={handleToday}
            className="px-4 py-2 text-sm font-medium rounded-xl border border-[#383838] text-gray-400 hover:text-white hover:border-[#13BDCE]/50 transition-all"
          >
            Today
          </button>
        </div>

        {/* Status legend */}
        <div className="flex items-center gap-4 mb-4 text-xs text-gray-500 flex-wrap">
          {[
            { color: '#6b7280', label: 'Draft' },
            { color: '#f59e0b', label: 'In Review' },
            { color: '#10b981', label: 'Approved' },
            { color: '#13BDCE', label: 'Published' },
          ].map(({ color, label }) => (
            <div key={label} className="flex items-center gap-1.5">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
              {label}
            </div>
          ))}
        </div>

        {/* Calendar grid */}
        {loading ? (
          <div className="flex items-center justify-center h-96">
            <div className="flex flex-col items-center gap-3">
              <svg className="w-8 h-8 animate-spin text-[#13BDCE]" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity=".2" strokeWidth="3"/>
                <path d="M12 2a10 10 0 0 1 10 10" stroke="#13BDCE" strokeWidth="3" strokeLinecap="round"/>
              </svg>
              <span className="text-sm text-gray-500">Loading calendar…</span>
            </div>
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
