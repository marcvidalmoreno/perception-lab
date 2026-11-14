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
  components/           Layout, DemosMenu, DemoPage (Section, Notes,
                        NoteHeading, NoteList, neighbour links), Button,
                        Adjuster, ResultsTable, ScatterChart, DotPlot
  hooks/                useTrials, useCueClock, usePageTitle
  lib/stats.ts          mean, median, least-squares fit, shuffle
  lib/chart.ts          nice axis ticks, steady jitter for dot plots
  lib/contrast.ts       WCAG 2.2 luminance, contrast ratio, thresholds
  lib/sessionResults.ts in-memory results shared between demos
  demos/catalog.ts      the 13 demos, their groups and reading order
  demos/<name>/         pure logic (<name>.ts) + the demo component:
                        fitts, steering, reaction, hick, latency, search,
                        stroop, change, memory, gestalt, contrast,
                        weber, optical
  routes/               Home, How it's built (this page)`

export type CatalogueEntry = { name: string; file: string; does: string }

export const catalogue: readonly CatalogueEntry[] = [
  {
    name: 'Layout',
    file: 'components/Layout.tsx',
    does: 'Header, navigation, skip link and footer around an <Outlet />. Moves focus to the main region after each client-side navigation.',
  },
  {
    name: 'DemosMenu',
    file: 'components/DemosMenu.tsx',
    does: 'The “All demos” disclosure in the header: a button with aria-expanded that shows the 13 demos in their four groups as plain links. Escape, a click outside or tabbing away closes it.',
  },
  {
    name: 'DemoPage, Section, Notes',
    file: 'components/DemoPage.tsx',
    does: 'The shared frame: eyebrow (from the catalogue), title and intro; titled sections; the two closing note cards with their sources; previous and next demo links. NoteHeading and NoteList keep the notes’ h3s and guideline lists consistent.',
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
    does: 'Plain-SVG scatter plot with a fitted line, an SVG title as its text alternative and a caption with r². Several series get their own colour, marker shape, dash and legend (visual search); fixed y ticks keep a percentage axis at 0–100% (latency).',
  },
  {
    name: 'DotPlot',
    file: 'components/DotPlot.tsx',
    does: 'One column of dots per category, each dot a trial, the median as a labelled bar, optional reference lines. Shows spread as well as the centre. Used by reaction time, Stroop, change blindness, memory span and optical alignment.',
  },
  {
    name: 'Adjuster',
    file: 'components/Adjuster.tsx',
    does: 'A controlled slider with fine-step buttons and a submit, for “adjust until it looks the same” tasks. Shared by the contrast matcher and the optical alignment demo.',
  },
  {
    name: 'useCueClock',
    file: 'hooks/useCueClock.ts',
    does: 'The timed trial loop: a random wait, then the cue, with the clock started on the frame that paints it (ignoring frames that arrive late in a throttled tab). Used by visual search and Stroop.',
  },
  {
    name: 'sessionResults',
    file: 'lib/sessionResults.ts',
    does: 'An in-memory store read with useSyncExternalStore, so the reaction-time and Hick demos can show each other’s results from the same visit. Nothing is saved; a reload clears it.',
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
    demo: 'Steering',
    title: 'Pointer events and a ref for fast state',
    text: 'Pointer down in the start area begins an attempt; every pointer move checks the walls; crossing the finish records the time. Moves can outrun renders, so the live attempt sits in a ref and is finished exactly once.',
  },
  {
    demo: 'Reaction time',
    title: 'Keydown, event timestamps and useEffectEvent',
    text: 'A union of phases (wait, go, early, done). The pad answers on keydown and pointerdown, timed from event.timeStamp to the frame that painted the circle. Escape stops a run through a listener built with useEffectEvent. The median is published to the session store for Hick.',
  },
  {
    demo: 'Hick',
    title: 'A reducer plus effects for time and keys',
    text: 'One useReducer owns the run (idle, break, wait, cue, done). Effects do what a reducer can’t: a random 0.8–1.6 s timer before each cue, cleared if the phase changes; the clock starts after the cue is on screen; a keydown listener is added and removed with each trial; focus moves between blocks. The last choice publishes the per-round means.',
  },
  {
    demo: 'Latency',
    title: 'A delayed switch and a measured delay',
    text: 'The switch (a button with role="switch") flips after a programmed delay set by an effect; another effect measures the real delay from the input event to the painted frame. Each rating adds a trial; a summary function turns trials into shares of “instant”.',
  },
  {
    demo: 'Visual search',
    title: 'A reducer driven by a custom hook',
    text: 'The same reducer shape as Hick, but the timing lives in useCueClock: the hook fires onCue after the random wait and returns a ref with the cue time. All displays are planned up front, so the reducer stays pure.',
  },
  {
    demo: 'Stroop',
    title: 'A union and data-driven colour',
    text: 'A list of 36 planned words and a union of phases; useCueClock times each word. The ink comes from data, so it goes through the style prop; everything static stays in Tailwind classes.',
  },
  {
    demo: 'Change blindness',
    title: 'A ticking clock and derived drawing',
    text: 'Phases before, after, pick and reveal. During “after” a 10-per-second interval updates now; the fade progress, the mudsplash and the time-out are all computed from it during render. The SVG scene only receives the active change and its progress.',
  },
  {
    demo: 'Memory span',
    title: 'A form as the keyboard path',
    text: 'Ready, show, recall, feedback: effects time the first two, then focus moves to the input and, after Enter, to Next. Two staircases live in one state object keyed by layout.',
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
  {
    demo: 'Weber',
    title: 'Pure staircases in state',
    text: 'Three staircases, one per base length, are plain objects updated by a pure step() function; the component replaces the one that moved and picks the next base at random. Thresholds and the chart are derived with useMemo.',
  },
  {
    demo: 'Optical alignment',
    title: 'A shared controlled component',
    text: 'Each adjustment is a small component rendered with a new key, holding only its slider value; the shared Adjuster draws the controls. The number of trials recorded is the only progress state.',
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
  { area: 'React', concept: 'A disclosure widget with aria-expanded', where: 'DemosMenu', vue: 'v-show plus a click-outside directive', lesson: 21 },
  { area: 'TanStack Router', concept: 'Code splitting with lazyRouteComponent', where: 'router.tsx, one chunk per demo', vue: 'component: () => import()', lesson: 21 },
  { area: 'TanStack Router', concept: 'Preloading on intent', where: 'router.tsx, defaultPreload', vue: 'No built-in equivalent', lesson: 21 },
  { area: 'TypeScript', concept: 'Mutually exclusive props with never', where: 'DemoPage demo or eyebrow', vue: 'The same in a Vue project', lesson: 21 },
  { area: 'React', concept: 'useSyncExternalStore', where: 'lib/sessionResults.ts', vue: 'A module-level reactive() object', lesson: 22 },
  { area: 'TypeScript', concept: 'Key-indexed types (SessionResults[K])', where: 'publishResult', vue: 'The same in a Vue project', lesson: 22 },
  { area: 'React', concept: 'useEffectEvent', where: 'Global key listeners, useCueClock', vue: 'Not needed: listeners read reactive refs', lesson: 23 },
  { area: 'React', concept: 'Keydown and pointerdown instead of click', where: 'Reaction pad, Stroop, latency switch', vue: '@keydown, @pointerdown', lesson: 23 },
  { area: 'React', concept: 'event.timeStamp and requestAnimationFrame timing', where: 'Reaction time, useCueClock, latency', vue: 'The same DOM APIs', lesson: 23 },
  { area: 'React', concept: 'Extracting effects into a custom hook', where: 'useCueClock', vue: 'A composable with watch and onCleanup', lesson: 24 },
  { area: 'React', concept: 'aria-disabled to keep focus', where: 'Answer buttons in the timed demos', vue: 'The same attribute', lesson: 24 },
  { area: 'React', concept: 'The style prop for data-driven values', where: 'Stroop inks', vue: ':style', lesson: 25 },
  { area: 'React', concept: 'Replacing one item in an array in state', where: 'Weber staircases', vue: 'Mutating the item in a reactive array', lesson: 26 },
  { area: 'React', concept: 'Timer-driven animation instead of CSS transitions', where: 'Change blindness fade', vue: 'setInterval in a watcher', lesson: 27 },
  { area: 'TypeScript', concept: 'Narrowing with the in operator', where: 'Change blindness phases', vue: 'The same in a Vue project', lesson: 27 },
  { area: 'React', concept: 'Computed keys in a state update', where: 'Memory span staircases', vue: 'lengths[layout]++', lesson: 28 },
  { area: 'TanStack Table', concept: 'JSX and other columns in a cell', where: 'Memory span, optical alignment tables', vue: 'Same API in @tanstack/vue-table', lesson: 28 },
  { area: 'React', concept: 'Extracting a controlled component', where: 'Adjuster', vue: 'defineModel() and scoped slots', lesson: 29 },
  { area: 'React', concept: 'Pointer events and pointer capture', where: 'Steering tunnel', vue: '@pointerdown and the same DOM APIs', lesson: 30 },
  { area: 'React', concept: 'A ref for state that changes faster than renders', where: 'Steering attempt', vue: 'Not needed: reactive updates are synchronous', lesson: 30 },
  { area: 'React', concept: 'Async event handlers', where: 'Latency start() awaits the frame measurement', vue: 'The same', lesson: 31 },
]
