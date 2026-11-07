/** Content for the "How it's built" page, kept apart from the markup. */

export const stack = [
  { tool: 'React', version: '19.3.1', role: 'Components, state and effects', vue: 'Vue 3' },
  { tool: 'TypeScript', version: '7.0.2', role: 'Strict types, with noUncheckedIndexedAccess', vue: 'TypeScript in <script setup lang="ts">' },
  { tool: 'Vite', version: '8.3.6', role: 'Dev server and production build', vue: 'Vite (the same tool)' },
  { tool: 'TanStack Router', version: '1.170.46', role: 'Typed, code-based routes', vue: 'Vue Router' },
  { tool: 'TanStack Table', version: '9.3.1', role: 'Headless sortable results tables', vue: '@tanstack/vue-table' },
  { tool: 'Tailwind CSS', version: '4.3.5', role: 'Utility classes and design tokens in @theme', vue: 'Tailwind (the same tool)' },
] as const

export const folders = `src/
  main.tsx              createRoot + <StrictMode> around <App />
  App.tsx               <RouterProvider router={router} />
  router.tsx            route tree + router type registration
  index.css             design tokens (@theme) and base styles
  components/           Layout, DemoPage (Section, Notes, NoteHeading,
                        NoteList), Button, ResultsTable, ScatterChart
  hooks/                useTrials, usePageTitle
  lib/stats.ts          mean, median, least-squares fit, shuffle
  lib/contrast.ts       WCAG 2.2 luminance, contrast ratio, thresholds
  demos/<name>/         pure logic (<name>.ts) + the demo component
  routes/               Home, How it's built (this page)`

export type CatalogueEntry = { name: string; file: string; does: string }

export const catalogue: readonly CatalogueEntry[] = [
  {
    name: 'Layout',
    file: 'components/Layout.tsx',
    does: 'Header, navigation, skip link and footer around an <Outlet />. Moves focus to the main region after each client-side navigation.',
  },
  {
    name: 'DemoPage, Section, Notes',
    file: 'components/DemoPage.tsx',
    does: 'The shared frame: eyebrow, title and intro; titled sections; the two closing note cards with their sources. NoteHeading and NoteList keep the notes’ h3s and guideline lists consistent.',
  },
  {
    name: 'Button',
    file: 'components/Button.tsx',
    does: 'Primary and secondary variants on a native <button>, with the ref passed through for focus management.',
  },
  {
    name: 'ResultsTable',
    file: 'components/ResultsTable.tsx',
    does: 'A generic TanStack Table v9 table: sortable headers with aria-sort, an empty state, and optional mean and median rows. The concept index on this page reuses it.',
  },
  {
    name: 'ScatterChart',
    file: 'components/ScatterChart.tsx',
    does: 'Plain-SVG scatter plot with a fitted line, an SVG title as its text alternative and a caption with r². Optional formatY and fitOf props, added for the contrast demo, format the y axis and name what the line fits.',
  },
  {
    name: 'useTrials',
    file: 'hooks/useTrials.ts',
    does: 'A generic custom hook: a growing list of trials with stable add and reset functions.',
  },
  {
    name: 'usePageTitle',
    file: 'hooks/usePageTitle.ts',
    does: 'Sets document.title for each page, so the browser tab and history say where you are.',
  },
  {
    name: 'lib/contrast.ts',
    file: 'lib/contrast.ts',
    does: 'WCAG 2.2 relative luminance and contrast ratio as pure functions, plus the AA and AAA thresholds in one typed list.',
  },
  {
    name: 'Matcher',
    file: 'demos/contrast/Matcher.tsx',
    does: 'One contrast trial: the target grey on its background, your grey on mid grey, a slider with step buttons. Reset between trials with a key.',
  },
  {
    name: 'ContrastChecker',
    file: 'demos/contrast/ContrastChecker.tsx',
    does: 'Two colour inputs, a live preview and the ratio with each AA/AAA verdict shown as an icon and a word, never colour alone.',
  },
]

export type Flow = { demo: string; title: string; text: string }

export const flows: readonly Flow[] = [
  {
    demo: 'Fitts',
    title: 'A discriminated union as a state machine',
    text: 'The phase is idle, home, target or done. Only the target phase carries startedAt and misses, so the code can’t read a start time that doesn’t exist. Each click replaces the phase with the next one.',
  },
  {
    demo: 'Hick',
    title: 'A reducer plus effects for time and keys',
    text: 'One useReducer owns the run (idle, break, wait, cue, done). Effects do what a reducer can’t: a random 0.8–1.6 s timer before each cue, cleared if the phase changes; the clock starts after the cue is on screen; a keydown listener is added and removed with each trial; focus moves between blocks.',
  },
  {
    demo: 'Gestalt',
    title: 'A controlled form and derived rendering',
    text: 'Three sliders write to one settings object in state. The dots, the caption and the text alternative are all computed from it on every render, never stored twice. “Record what I see” adds the settings and your answer as a trial.',
  },
  {
    demo: 'Contrast',
    title: 'A queue and a key reset',
    text: 'The round is a shuffled queue in state: the current trial is queue[0] and the position comes from its length. The Matcher is rendered with key={trials.length}, so each new trial mounts a fresh matcher with fresh state, and its slider takes focus.',
  },
]

export type Area = 'React' | 'TanStack Router' | 'TanStack Table' | 'TypeScript' | 'Tailwind CSS'

export type Concept = {
  area: Area
  concept: string
  where: string
  vue: string
  lesson: number
}

/** Mutable on purpose: ResultsTable takes TData[], like useTable does. */
export const concepts: Concept[] = [
  { area: 'React', concept: 'Components are functions that return JSX', where: 'Every component', vue: 'A single-file component’s template', lesson: 1 },
  { area: 'React', concept: 'useState and its setter', where: 'Gestalt settings, Contrast queue', vue: 'ref()', lesson: 1 },
  { area: 'React', concept: 'StrictMode double rendering', where: 'main.tsx', vue: 'No equivalent', lesson: 1 },
  { area: 'React', concept: 'useEffect with dependencies', where: 'Layout focus after navigation', vue: 'watch()', lesson: 3 },
  { area: 'React', concept: 'useRef for DOM nodes', where: 'Layout main region, Hick buttons', vue: 'Template ref', lesson: 3 },
  { area: 'React', concept: 'Custom hooks', where: 'useTrials, usePageTitle', vue: 'Composables', lesson: 3 },
  { area: 'React', concept: 'Typed props and children', where: 'DemoPage, Notes', vue: 'defineProps and <slot>', lesson: 4 },
  { area: 'React', concept: 'useCallback for stable functions', where: 'useTrials add and reset', vue: 'Not needed: setup() runs once', lesson: 5 },
  { area: 'React', concept: 'useMemo for derived data', where: 'Chart points and fitted lines', vue: 'computed()', lesson: 7 },
  { area: 'React', concept: 'useId for label and hint ids', where: 'Charts, Gestalt sliders', vue: 'useId() (Vue 3.5)', lesson: 7 },
  { area: 'React', concept: 'useReducer', where: 'Hick run', vue: 'reactive() plus functions, or Pinia', lesson: 8 },
  { area: 'React', concept: 'Effect cleanup', where: 'Hick timer and key listener', vue: 'onCleanup / onUnmounted', lesson: 8 },
  { area: 'React', concept: 'Controlled inputs', where: 'Gestalt sliders', vue: 'v-model', lesson: 9 },
  { area: 'React', concept: 'Derived values, not copied state', where: 'Gestalt caption, contrast verdicts', vue: 'computed()', lesson: 9 },
  { area: 'React', concept: 'Focus management after state changes', where: 'Every demo between trials', vue: 'watch + nextTick + focus()', lesson: 10 },
  { area: 'React', concept: 'Fragments for several root nodes', where: 'Demo intros with two paragraphs', vue: 'Not needed: templates allow several roots', lesson: 17 },
  { area: 'React', concept: 'Children-only presentational components', where: 'NoteHeading, NoteList', vue: 'A tiny SFC with a default <slot />', lesson: 17 },
  { area: 'React', concept: 'Constants hoisted out of the component', where: 'Layout activeProps', vue: 'Not needed: setup() runs once', lesson: 19 },
  { area: 'React', concept: 'A key to reset a component', where: 'Contrast Matcher', vue: ':key on the component', lesson: 15 },
  { area: 'React', concept: 'Lazy initial state', where: 'useState(makeRound)', vue: 'Not needed: setup() runs once', lesson: 15 },
  { area: 'TanStack Router', concept: 'Code-based route tree', where: 'router.tsx', vue: 'The routes array in createRouter', lesson: 3 },
  { area: 'TanStack Router', concept: 'Registering the router type', where: 'Every <Link to> is type-checked', vue: 'No built-in equivalent', lesson: 3 },
  { area: 'TanStack Router', concept: '<Outlet />', where: 'Layout', vue: '<router-view />', lesson: 3 },
  { area: 'TanStack Router', concept: '<Link activeProps>', where: 'Navigation', vue: '<router-link active-class>', lesson: 3 },
  { area: 'TanStack Router', concept: 'useRouterState with select', where: 'Layout reads the pathname', vue: 'useRoute()', lesson: 3 },
  { area: 'TanStack Table', concept: 'Opt-in features with tableFeatures', where: 'ResultsTable: sorting only', vue: 'Same API in @tanstack/vue-table', lesson: 6 },
  { area: 'TanStack Table', concept: 'Typed column helper', where: 'resultColumns<T>() in each demo', vue: 'Same API in @tanstack/vue-table', lesson: 6 },
  { area: 'TanStack Table', concept: 'Sortable headers with aria-sort', where: 'ResultsTable', vue: 'The same HTML', lesson: 6 },
  { area: 'TypeScript', concept: 'Strict mode and noUncheckedIndexedAccess', where: 'tsconfig', vue: 'The same in a Vue project', lesson: 1 },
  { area: 'TypeScript', concept: 'Module augmentation (declare module)', where: 'router.tsx Register', vue: 'Augmenting ComponentCustomProperties', lesson: 3 },
  { area: 'TypeScript', concept: 'Discriminated unions', where: 'Fitts phase', vue: 'The same in a Vue project', lesson: 5 },
  { area: 'TypeScript', concept: 'Generic components', where: 'ResultsTable<TData>', vue: '<script setup generic="T">', lesson: 6 },
  { area: 'TypeScript', concept: 'Labelled tuples', where: 'Rgb in lib/contrast.ts', vue: 'The same in a Vue project', lesson: 14 },
  { area: 'TypeScript', concept: 'Template literal types', where: 'Hex = `#${string}`', vue: 'The same in a Vue project', lesson: 14 },
  { area: 'TypeScript', concept: 'as const satisfies', where: 'WCAG thresholds', vue: 'The same in a Vue project', lesson: 14 },
  { area: 'TypeScript', concept: 'Deriving a union from data', where: 'Section ids on this page', vue: 'The same in a Vue project', lesson: 18 },
  { area: 'TypeScript', concept: 'Non-empty tuples', where: 'ContrastChecker presets', vue: 'The same in a Vue project', lesson: 15 },
  { area: 'Tailwind CSS', concept: 'Design tokens in @theme', where: 'index.css', vue: 'The same in a Vue project', lesson: 2 },
  { area: 'Tailwind CSS', concept: 'prefers-reduced-motion in base styles', where: 'index.css', vue: 'The same in a Vue project', lesson: 2 },
  { area: 'Tailwind CSS', concept: 'Container query units', where: 'Fitts stage', vue: 'The same in a Vue project', lesson: 5 },
]
