import type { Platform } from '../types'
import { PLATFORMS, PLATFORM_LABELS } from '../types'
import { PLATFORM_ICONS } from './icons'

interface Props {
  value: Platform
  onChange: (p: Platform) => void
}

export default function PlatformToggle({ value, onChange }: Props) {
  return (
    <div className="flex items-center gap-1 bg-surface-inset rounded-xl p-1">
      {PLATFORMS.map(platform => {
        const Icon = PLATFORM_ICONS[platform]
        const active = value === platform
        return (
          <button
            key={platform}
            onClick={() => onChange(platform)}
            aria-pressed={active}
            className={`flex items-center gap-2 px-3 sm:px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
              active
                ? 'bg-brand-teal-strong text-white shadow-sm'
                : 'text-ink-muted hover:text-ink hover:bg-surface-hover'
            }`}
          >
            <Icon />
            {PLATFORM_LABELS[platform]}
          </button>
        )
      })}
    </div>
  )
}
