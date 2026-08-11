import { PANELS } from '../config/panels'

interface Props {
  value: string
  onChange: (id: string) => void
}

/**
 * Switches between top-level workspaces (the brand calendar, a Facebook group).
 * Deliberately shares PlatformToggle's pill styling so the two read as the same
 * family of control, one sitting above the other.
 */
export default function PanelTabs({ value, onChange }: Props) {
  return (
    <div role="tablist" aria-label="Calendar" className="flex items-center gap-1 bg-surface-inset rounded-xl p-1">
      {PANELS.map(panel => {
        const selected = panel.id === value
        return (
          <button
            key={panel.id}
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(panel.id)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
              selected
                ? 'bg-brand-teal text-brand-dark'
                : 'text-gray-500 hover:text-gray-900'
            }`}
          >
            {panel.label}
          </button>
        )
      })}
    </div>
  )
}
