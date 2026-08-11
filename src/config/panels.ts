import { PLATFORMS, type Platform } from '../types'

/**
 * A panel is a top-level workspace in the header: which networks you can plan
 * for, and whose posts you're looking at.
 *
 * The main calendar covers Glorier's own accounts. A Facebook group gets its
 * own panel so its schedule is planned separately and never mixes into the
 * brand accounts' calendar or their counts.
 */
export interface Panel {
  id: string
  label: string
  /** Subtitle shown under the app title while this panel is active. */
  subtitle: string
  /** Networks selectable in this panel. A single entry hides the platform toggle. */
  platforms: Platform[]
  /**
   * The `group_slug` column on `posts`. `null` means the main brand accounts,
   * and is matched with `IS NULL` rather than equality.
   */
  groupSlug: string | null
}

export const PANELS: Panel[] = [
  {
    id: 'calendar',
    label: 'Content Calendar',
    subtitle: 'Team workspace',
    platforms: PLATFORMS,
    groupSlug: null,
  },
  {
    id: 'wheeling-with-glorier',
    label: 'Wheeling with Glorier',
    subtitle: 'Facebook group',
    platforms: ['facebook'],
    groupSlug: 'wheeling-with-glorier',
  },
]

export const DEFAULT_PANEL = PANELS[0]

/** Falls back to the main calendar for an unknown id (e.g. a stale saved value). */
export function panelById(id: string | null): Panel {
  return PANELS.find(p => p.id === id) ?? DEFAULT_PANEL
}
