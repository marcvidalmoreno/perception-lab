/** The list of demos, shared by the home page and the navigation. */
export type DemoMeta = {
  path: '/fitts' | '/hick' | '/gestalt' | '/contrast'
  title: string
  law: string
  summary: string
  minutes: number
}

export const demos: readonly DemoMeta[] = [
  {
    path: '/fitts',
    title: "Fitts's law",
    law: 'Pointing',
    summary:
      'Click targets of different sizes and distances, then see your own times line up against the index of difficulty.',
    minutes: 2,
  },
  {
    path: '/hick',
    title: "Hick's law",
    law: 'Choosing',
    summary:
      'Pick the highlighted option out of 2, 4, 8 or 16 and watch your reaction time grow with every doubling.',
    minutes: 3,
  },
  {
    path: '/gestalt',
    title: 'Gestalt grouping',
    law: 'Grouping',
    summary: 'Move sliders for spacing, colour and enclosure and watch the same dots regroup in front of your eyes.',
    minutes: 1,
  },
  {
    path: '/contrast',
    title: 'Contrast',
    law: 'Lightness',
    summary:
      'Match a grey square across dark and light backgrounds, then compare what you saw with the WCAG contrast ratio.',
    minutes: 3,
  },
]
