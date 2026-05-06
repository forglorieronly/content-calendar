import { useMemo } from 'react'
import {
  startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  eachDayOfInterval, isSameMonth, isToday, format
} from 'date-fns'
import CalendarDay from './CalendarDay'
import type { Post, Platform } from '../types'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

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
    const start = startOfWeek(startOfMonth(currentMonthDate))
    const end = endOfWeek(endOfMonth(currentMonthDate))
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
    <div className="flex flex-col gap-2 fade-in">
      {/* Weekday headers */}
      <div className="grid grid-cols-7 gap-2">
        {WEEKDAYS.map(day => (
          <div key={day} className="text-center text-xs font-semibold text-gray-500 py-2 uppercase tracking-wider">
            {day}
          </div>
        ))}
      </div>

      {/* Day grid */}
      <div className="grid grid-cols-7 gap-2">
        {days.map(date => {
          const key = format(date, 'yyyy-MM-dd')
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
  )
}
