import type { Platform } from '../types'

/**
 * A view is one pill in the header toggle: the network whose posts it lists, and
 * whose posts those are. The three brand networks and the Facebook group sit
 * side by side, because from the planner's side they're the same kind of choice.
 *
 * Adding another group is one entry here — nothing else needs to know about it.
 */
export interface CalendarView {
  id: string
  label: string
  /** Subtitle shown under the app title while this view is active. */
  subtitle: string
  /** The network whose posts this view lists. */
  platform: Platform
  /** `posts.group_slug`: null is the brand accounts, and is matched with IS NULL. */
  groupSlug: string | null
}

export const VIEWS: CalendarView[] = [
  { id: 'instagram', label: 'Instagram', subtitle: 'Team workspace', platform: 'instagram', groupSlug: null },
  { id: 'linkedin', label: 'LinkedIn', subtitle: 'Team workspace', platform: 'linkedin', groupSlug: null },
  { id: 'facebook', label: 'Facebook', subtitle: 'Team workspace', platform: 'facebook', groupSlug: null },
  {
    id: 'wheeling-with-glorier',
    label: 'Wheeling with Glorier',
    subtitle: 'Facebook group',
    platform: 'facebook',
    groupSlug: 'wheeling-with-glorier',
  },
]

export const DEFAULT_VIEW = VIEWS[0]

/** Falls back to the first view for an unknown id, e.g. a stale saved value. */
export function viewById(id: string | null): CalendarView {
  return VIEWS.find(v => v.id === id) ?? DEFAULT_VIEW
}
