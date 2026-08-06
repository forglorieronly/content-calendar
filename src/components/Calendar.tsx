import { useMemo } from 'react'
import {
  startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  eachDayOfInterval, isSameMonth, isToday, format
} from 'date-fns'
import CalendarDay from './CalendarDay'
import type { Post, Platform } from '../types'
import { DATE_KEY_FORMAT } from '../lib/format'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const WEEK_STARTS_ON = 1 // Monday

interface Props {
  year: number
  month: number
  posts: Post[]
  platform: Platform
  onDayClick: (date: Date, posts: Post[]) => void
}

export default function Calendar({ year, month, posts, platform, onDayClick }: Props) {
  const currentMonthDate = new Date(year, month - 1, 1)

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentMonthDate), { weekStartsOn: WEEK_STARTS_ON })
    const end = endOfWeek(endOfMonth(currentMonthDate), { weekStartsOn: WEEK_STARTS_ON })
    return eachDayOfInterval({ start, end })
  }, [year, month])

  const postsByDate = useMemo(() => {
    const map = new Map<string, Post[]>()
    posts.forEach(p => {
      const key = p.date
      if (!map.has(key)) map.set(key, [])
      map.get(key)!.push(p)
    })
    return map
  }, [posts])

  return (
    <div className="fade-in overflow-x-auto -mx-3 px-3 sm:mx-0 sm:px-0">
      <div className="flex flex-col gap-2 min-w-[640px]">
        {/* Weekday headers */}
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {WEEKDAYS.map((day, i) => {
            const isWeekendColumn = i >= 5
            return (
              <div
                key={day}
                className={`
                  text-center text-xs font-semibold py-2 uppercase tracking-wider
                  ${isWeekendColumn ? 'text-gray-600 bg-surface-dim rounded-md' : 'text-gray-500'}
                `}
              >
                {day}
              </div>
            )
          })}
        </div>

        {/* Day grid */}
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {days.map(date => {
            const key = format(date, DATE_KEY_FORMAT)
            const dayPosts = postsByDate.get(key) ?? []
            return (
              <CalendarDay
                key={key}
                date={date}
                posts={dayPosts}
                platform={platform}
                isCurrentMonth={isSameMonth(date, currentMonthDate)}
                isToday={isToday(date)}
                onClick={() => onDayClick(date, dayPosts)}
              />
            )
          })}
        </div>
      </div>
    </div>
  )
}
