/**
 * The list of demos, shared by the home page, the navigation menu and
 * each demo's eyebrow and previous / next links. The order here is the
 * order everywhere.
 */

export type GroupId = 'moving' | 'time' | 'attention' | 'seeing'

export type Group = {
  id: GroupId
  title: string
  blurb: string
}

export const groups = [
  { id: 'moving', title: 'Moving', blurb: 'The hand’s share of every click: pointing at things and steering between them.' },
  { id: 'time', title: 'Time and choice', blurb: 'How long it takes to react, to choose, and how long a wait can be before you feel it.' },
  {
    id: 'attention',
    title: 'Attention and memory',
    blurb: 'What jumps out, what conflicts, what goes unseen, and how much you can hold at once.',
  },
  { id: 'seeing', title: 'Seeing', blurb: 'How the eye groups, compares and judges size and lightness.' },
] as const satisfies readonly Group[]

/** Every demo route. Adding a path here without a route in router.tsx fails to compile at the first <Link>. */
export type DemoPath = '/fitts' | '/steering' | '/reaction-time' | '/hick' | '/latency' | '/visual-search' | '/stroop' | '/change-blindness' | '/memory-span' | '/gestalt' | '/contrast' | '/weber' | '/optical-alignment'

export type DemoMeta = {
  path: DemoPath
  title: string
  law: string
  group: GroupId
  summary: string
  minutes: number
}

export const demos: readonly DemoMeta[] = [
  {
    path: '/fitts',
    title: "Fitts's law",
    law: 'Pointing',
    group: 'moving',
    summary:
      'Click targets of different sizes and distances, then see your own times line up against the index of difficulty.',
    minutes: 2,
  },
  {
    path: '/steering',
    title: 'Steering law',
    law: 'Steering',
    group: 'moving',
    summary: 'Drag through tunnels of different lengths and widths: the cousin of Fitts’s law, and why nested menus are hard.',
    minutes: 2,
  },
  {
    path: '/reaction-time',
    title: 'Simple reaction time',
    law: 'Reacting',
    group: 'time',
    summary: 'Press as soon as a circle appears. Your floor before any choice, next to your Hick results from this visit.',
    minutes: 2,
  },
  {
    path: '/hick',
    title: "Hick's law",
    law: 'Choosing',
    group: 'time',
    summary: 'Pick the named command out of 2, 4, 8 or 16 and watch your reaction time grow with every doubling.',
    minutes: 3,
  },
  {
    path: '/latency',
    title: 'Perceived latency',
    law: 'Waiting',
    group: 'time',
    summary: 'Flip a switch that answers after 0 to 700 ms. Find where “instant” turns into “I waited”.',
    minutes: 2,
  },
  {
    path: '/visual-search',
    title: 'Visual search',
    law: 'Pop-out',
    group: 'attention',
    summary: 'Find one tilted bar among 4 to 32. Watch one line stay flat and the other climb with every item added.',
    minutes: 3,
  },
  {
    path: '/stroop',
    title: 'Stroop interference',
    law: 'Conflict',
    group: 'attention',
    summary: 'Name the ink, not the word. Measure what it costs when a colour and its label disagree.',
    minutes: 2,
  },
  {
    path: '/change-blindness',
    title: 'Change blindness',
    law: 'Noticing',
    group: 'attention',
    summary: 'Something on a dashboard changes: suddenly, behind a splash, or as a slow fade. Do you catch it?',
    minutes: 3,
  },
  {
    path: '/memory-span',
    title: 'Memory span and chunking',
    law: 'Remembering',
    group: 'attention',
    summary: 'Hold a string of digits for a few seconds, ungrouped or in threes. See how far grouping stretches your span.',
    minutes: 3,
  },
  {
    path: '/gestalt',
    title: 'Gestalt grouping',
    law: 'Grouping',
    group: 'seeing',
    summary: 'Move sliders for spacing, colour and enclosure and watch the same dots regroup in front of your eyes.',
    minutes: 1,
  },
  {
    path: '/contrast',
    title: 'Contrast',
    law: 'Lightness',
    group: 'seeing',
    summary:
      'Match a grey square across dark and light backgrounds, then compare what you saw with the WCAG contrast ratio.',
    minutes: 3,
  },
  {
    path: '/weber',
    title: 'Just-noticeable difference',
    law: 'Weber’s law',
    group: 'seeing',
    summary: 'Which bar is longer? Find the smallest difference you can see, and watch it grow with the size of the bars.',
    minutes: 3,
  },
  {
    path: '/optical-alignment',
    title: 'Optical alignment',
    law: 'Optical vs metric',
    group: 'seeing',
    summary: 'Size a circle to match a square and centre a play icon by eye. See how far “looks right” is from the numbers.',
    minutes: 2,
  },
]

/** Demos in catalogue order, grouped. Groups without demos are left out. */
export function demosByGroup(): { group: Group; demos: DemoMeta[] }[] {
  return groups
    .map((group) => ({ group, demos: demos.filter((d) => d.group === group.id) }))
    .filter((g) => g.demos.length > 0)
}

/** Demos in reading order: the group order first, then the order within each group. */
export const sequence: readonly DemoMeta[] = demosByGroup().flatMap((g) => g.demos)

export function demoMeta(path: DemoPath): DemoMeta {
  // Every DemoPath has an entry, so the fallback never runs; it keeps the return type honest.
  return demos.find((d) => d.path === path) ?? demos[0]!
}

export function groupOf(path: DemoPath): Group {
  const id = demoMeta(path).group
  return groups.find((g) => g.id === id) ?? groups[0]
}

/** The demos before and after this one in reading order (none at the ends). */
export function neighbours(path: DemoPath): { previous?: DemoMeta; next?: DemoMeta } {
  const i = sequence.findIndex((d) => d.path === path)
  return { previous: sequence[i - 1], next: sequence[i + 1] }
}

export function isDemoPath(pathname: string): boolean {
  return demos.some((d) => d.path === pathname)
}
