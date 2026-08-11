import type { ReactElement } from 'react'
import { VIEWS } from '../config/views'
import { UsersIcon } from './icons'
import { InstagramIcon, LinkedInIcon, FacebookIcon } from './PlatformToggle'

/**
 * Icons live here rather than in the config so `views.ts` stays free of JSX.
 * Anything without a brand mark of its own — a group — falls back to UsersIcon.
 */
const ICONS: Record<string, (props: { className?: string }) => ReactElement> = {
  instagram: InstagramIcon,
  linkedin: LinkedInIcon,
  facebook: FacebookIcon,
}

interface Props {
  value: string
  onChange: (id: string) => void
}

/**
 * The header's single control: the three brand networks and the Facebook group,
 * side by side. Not to be confused with PlatformToggle, which switches the
 * caption you're editing inside the post modal and only ever lists real networks.
 */
export default function ViewToggle({ value, onChange }: Props) {
  return (
    <div role="tablist" aria-label="Calendar" className="flex items-center gap-1 bg-surface-inset rounded-xl p-1">
      {VIEWS.map(view => {
        const Icon = ICONS[view.id] ?? UsersIcon
        const selected = view.id === value
        return (
          <button
            key={view.id}
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(view.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
              selected
                ? 'bg-brand-teal text-brand-dark'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            <Icon />
            {view.label}
          </button>
        )
      })}
    </div>
  )
}
