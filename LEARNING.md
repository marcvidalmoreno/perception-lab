# Learning React and TanStack, coming from Vue

These are the lessons from this repo's commit history, in reading order. Each one introduces a concept, says why it's done
this way, and gives the Vue equivalent. To see the code for a lesson, run `git show <hash>` with the hash in its heading.

## Cheat sheet: Vue 3 → React 19

| Vue 3 | React 19 | First seen in lesson |
| --- | --- | --- |
| `ref(0)`, `count.value++` | `const [count, setCount] = useState(0)`, `setCount(n => n + 1)` | 1 |
| `class="..."`, `:class` | `className="..."`, a template string or ternary | 2 |
| `<router-view />` | `<Outlet />` | 3 |
| `<router-link active-class>` | `<Link activeProps>` (sets `aria-current="page"` too) | 3 |
| `watch(source, fn)` | `useEffect(fn, [source])` | 3 |
| template ref | `useRef()` + `ref={...}` | 3 |
| composable `useX()` | custom hook `useX()` | 3 |
| `defineProps`, `<slot>` | typed `props` parameter, `children` / `ReactNode` props | 4 |
| `$attrs` fallthrough | explicit `{...rest}` spread | 4 |
| `v-if` / `v-for` + `:key` | `cond && <X />` / `.map()` + `key` | 5 |
| `@click.self` | `event.target === event.currentTarget` | 5 |
| `<script setup generic="T">` | `function Table<T>(props: Props<T>)` | 6 |
| `computed()` (automatic dependencies) | `useMemo(fn, [deps])` (dependencies listed by hand) | 7 |
| `useId()` (Vue 3.5) | `useId()` | 7 |
| `reactive()` + functions, or Pinia | `useReducer(reducer, initialState)` | 8 |
| `watch` + `onCleanup` / `onUnmounted` | `useEffect` returning a cleanup function | 8 |
| `v-model.number` | `value` + `onChange` (controlled input) | 9 |
| `defineModel()` | `value` + `onChange` props | 9 |
| `watch` + `nextTick` for focus | `useEffect` keyed on state + ref `.focus()` | 10 |
| several root nodes in a template | a fragment `<>…</>` | 17 |
| tiny SFC with a default `<slot />` | component taking only `children: ReactNode` | 17 |
| `hidden` / `v-show` on a disclosure panel | `hidden={!open}` with `aria-expanded` on the button | 21 |
| `component: () => import('./X.vue')` | `lazyRouteComponent(() => import('./X'), 'X')` | 21 |
| module-level `reactive()` shared by components | `useSyncExternalStore(subscribe, getSnapshot)` | 22 |
| not needed: listeners read reactive refs | `useEffectEvent(fn)`: latest values inside an effect, without re-subscribing | 23 |
| `@keydown` / `@pointerdown` | `onKeyDown` / `onPointerDown` (respond before click fires) | 23 |
| composable with `watch` + `onCleanup` | custom hook with `useEffect` + cleanup (`useCueClock`) | 24 |
| `:style="{ color: ink }"` | `style={{ color: ink }}` | 25 |
| `lengths[layout]++` on a `reactive()` | `setLengths(l => ({ ...l, [layout]: l[layout] + 1 }))` | 28 |
| `defineModel()` + scoped slots | controlled `value` / `onChange` + function props | 29 |

## Rules React has and Vue doesn't

- **The component function runs on every render.** Vue's `setup()` runs once. That's why React needs `useCallback`,
  `useMemo` and dependency arrays, and why closures can go stale.
- **Rules of hooks.** Call hooks at the top level of a component or custom hook, never after an early `return` or inside a
  condition, so they run in the same order every render.
- **Never mutate state.** Replace it (`{ ...old, key: value }`). React notices change by comparing references.
- **Render and reducers must be pure.** StrictMode runs them twice in development to catch side effects.

## 1. Scaffold Vite + React 19 + strict TypeScript (`194186e`)

```text
Concept: a React component is a plain function that returns JSX.
There is no <template>/<script>/<style> split as in a Vue SFC; markup
lives inside the function body, and JavaScript expressions go in {braces}
instead of {{ mustaches }} or v-bind.

useState is React's ref(): `const [clicks, setClicks] = useState(0)`
gives the current value and a setter. Unlike a Vue ref, you never mutate
the value; you call the setter, React re-runs the whole function, and
the new JSX is diffed against the old. The functional form
`setClicks(n => n + 1)` reads the latest value, which matters when
several updates are queued in one event.

Vue equivalent:
  const clicks = ref(0)        ->  const [clicks, setClicks] = useState(0)
  clicks.value++               ->  setClicks(n => n + 1)
  createApp(App).mount('#root') -> createRoot(el).render(<App />)

StrictMode renders components twice in development to surface impure
render code (side effects that should live in effects). Vue has no
equivalent; it is a dev-only safety net.

tsconfig is strict with noUncheckedIndexedAccess, so `array[i]` is typed
`T | undefined` and must be checked. `verbatimModuleSyntax` forces
`import type` for type-only imports, like `<script setup lang="ts">`
in recent Vue tooling.
```

## 2. Add Tailwind v4 with design tokens in @theme (`70000b1`)

```text
Concept: Tailwind v4 is configured in CSS, not in tailwind.config.js.
Every custom property declared inside `@theme { }` does two things:
it becomes a real CSS variable (var(--color-accent)) and it generates
the matching utilities (bg-accent, text-accent, border-accent...).
So the token file *is* the design system: one source of truth for
colour, type scale, spacing step, radius and shadow.

`--color-*: initial` wipes Tailwind's default palette, so only tokens we
chose (and checked for WCAG AA contrast against the paper background)
can be used. A stray `text-gray-400` simply won't exist.

`--spacing: 0.25rem` is the single spacing step: p-4 = 4 x 0.25rem.

In React, styling is just the `className` prop (the DOM's `class`,
renamed because `class` is a reserved word in JavaScript). There is no
scoped <style> block like in a Vue SFC; utilities make scoping
unnecessary.

Vue equivalent: identical Tailwind setup works in a Vue + Vite app.
The only difference is `class="..."` (Vue) vs `className="..."` (JSX),
and `:class="{ active: isOn }"` becomes a template string or a small
helper in JSX: className={isOn ? 'bg-accent' : 'bg-surface'}.

Base layer adds one global :focus-visible ring and a
prefers-reduced-motion override, so every page gets them for free.
```

## 3. Add TanStack Router with one typed route per demo (`9982044`)

```text
Concept: code-based routes. Each page is a route object created with
createRoute({ getParentRoute, path, component }); the tree is assembled
with rootRoute.addChildren([...]) and handed to createRouter.

The key idea is type registration:

  declare module '@tanstack/react-router' {
    interface Register { router: typeof router }
  }

After this, TypeScript knows every path in the app. <Link to="/fits">
(typo) is a compile error, and later search params and path params are
typed end to end. vue-router has no equivalent out of the box: its
`to` is a plain string (unplugin-vue-router adds typed routes).

Why code-based and not file-based routing: TanStack also offers
file-based routes with a Vite plugin that generates routeTree.gen.ts.
With three demos, the explicit tree is easier to read and learn from,
and nothing is generated behind your back. Switching later is
mechanical.

Other concepts in this commit:
- The root route's component (Layout) renders <Outlet />, the slot
  where the matched child renders. Vue: <router-view />.
- <Link activeProps={...}> styles the current page link.
  Vue: <router-link active-class="...">.
- useRouterState({ select }) subscribes to one slice of router state,
  so Layout re-renders only when the pathname changes.
  Vue: useRoute() and watching route.path.
- useEffect(fn, [pathname]) runs after render whenever pathname
  changes. Here it moves focus to <main> after a navigation, so keyboard
  and screen-reader users land on the new page. Vue equivalent:
  watch(() => route.path, () => mainEl.value?.focus()).
- useRef holds a DOM element (ref={mainRef}) or any value that should
  survive re-renders without triggering one (isFirstRender).
  Vue: a template ref, or a plain `let` in setup().
- usePageTitle is the first custom hook: a function whose name starts
  with `use` and that calls other hooks. Vue: a composable.

basepath uses import.meta.env.BASE_URL so the same build can later be
served from a GitHub Pages sub-path.
```

## 4. Add demo page shell, note cards, button and stats helpers (`c5c0d86`)

```text
Concept: props and children (composition).
A React component receives one argument, `props`, an object. Destructure
it and type it with a TypeScript type:

  function DemoPage({ title, intro, children }: DemoPageProps)

`children` is whatever you put between the opening and closing tags.
Any prop typed `ReactNode` can hold JSX, so a component can take
several "slots" just as plain props (`intro`, `science`, `ui`,
`example` in Notes).

Vue equivalent:
  defineProps<{ title: string }>()      -> typed props parameter
  <slot />                              -> {children}
  <slot name="intro" /> + <template #intro> -> intro: ReactNode prop

Button wraps a native <button> and spreads the rest of the props
(`...rest`) onto it. `ComponentPropsWithoutRef<'button'>` gives every
attribute a real <button> accepts (onClick, disabled, aria-*), so the
wrapper never hides native behaviour. Vue does this automatically with
attribute fallthrough ($attrs); React needs the explicit spread.
`type="button"` is the default to avoid accidental form submits.

lib/stats.ts holds mean, median, least-squares line and shuffle. They
are plain functions, not hooks: no React import, easy to unit test.
Keeping logic outside components is the same advice as in Vue (put
pure logic in utils, reactive logic in composables).

noUncheckedIndexedAccess shows up here: `sorted[mid]` is
`number | undefined`, so the code states with `!` that the index is
valid after the length check.
```

## 5. Fitts's law demo: trial loop as a typed state machine (`2aa8782`)

```text
Concept: state as a discriminated union, and event handlers.

  type Phase =
    | { kind: 'idle' }
    | { kind: 'home'; index: number }
    | { kind: 'target'; index: number; startedAt: number; misses: number }
    | { kind: 'done' }

One useState holds the whole phase. TypeScript narrows on `kind`, so
`phase.startedAt` only type-checks inside `if (phase.kind === 'target')`.
This replaces a handful of booleans (isRunning, isDone, showTarget...)
that could contradict each other. The same pattern works in Vue with a
ref<Phase>(); React just makes it more natural because you always
replace state instead of mutating fields.

Rendering by state: `{phase.kind === 'home' && <button ... />}` is
React's v-if. There is no v-else; use a ternary or several && blocks.
Lists use .map() (v-for) with a `key` prop (Vue's :key).

Event handlers are plain functions passed as props: onClick={handleHome}
(Vue: @click="handleHome"). Each handler reads the current `phase` from
the render it was created in, then calls setPhase with a new object.
Vue's .self modifier (@click.self) becomes the explicit check
`event.target === event.currentTarget` in handleStageClick.

useTrials<T>() is a generic custom hook: useState plus two functions
wrapped in useCallback so their identity is stable across renders.
Vue equivalent: a composable returning a ref and two functions; Vue
never needs useCallback because setup() runs once, while a React
component function runs on every render.

Accessibility details:
- Targets are real <button>s, so Tab/Enter/Space work for free.
- event.detail === 0 means the click came from the keyboard; then a
  useEffect moves focus to the next circle, because the pressed button
  unmounts and focus would otherwise fall back to <body>.
- The status line is role="status", announced politely by screen readers.

Layout detail: the stage keeps a 1000:420 aspect ratio and sizes circles
in container query units (cqw, Tailwind's @container), so distance/width,
and therefore the index of difficulty, is identical from 768 to 1920 px.
```

## 6. Add sortable results table with TanStack Table v9 (`bfa7c44`)

```text
Concept: a headless table. TanStack Table computes rows, sorting and
headers; it renders nothing. We write the <table> markup, so semantics
and accessibility stay ours (caption, scope, aria-sort, real buttons).

Three pieces:

1. Features (new in v9). Each capability is opt-in:
     tableFeatures({ rowSortingFeature, sortedRowModel: createSortedRowModel(), sortFns })
   Only registered features exist on the table type and in the bundle.
   Declared once at module scope so it never changes identity.

2. Column definitions, built with a typed helper:
     const col = resultColumns<FittsTrial>()
     col.accessor('timeMs', { header: 'Time', cell: info => formatMs(info.getValue()) })
   'timeMs' must be a key of FittsTrial, and info.getValue() is typed
   number. Columns also live at module scope: a new array on every
   render would make the table recompute its row models each time.

3. useTable({ features, columns, data }) returns the table instance;
   table.getHeaderGroups() and table.getRowModel().rows drive the JSX,
   and <table.FlexRender header|cell /> renders whatever the column's
   `header` / `cell` returns (a string or JSX).

Vue equivalent: the same library exists as @tanstack/vue-table with
useVueTable and <FlexRender>; column definitions are identical. In
Vue you would typically reach for a component library's <DataTable>;
headless means we keep full control of markup and styling.

React concepts:
- Generic components: ResultsTable<TData> infers TData from the `data`
  prop, so `columns` and `summaries` are checked against the same row
  type. Vue 3.3+: <script setup generic="TData">.
- Rules of hooks: useTable is called before the early `return` for the
  empty state. Hooks must run in the same order on every render, so
  they can never sit after a conditional return. Vue's setup() has no
  such rule because it runs once.
- `ref` on a function component's element: Section takes a headingRef
  prop and the Fitts demo focuses "Your results" when a keyboard user
  finishes, so focus never drops to <body>.

Accessibility: <caption> explains the table, headers use scope="col",
sortable headers are <button>s inside <th aria-sort>, the footer's
Mean/Median cells are row headers. sortDescFirst: false makes every
first click sort ascending, which is easier to predict.
```

## 7. Plot Fitts results in plain SVG and add the science and UI notes (`df6d07c`)

```text
Concept: derived state with useMemo, and SVG as plain JSX.

  const chart = useMemo(() => ({ points, fit: linearFit(points) }), [trials])

useMemo caches a computed value and recomputes it only when a
dependency in the array changes. It is React's computed(), with one
big difference: Vue tracks dependencies automatically, React makes you
list them. Forget one and the value goes stale; list too many and it
recomputes needlessly. (The React Compiler can add these for you; it is
not enabled here so the mechanics stay visible.)

You do NOT need useMemo for every derived value: `const current =
plan[phase.index]` is cheap and simply recomputed each render. Reach
for it when the work is real (a regression, scales) or when a stable
object identity matters to a child.

SVG in JSX is just markup: <circle cx={...} />, attributes in
camelCase (strokeWidth, clipPath, textAnchor). Tailwind utilities
work on SVG too (fill-data-1, stroke-line), so the chart uses the same
tokens as the rest of the UI. Vue templates take SVG the same way.

Other hooks here:
- useId() makes a unique id per component instance, for
  aria-labelledby and clipPath ids that must not collide when two charts
  are on a page. Vue 3.5 added the same: useId().
- useState for the hovered point drives the tooltip.

Chart decisions (checked against a data-viz checklist):
- Two new tokens, --color-data-1/2, because the accent colours read
  too grey for marks (OKLCH chroma < 0.10). The pair passes colour-blind
  separation (protan dE 16) and 3:1 contrast against the surface.
- One series, so no legend; the fit line is labelled directly.
- 2px line, 2px surface ring on dots so overlaps stay visible, larger
  invisible hover targets, recessive grid, clipped fit line.
- role="img" with a <title>; the results table is the full text
  alternative, so hover is a bonus, not the only way to read values.
- Keyboard trials are left out of the fit when pointer trials exist,
  because they measure reaction, not pointing.

Notes: the science note cites Fitts (1954) and MacKenzie (1992), both
checked on Crossref (doi.org links). The UI note uses the macOS menu
bar on the screen edge as the real-world example.
```

## 8. Hick's law demo: useReducer, timers and key listeners in effects (`1bd78ab`)

```text
Concept 1: useReducer for a state machine with several fields.

  const [state, dispatch] = useReducer(reducer, initialState)
  dispatch({ type: 'respond' })

All transitions live in one pure function, reducer(state, action),
instead of setters scattered across handlers. "Pure" is enforced in
practice: StrictMode calls reducers twice in development, so a
Math.random() inside would roll different dice each time. That's why
the whole run (blocks, options, targets) is planned in the click
handler and passed in the 'start' action.

Vue equivalent: a reactive() object mutated by a few functions, or a
Pinia store with actions. Vue has no built-in reducer; it doesn't need
one because mutation is tracked. In React the reducer is the idiomatic
way to keep many related fields consistent.

Concept 2: useEffect with cleanup for timers.

  useEffect(() => {
    if (state.phase !== 'wait') return
    const timer = setTimeout(() => dispatch({ type: 'showCue' }), delay)
    return () => clearTimeout(timer)
  }, [state.phase, state.trialInBlock])

The returned function runs before the effect re-runs and when the
component unmounts, so pressing Stop or leaving the page mid-trial
cancels the pending cue. Vue equivalent: watch(..., (v, old, onCleanup)
=> { onCleanup(() => clearTimeout(t)) }) or onUnmounted.

Concept 3: a global keydown listener, subscribed in an effect with no
dependency array. It re-subscribes after every render so it always
calls the latest `respond` (which closes over the current state).
Forgetting this gives a "stale closure": the listener would keep seeing
the state from the render that created it. Vue's closures never go
stale because they read reactive refs, not snapshots.

Concept 4: refs for values that must not trigger renders.
cueShownAt is set in an effect after the cue is committed to the DOM,
which is closer to when you actually saw it than reading the clock in
the timer callback. Vue: a plain variable in setup().

Also:
- Button now takes ComponentPropsWithRef: React 19 passes `ref` as a
  normal prop to function components (no forwardRef needed), so
  <Button ref={continueRef}> works and focus moves to Continue between
  rounds.
- ResultsTable summaries can be meanOnly (a median of 0/1 values
  says nothing useful).
- Science note cites Hick (1952) and Hyman (1953), checked on Crossref,
  and is honest that the browser version adds visual search.
```

## 9. Gestalt grouping demo: controlled inputs and derived rendering (`77a8c60`)

```text
Concept 1: controlled inputs, React's v-model.

  <input type="range" value={value}
         onChange={e => onChange(Number(e.target.value))} />

React has no two-way binding. The input shows exactly what state says
(`value`) and reports changes (`onChange`); you write the state back.
In React, onChange fires on every keystroke or slider step (like the
DOM `input` event), not only on commit. Vue equivalent: v-model.number
on the input, or :value + @input.

Slider is a controlled component too: the parent owns the number and
passes value + onChange down, just like a Vue component that supports
v-model via modelValue + update:modelValue (or defineModel()).

Concept 2: updating one field of an object in state.

  const set = (key: keyof Settings) => (value: number) =>
    setSettings(s => ({ ...s, [key]: value }))

State objects are replaced, never mutated: spread the old one and
override one key. In Vue you'd write settings.proximity = 40 on a
reactive(); React needs a new object so it can tell that something
changed (it compares by reference).

Concept 3: derived values without useMemo. Column positions and the
"likely reading" are recomputed on every render because they are cheap.
Don't memoise by reflex; measure first.

Concept 4: forms. <form onSubmit> with event.preventDefault() keeps
Enter-to-submit and native radio-group keyboard behaviour (arrow keys)
for free. Radios are controlled with checked + onChange. Vue: @submit.prevent
and v-model on radios.

Accessibility: each slider has a <label htmlFor> (Vue: for), an
<output> with its value and a hint linked by aria-describedby; radios
are in a <fieldset> with a <legend>; the SVG's aria-label is the same
live description shown in the caption. Movement and colour changes use
150 ms transitions that the reduced-motion rule turns off.

States: empty (no observations), in progress (n of 4), finished (match
summary), shown in the role="status" line.

Science note: Palmer (1992) on common region and the Wagemans et al.
(2012) review, both checked on Crossref. The likely reading is labelled
as a teaching heuristic, not a measurement.
```

## 10. Accessibility and layout pass from browser testing (`df2e02a`)

```text
Found by driving the demos with real key presses and at 768 and
1920 px wide in the browser pane:

- Fitts: pressing Start with the keyboard unmounted the button, focus
  fell to <body>, and the next Tab landed on Stop. start() now records
  the input type, so the existing focus effect moves keyboard users to
  the first circle.
- Hick: after Begin/Continue, focus is parked on the cue box (tabIndex
  -1): Enter does nothing there and Tab leads straight to the options.
- Gestalt: at 768 px the sliders stacked under the dots, so you could
  not watch the groups while dragging. Controls now sit beside the
  drawing from the md breakpoint up, and the drawing no longer stretches
  to the controls' height.
- Vite: dependencies are pre-bundled (optimizeDeps.include) so the dev
  server never re-optimises them mid-session, which had briefly loaded
  two copies of React ("Invalid hook call").

Concept: focus management is the React developer's job whenever an
element that has focus is removed from the DOM. Native pages rarely
remove the focused element; single-page apps do it constantly. The
pattern used across the app: a ref on the next sensible target and a
useEffect keyed on the phase. Vue: the same with a template ref and
watch() + nextTick().
```

## 11. Add README and LEARNING.md (`d9eb49e`)

```text
README: what the lab is, how to run it, the stack, the quality bar, decisions made while building v1, roadmap and checked sources. LEARNING.md: the lessons from every commit body in reading order, with a Vue 3 to React 19 cheat sheet and the four rules React has that Vue doesn't.
```

## 12. Remove invented claims: Gestalt records answers instead of predicting (`b9d92b5`)

```text
Rule for this repo: nothing invented. Every science claim must come from
a source checked on a real page.

Removed:
- Gestalt "likely reading": made-up weights that predicted what most
  people see, the "Likely reading" column and the match score.
- The claim that common region "often overrides proximity and colour":
  I could not confirm it from a readable source.
- "Colour groups weakly" (unsourced) and, in Hick, "a list of 16 often
  beats four nested menus of 4" (breadth-vs-depth research I had not
  checked).

Now:
- The caption and the SVG's text alternative describe what is drawn
  ("columns pulled into pairs (70 of 100)..."), never what you should see.
- The science note keeps only checked statements: the definitions of
  proximity, similarity and common region, and that proximity and
  similarity add up when they agree (Wagemans et al. 2012, checked in
  the open manuscript, PMC3482144).
- The colour advice cites WCAG 1.4.1 Use of Color, checked on w3.org.

Concept: derived text instead of derived judgement. describeSettings()
is a pure function of state, recomputed each render like any cheap
derived value (a Vue computed would do the same). Removing a field from
the GestaltTrial type made TypeScript point at every place that still
used it: the column definition, the add() call and the summary. That's
strict typing paying off during a refactor, in React or in Vue.
```

## 13. Let the scatter chart plot negative values (`7d7d8b9`)

```text
The contrast demo plots a signed error (lighter or darker than the
truth), so the y axis can now go below zero. Fitts and Hick render
exactly as before.

- The y scale maps [yMin, yMax] instead of [0, yMax]; yMin is 0 unless
  some value is negative. niceTicks() now starts at or below the minimum
  (floor instead of ceil), so negative data is always covered.
- A stronger line marks zero when the axis crosses it.
- Two optional props: formatY (tick labels, e.g. "+10") and fitOf (what
  the fit "explains" in the caption; was hard-coded to "your times").

Concept: growing a shared component without breaking its callers.
New props are optional and get defaults in the destructuring
(`fitOf = 'your times'`, `formatY = String`), so existing call sites
compile and behave the same. TypeScript checks every caller for free.
Vue equivalent: withDefaults(defineProps<Props>(), { fitOf: 'your times' }),
or default values in props destructure in Vue 3.5.
```

## 14. Add WCAG 2.2 contrast maths as pure functions (`4775bb6`)

```text
src/lib/contrast.ts implements relative luminance and contrast ratio
exactly as WCAG 2.2 defines them (checked on w3.org): linearise each
sRGB channel with the 0.04045 threshold, weight 0.2126 / 0.7152 /
0.0722, then (L1 + 0.05) / (L2 + 0.05). Checked against known values:
black on white 21:1, #777777 on white 4.48:1, and the ratios noted in
src/index.css.

Thresholds (SC 1.4.3, 1.4.6, 1.4.11) live in one typed list. Ratios
are compared unrounded (the Understanding docs: 4.499:1 does not meet
4.5:1) and truncated for display, so a fail never shows as a pass.

TypeScript concepts:
- Labelled tuple: `type Rgb = readonly [r: number, g: number, b: number]`.
  A fixed-length array whose positions have names; destructuring
  `([r, g, b]: Rgb)` reads like an object, but values stay compact.
- Template literal type: type Hex = `#${string}` accepts "#1c2427"
  and rejects "1c2427" at compile time.
- `as const satisfies readonly Threshold[]`: `satisfies` checks each
  entry against the type, `as const` keeps the literal values, so `id`
  becomes the union 'aa-text' | 'aa-large' | ... instead of string.

None of this is React-specific: it's plain TypeScript, framework-free,
and would sit in a Vue project's src/lib/ unchanged. Keeping maths out
of components is the same advice in both worlds.
```

## 15. Contrast demo building blocks: the matcher and the contrast checker (`8793041`)

```text
contrast.ts: seven target backgrounds (black to white, plus deep blue
and yellow), a neutral mid-grey surround for the comparison, three true
greys, a shuffled round, and toTrial() which records background,
luminance, true grey, chosen grey, signed and absolute error, and the
WCAG ratio of target vs background.

Matcher: two panels (target on its background, your square on mid
grey), a 0–255 slider with aria-valuetext, −8/−1/+1/+8 buttons and a
"They look the same" submit. No transitions, nothing moves by itself.

ContrastChecker: two native colour inputs, swap and preset buttons, a
live preview (16 px text, 24 px = 18 pt text, a button outline), the
ratio with its formula, and each threshold as a tick or cross icon plus
the word Passes/Fails, never colour alone.

React concepts:
- `key` to reset a component. The parent renders
  <Matcher key={trials.length} />: a new key makes React unmount the
  old instance and mount a fresh one, so its state starts over. No
  "reset" effect. Vue has the same trick (:key on a component).
- Lazy initial state: useState(() => startLevel(target)) runs the
  function once, on mount. useState(startLevel(target)) would compute a
  new random number on every render and discard it. Vue's setup() runs
  once anyway, so there's no equivalent problem there.
- autoFocus for focus management after an action: when the matcher
  remounts for the next trial, the slider takes focus, so keyboard users
  don't fall back to <body>. Only after the visitor has acted, never on
  page load.
- Derived values in the checker: luminance, ratio and verdicts are
  computed from the one piece of state (the colour pair) on every
  render, never copied into state. Vue: computed().

TypeScript: the presets prop is `readonly [Preset, ...Preset[]]`, a
non-empty tuple, so presets[0] is known to exist without a `!`.
```

## 16. Contrast demo: simultaneous contrast meets the WCAG ratio (/contrast) (`5b927da`)

```text
Demo 4. The visitor matches a grey square on seven backgrounds with a
square on a neutral mid grey; each match is a trial. Then the same
colours go through the WCAG 2.2 formula: a samples table (luminance of
every background, ratio with each target grey) and a live checker for
any pair. Results: a sortable TanStack table (mean and median of the
signed and absolute error) and the error plotted against background
luminance, with a fitted line.

States: empty (instructions), in progress ("Round 1: background 3 of
7", in a role="status" line), finished (what you did on black and on
white, from your own data, plus "Do another round", which takes focus).

Science note, every claim checked on a real page: Economou, Zdravković
& Gilchrist 2007 (the effect; lateral inhibition vs anchoring; six
experiments favouring anchoring) and Kingdom 2011 (lightness vs
brightness; filtering models still promising; anchoring unresolved),
abstracts read on Europe PMC; Gilchrist et al. 1999 (anchoring
theory); WCAG 2.2 definitions and the 4.5:1 rationale in Understanding
1.4.3; WCAG 3 status from the 10 September 2026 Working Draft (contrast
algorithm "yet to be determined", APCA not named) and the WCAG 3
Introduction on w3.org.

React concepts:
- One source of truth for progress: a queue of remaining conditions in
  state. The current trial is queue[0], the position is derived from
  its length; nothing is stored twice. Vue: a ref([]) plus computed().
- useMemo for the chart points and fit, recomputed only when `trials`
  changes (a new array from useTrials), not on every slider move.
- Passing a function to useState (`useState(makeRound)`) is the lazy
  form: React calls it once. Writing useState(makeRound()) would
  reshuffle on every render.

TanStack Router: adding '/contrast' to the DemoMeta path union and the
route to the tree. The registered router type means a typo in either
place, or a <Link to="/contarst">, is a compile error. Vue Router has no
type-level check of route paths without extra tooling.

Home grid: 2 columns from 768 px, 4 from 1280 px, so four cards don't
leave one orphan.
```

## 17. Deeper science and UI notes for Fitts, Hick and Gestalt (`8ef54ae`)

```text
Each demo now has a 2–3 sentence intro and a science note in four h3
subsections: the rule, how it was measured, where it holds and where
it's less clear, and what this demo simplifies. The UI notes are lists
of concrete guidelines (Fitts adds WCAG 2.5.8 AA 24 × 24 and 2.5.5 AAA
44 × 44). The contrast note's bold lead-ins became the same h3s.

Every new claim was read on a real page: MacKenzie's full text on
yorku.ca (Fitts vs Shannon ID, the tapping task, index of performance,
effective width, the untested 2D width), WCAG Understanding 2.5.8 and
2.5.5 on w3.org, Proctor & Schneider 2018 (abstract on Europe PMC)
and the Wagemans et al. 2012 manuscript on PMC (Wertheimer's list,
element connectedness, the pure distance law, additivity).

Notes grid: md:grid-cols-2 -> lg:grid-cols-2, so from 768 to 1023 px
the two long notes stack instead of squeezing into narrow columns.

React concepts:
- Small presentational components (NoteHeading, NoteList) that only
  take `children: ReactNode`. They fix the heading level (h3 under the
  card's h2) and the styling in one place. Vue equivalent: a tiny SFC
  with a default <slot />.
- A fragment (<>…</>) lets the `intro` prop hold two paragraphs
  without a wrapper div. Vue templates allow several root nodes, so
  the problem doesn't come up there.
```

## 18. Add the "How it's built" page (/how-its-built) (`3f05e75`)

```text
A page for the record and as a study guide: why the project exists,
the stack with installed versions and Vue-world equivalents, the folder
map and the data flow every demo follows (route -> DemoPage -> state
machine -> useTrials -> ResultsTable + ScatterChart -> Notes), a
component catalogue including the contrast pieces, how each demo's
state flows, a sortable concept index, the quality decisions, and how
to run it. An "On this page" list links to each section.

The concept index reuses ResultsTable: 36 rows typed as Concept, each
with its area, where it appears, the Vue equivalent and the LEARNING.md
lesson that introduces it. Sort by area to group, by lesson to read in
order. Building the page on the demos' own table is a check that the
generic component really is generic.

Content lives in howItsBuiltContent.ts, markup in HowItsBuilt.tsx.
(A data file named howItsBuilt.ts clashed with HowItsBuilt.tsx: on
Windows the two names differ only in case, and TypeScript refuses it.)

TypeScript concepts:
- Deriving a union from data: `(typeof sections)[number]['id']` turns
  the `as const` list of sections into 'why' | 'stack' | ..., so
  titleOf('stak') is a compile error and the contents list and the
  headings can't drift apart. Vue: the same TypeScript works in
  <script setup lang="ts">.
- A generic component used with a new type: ResultsTable<Concept> is
  checked against resultColumns<Concept>(), so a column for a field
  that doesn't exist fails to compile.

TanStack Router: one more createRoute in the tree. Because the router
type is registered, the new path is now valid in every <Link to>.
Vue Router: one more entry in the routes array, without that check.
```

## 19. Link "How it's built" from the navigation and the home page (`2d87e5b`)

```text
Navigation: the link comes after the demos, behind a thin divider, so
the page about the project reads as separate from the demos (proximity
and a boundary, the Gestalt demo's own advice). The nav's label changes
from "Demos" to "Main" because it no longer holds only demos.

Home: a teaser card under the demo grid, styled like the demo cards
but full-width-limited, so it reads as related but secondary.

React concept: hoisting a constant object out of the component.
`activeProps` is now declared once at module scope and shared by every
<Link>, instead of a new object literal on each render. Values that
never change belong outside the function, because the function runs
on every render. Vue: setup() runs once, so a const inside it is
already created only once.
```

## 20. Browser check of the deeper notes and How it's built; scroll margin for in-page links (`839208e`)

```text
The unattended run of 7 Nov 2026 left four commits that had never been
looked at in a browser. Checked now, at 768 and 1024 px:

- Fitts, Hick, Gestalt, Contrast: notes have h3 subsections and visible
  bullets; the two cards stack below 1024 px and sit side by side from
  1024 px; no horizontal overflow.
- How it's built: "On this page" links jump to each section and the
  next Tab lands inside it; the concept table sorts by every column
  (Lesson numerically); the folder map scrolls sideways at 768 px.
- Navigation divider and Home teaser: calm, focus ring visible.

One fix: in-page jumps stopped flush against the top edge. A global
scroll-margin-top on elements with an id leaves 1.5rem of air.

Concept: scroll-margin is plain CSS, no React involved. It applies
whenever the browser scrolls an element into view (fragment links,
scrollIntoView). Vue: identical.
```

## 21. Prepare for thirteen demos: grouped catalogue, All demos menu, neighbour links, lazy routes (`9303da5`)

```text
Nine new demos are coming, and a row of thirteen links won't fit in the
header or scan well on the home page. So:

- catalog.ts groups demos by theme (Moving; Time and choice; Attention
  and memory; Seeing). The order in the file is the order everywhere:
  home page, menu, and previous / next links.
- Home shows four headed groups instead of one grid; the "Demo 1"
  numbering goes, because a number means little across groups.
- The header has one "All demos" disclosure button and "How it's built".
- Each demo's eyebrow ("Time and choice · Choosing") and its previous /
  next links at the bottom come from the catalogue.

React concepts:
- A disclosure widget: a native <button aria-expanded aria-controls>
  that shows a panel of ordinary links (`hidden` when closed). Not an
  ARIA menu: menus promise arrow-key navigation; a list of links should
  just Tab. Escape closes it and returns focus to the button; a
  pointerdown listener on the document (added in an effect only while
  open, removed in the cleanup) closes it on an outside click; onBlur
  with event.relatedTarget closes it when focus leaves the widget.
  Vue: the same markup with v-show and a click-outside directive.
- Code splitting with lazyRouteComponent(() => import('./demos/...'),
  'FittsDemo'): each demo becomes its own chunk, downloaded when first
  visited. defaultPreload: 'intent' starts the download when you hover
  or focus a link. Vue Router: component: () => import('./Fitts.vue').

TypeScript concept: mutually exclusive props.
  type Framing = { demo: DemoPath; eyebrow?: never } | { eyebrow: string; demo?: never }
A demo passes `demo`, the How it's built page passes `eyebrow`; passing
both or neither is a compile error. Vue: the same union type works in
defineProps<...>() with <script setup lang="ts">.
```

## 22. Charts for the new demos: several series in ScatterChart, a new DotPlot, a session store (`3bfe0ce`)

```text
- ScatterChart takes an optional `series` prop: each series gets its own
  fitted line, colour, marker shape (circle / square) and dash, a legend
  and nudged-apart direct labels, so a second series never depends on
  colour alone. Single-series charts (Fitts, Hick, Contrast) look exactly
  as before. Visual search needs two lines: one feature vs a combination.
- DotPlot: one column of dots per category, each dot a trial, with the
  median as a labelled bar. It shows spread as well as the centre, which
  a bar of means hides. Reaction time, Stroop, memory span, optical
  alignment and change blindness compare categories, not a continuous x.
- lib/chart.ts: niceTicks moves here (shared), plus a deterministic
  jitter so dots don't jump when the chart re-renders on hover.
- lib/sessionResults.ts: an in-memory store so the reaction-time demo can
  compare your baseline with your Hick results from the same visit.
  Nothing is stored or sent; a reload clears it.

React concept: useSyncExternalStore(subscribe, getSnapshot).
State that lives outside React (a module-level object here) needs a way
to tell React it changed. useSyncExternalStore subscribes once and reads
a snapshot on every render; the snapshot must keep the same identity
until the value really changes, or React re-renders forever. That's why
publishResult replaces an entry instead of mutating it.
Vue equivalent: a module-level reactive() object imported by both
components (or a tiny Pinia store). Vue's reactivity tracks it for free;
React needs the explicit subscription.

TypeScript concept: a key-indexed result type.
  publishResult<K extends keyof SessionResults>(key: K, value: SessionResults[K])
ties the value's type to the key, so publishing Hick data under
'reaction' is a compile error.
```

## 23. Simple reaction time demo (/reaction-time), linked with Hick's law (`2027722`)

```text
Demo 5. Wait for a circle after a random 1–2.5 s, press as fast as you
can, 20 times. Early presses restart the trial ("Too soon"); presses
under 100 ms count as anticipations and stay out of the stats (the
cut-off is this demo's choice and the page says so). Results: a dot plot
of every press with the median, a table, and, if you did Hick in this
visit, your simple times at "1 option" next to your Hick means for
2–16 options, with the cost of the first choice in a sentence.
Hick's results page now quotes your baseline too, through the session
store from the previous commit.

Science note, checked on real pages: Woods et al. 2015 full text on PMC
(231 ms, 213 ms corrected for equipment; display ~11 ms and mouse ~7 ms;
foreperiod effect, ~15% slower at the shortest wait; ~0.5 ms per year of
age; equipment can inflate RT by up to 100 ms), Niemi & Näätänen 1981
(metadata on OpenAlex, cited by Woods). UI note: WCAG 2.2.1 Timing
Adjustable and Gmail's Undo Send periods, both read on their pages.

React concepts:
- useEffectEvent: Escape stops a run from anywhere. The listener is
  added once (effect with []) yet always sees the latest `phase`,
  because useEffectEvent returns a function that reads the current
  render's values without being a dependency. Hick (lesson 8) solved
  the same stale-closure problem by re-subscribing after every render.
  Vue: not needed; a listener reads reactive refs, which never go stale.
- Responding on keydown / pointerdown instead of onClick. A native
  button fires click on Space only when the key comes back up, and on a
  pointer when it's released, which would add the press itself to the
  time. Vue: @keydown / @pointerdown, the same DOM events.
- event.timeStamp is when the browser received the event, on the same
  clock as performance.now(), so the time React spends in the handler
  doesn't count against you.
- requestAnimationFrame in an effect: the clock starts on the frame that
  paints the circle. A hidden tab never paints, so the effect first
  reads performance.now() and the frame callback refines it (found in
  testing: the hidden browser pane stalled the first version).
- aria-disabled instead of disabled on the pad, so focus can move to it
  the moment Start is pressed (a disabled button can't take focus).
```

## 24. Visual search demo (/visual-search) and a shared useCueClock hook (`8db01e8`)

```text
Demo 6. Say whether one tilted orange bar is among 4, 8, 16 or 32 bars
(F = not there, J = there, or the buttons). Round 1: every other bar is
upright, so tilt alone finds it. Round 2: some bars are tilted (blue)
and some orange (upright), so only tilt and colour together find it.
Results: one fitted line per round on the same chart (ms per item,
directly labelled), plus the table. The two colours are the validated
data tokens, which stay distinct for protan and deutan vision.

Science note, checked on real pages: Wolfe 2021 (Guided Search 6.0,
full text on PMC) for feature integration theory as Treisman & Gelade
proposed it, pop-out slopes near 0 ms/item, ~250–350 ms/item for a hard
absent search and about half for present, conjunctions often more
efficient than predicted, colour and orientation both guiding;
Treisman & Gelade 1980 metadata on Crossref/OpenAlex (ScienceDirect
blocks automated reading, so the claims come through Wolfe's summary);
Wolfe & Horowitz 2017 (five guiding factors, Europe PMC).

React concept: extracting effects into a custom hook.
useCueClock({ waiting, showing, trial, onCue }) holds the loop Hick
wrote inline: a random foreperiod timer, then the clock starting on the
frame that paints the cue. It returns a ref with the cue time. The
`onCue` callback is wrapped in useEffectEvent inside the hook, so the
timer doesn't restart when the parent re-renders with a new function.
Vue equivalent: a composable that takes refs and uses watch() with
onCleanup. The difference again: React needs the callback trick
because the parent's function is recreated on every render.

Also: the answer buttons use aria-disabled during the wait instead of
disabled. A disabled button drops focus to <body>; aria-disabled keeps
it where the keyboard user left it. Button now styles both.

Found in testing: requestAnimationFrame in a throttled background tab
can fire seconds late and overwrite the start time, giving impossible
60 ms answers. The frame time is now used only if it comes within
100 ms of the commit (here and in the reaction demo).
```

## 25. Stroop interference demo (/stroop) with colour-blind-safe inks (`d87a3da`)

```text
Demo 7. Name the ink of 36 words (keys 1–4 or the buttons): XXXX,
matching colour words and conflicting ones, shuffled. Results: a dot
plot of the three kinds with medians and the cost of a conflicting word
in the status line, plus the table.

The inks (white, yellow, blue, red on the dark ink panel) were chosen
by computation, not by eye: simulated protan, deutan and tritan vision
(Machado et al. 2009 matrices) keeps every pair at least 17 OKLab units
apart, and every ink has at least 5.1:1 contrast with the panel. Blue
and red share a lightness, so the page says plainly who it won't work
for: people with no colour vision, people without sight, and people who
don't read English fluently.

Science note, checked on real pages: Stroop 1935 full text on
psychclassics.yorku.ca (63.3 s → 110.3 s per 100 responses, +74%;
reading barely slowed, "not reliable"; 70 undergraduates; five
colours), MacLeod 1991 abstract on OpenAlex (about 400 studies, 18
reliable findings, the two leading explanations found wanting),
MedlinePlus Genetics (red–green deficiency in about 1 in 12 men and
1 in 200 women of Northern European ancestry).

React concepts:
- The style prop for data-driven values: style={{ color: ink.hex }}.
  Tailwind classes must exist at build time, so a colour chosen per
  trial goes through inline style, while everything static stays in
  classes. Vue: :style="{ color: ink.hex }", the same split.
- A functional state update inside a callback the hook stores:
  onCue: () => setPhase(p => p.kind === 'wait' ? {...} : p) reads the
  latest phase even if the callback was created a render earlier.

TypeScript: `as const satisfies Record<Condition, StroopTrial['condition']>`
checks that the label map covers every condition with an allowed label,
and keeps the literal strings.
```

## 26. Just-noticeable difference demo (/weber): Weber's law with a staircase (`af8f466`)

```text
Demo 8. Say which of two bars is longer (↑ / ↓ or the buttons) at
three base lengths, 40, 120 and 360 stage units, interleaved at random.
Each base runs its own adaptive staircase: two right answers make the
difference smaller, one wrong answer makes it bigger; big steps until
the first reversal, fine steps after. The bars start at random x
positions so you compare lengths, not where the ends line up. Results:
your threshold at each base with a fitted line (Weber predicts a
straight line through zero), one small chart per staircase, and a table
with the threshold as a share of the base.

Tested with a simulated observer whose true fraction is 4%: the first
version (start 30%, steps of 1.3, 18 trials) barely reversed, so the
staircase now starts at 20% with coarse-then-fine steps and up to 24
comparisons per base.

Science note, checked on real pages: OpenStax Psychology 2e 5.1 (JND,
Weber's law as a constant fraction, 1830s), Penconek 2025 full text on
PMC (violations at low intensities; Fechner's logarithmic law), Holden
et al. 2011 full text on PMC (constant over a range), Norman et al.
1996 abstract on OpenAlex (high sensitivity to 2D length; thresholds
an order of magnitude higher in 3D). The UI note's example is this
site's own type scale, read from src/index.css.

React concepts:
- Pure logic outside the component: the staircase (step, thresholdOf,
  isFinished) is plain TypeScript in weber.ts; the component only
  stores the three staircases in state and replaces the one that moved:
    stairs.map(s => s.base === current.base ? step(s, correct) : s)
  Vue: the same functions; you'd likely mutate the one entry in a
  reactive array, which React forbids.
- Lazy initial state with a mapping: useState(() => BASES.map(newStaircase)).
```

## 27. Change blindness demo (/change-blindness) on a mock dashboard in SVG (`835cf49`)

```text
Demo 9. Twelve scenes of a mock operations dashboard (KPI cards, a bar
chart, a table, header, sidebar, footer), drawn in SVG from the site's
tokens, so no photos and no licensing. In each scene one element
changes after 2–3.5 s: suddenly (the control), during one brief splash
of seven blobs that never cover the change (shown once, under half a
second), or as a 9-second cross-fade. Press Space (or the button) the
moment you notice, then pick what changed from the list. Every scene
ends with a reveal: the change outlined and named, before → after, even
when you missed it, which is the point of the demo. Each technique gets
two central and two marginal changes. No flicker anywhere: the classic
flicker method is deliberately not used.

Science note, checked on real pages: Rensink, O'Regan & Clark 1997
abstract (OpenAlex: blank fields, verbal cue, important objects faster,
no complete representation, attention needed), O'Regan, Rensink &
Clark 1999 abstract on Rensink's own publications page (mudsplashes
that don't cover the change), Simons, Franconeri & Reimer 2000 abstract
(OpenAlex: gradual change needs no disruption; instant changes would be
detected; metacognitive beliefs).

React concepts:
- A timer-driven fade instead of a CSS transition. The reduced-motion
  rule in index.css makes every transition instant, which would turn
  the slow fade into a sudden change and break the experiment; an
  opacity fade isn't motion. A 10-per-second setInterval (its callback
  wrapped in useEffectEvent so it sees the latest phase) updates `now`,
  and the fade progress, the splash and the time-out are all derived
  from it during render. Vue: the same setInterval in a watcher, with a
  computed progress.
- Narrowing with the `in` operator: 'index' in phase is true only for
  the union members that have an index, so phase.index type-checks
  inside it. Vue: the same TypeScript.
- A presentational SVG component (DashboardScene) that takes only
  `active` and `progress`; a small Swap component cross-fades one text.
  All the trial logic stays in the demo.
- Space is ignored when it lands on a real control (Stop, a link), so
  the global shortcut never hijacks native button behaviour.
```

## 28. Memory span and chunking demo (/memory-span), keyboard first (`16b8f65`)

```text
Demo 10. A string of digits appears (600 ms per digit, the same for
both layouts), disappears, and you type it back: 14 strings, half
ungrouped and half grouped in threes, shuffled. Each layout runs its
own one-up, one-down staircase, so lengths hover around your limit.
Digits never repeat back to back or form runs like 123; groups never
end in a lone digit (10 → 3 3 2 2). Spaces and dashes in your answer
are ignored. Results: the lengths you got right per layout with
medians, and every string with what you typed.

Science note, checked on real pages: Miller 1956 full text on
psychclassics.yorku.ca (span about seven; almost independent of bits
per chunk; recoding "an extremely powerful weapon"), Cowan 2010 full
text on PMC (3 to 5 meaningful items; about 3 with rehearsal blocked;
observable only if rehearsal is prevented; last 3 to 5 digits in
running span). UI note: WCAG 2.2 SC 3.3.7 Redundant Entry (A) and
3.3.8 Accessible Authentication (Minimum) (AA), both read on w3.org.

React concepts:
- A form as the keyboard path: <form onSubmit> + preventDefault gives
  Enter-to-submit for free; the input is focused when it appears (an
  effect keyed on the phase), and the Next button after feedback, so
  the whole demo runs on Enter and digits.
- inputMode="numeric" with type="text": a numeric keypad on touch
  screens without type="number"'s spinners, scroll-wheel changes and
  loss of leading zeros. Vue: the same attributes.
- Object state keyed by a union: useState<Record<Layout, number>> and
  setLengths(l => ({ ...l, [layout]: l[layout] + 1 })), a computed key
  in a spread. Vue: lengths[layout]++ on a reactive object.
- JSX inside a column definition: the table's cell renders a <span
  className="font-mono">, because a TanStack `cell` can return markup,
  not just strings.
```

## 29. Optical alignment demo (/optical-alignment) and a shared Adjuster (`748825f`)

```text
Demo 11. Six adjustments, shuffled: three times, size a circle until it
looks as big as a square; three times, shift a play triangle until it
looks centred in a round button. Shape sizes vary and every start is
far from the reference points. Results: two dot plots with reference
lines, as geometry and design practice, never as "the right answer":
same width (1.00), Material's icon keylines (20 / 18 = 1.11) and same
area (2/√π = 1.13) for size; bounding box (0%) and centroid (+16.7%)
for the triangle.

The science note is honest about thin evidence, as the brief expected:
Krider, Raghubir & Krishna 2001 abstract on OpenAlex (one salient
dimension dominates area comparisons, insufficient adjustment, context
decides which), Material Design 2 system icons page read in the browser
(square keyline 18 dp, circle 20 dp, "consistent visual proportions").
For the perceived centre of a triangle no readable peer-reviewed source
was found, and the page says so.

Reuse, as the brief planned: the contrast matcher's slider, fine-step
buttons and submit are now one component, Adjuster, used by both demos.
The contrast demo was re-checked in the browser and behaves as before.

React concepts:
- Extracting a controlled component: Adjuster owns no state; the
  parent passes value and onChange, plus functions for the parts that
  differ (valueText, stepLabel, stepText). Vue: a component with
  defineModel() and props for the labels; render functions passed as
  props would be scoped slots.
- Reading another column in a TanStack cell: info.row.original.task
  decides how `start` and `setting` are formatted, because the two
  tasks use different units.
- DotPlot's single `reference` became a `references` list, with labels
  moved to the right end when two lines sit close together.

Also: step buttons round to the slider's step, so repeated nudges of
0.005 never drift into floating-point noise like 1.0850000000000002.
```

## 30. Steering law demo (/steering): pointer-only, under WCAG 2.1.1's exception (`ed75066`)

```text
Demo 12. Press in the start area and drag through twelve straight
tunnels (lengths 400 and 720, widths 28, 56 and 112 stage units, two
repeats) to the finish line. The clock runs from entering the tunnel
to crossing the finish; touching a wall or letting go fails the attempt
and it starts again, counted in the table. Your path is drawn while you
steer; walls turn warm after a failure (static, no flashing). Results:
time against length ÷ width with a fitted line, and the table.

The brief left open how a pointer-only demo meets the full-keyboard
bar. Resolved with the standard itself: Understanding SC 2.1.1 Keyboard
(read on w3.org) exempts input that depends on the path of the user's
movement and not just the endpoints, and steering is exactly that. The
page says so up front; Start, Stop, results and notes all work with a
keyboard.

Science note, checked on real pages: Accot & Zhai 1997 (ACM Digital
Library record, free access), Kulikov, MacKenzie & Stuerzlinger 2005
full text on MacKenzie's site (T = a + b·A/W; ∫ds/W(s) for curved
tunnels; derived from Fitts's law; error trials invalid; the law
doesn't account for errors), Ahlström 2005 abstract on OpenAlex
(cascading menus: Fitts + steering, r² > 0.90; force fields −18%),
NN/g 2019 on the steering law (menu padding, hover delay, diagonal
safe zone, mega menus, the macOS "Find" example), WCAG 2.5.7 Dragging
Movements (AA).

React concepts:
- Pointer events and capture: onPointerDown / Move / Up work the same
  for mouse, pen and touch; setPointerCapture keeps the moves coming
  if the pointer strays off the stage; touch-none stops touch from
  scrolling the page mid-drag. Vue: @pointerdown etc., identical DOM.
- A ref for state that changes faster than renders. Several pointer
  moves can be handled before React re-renders, each seeing the same
  `phase`; the live attempt (active, start time) is mirrored in a ref so
  the start is set once and a finish is recorded once. Vue doesn't hit
  this: a reactive object updates synchronously.
- Screen coordinates to SVG units with getBoundingClientRect, so the
  stage can scale with the page while the geometry stays in units.
```

## 31. Perceived latency demo (/latency): measured delays, no invented threshold (`ac5cc68`)

```text
Demo 13. Flip a switch 32 times; it responds after 0, 50, 100, 150,
200, 300, 450 or 700 ms (four each, shuffled), with no animation, so
the delay is the only thing that changes. Rate each flip as instant or
delayed (1 / 2, or the buttons). Results: the share of "instant" per
delay on a fixed 0–100% axis, a descriptive switch point (where your
"instant" answers first fall below half, interpolated, labelled as a
description of you, not a threshold from research), and a table with
the delay set and the delay measured.

The brief's two open questions, resolved:
- The ~17 ms frame limit: the demo measures what really happened, from
  the input event's timeStamp to the frame that painted the switch,
  and reports your screen's frame time (median of 30 frames). It says
  plainly that input devices and displays add delay no page can see.
- The "400 ms threshold": left out. The note says no peer-reviewed
  source could be found and read; the numbers used instead are
  Nielsen's limits (NN/g, read on the page), Miller 1968's "response
  time to what?" (abstract on OpenAlex), Ng et al. 2012 (touch at
  50–200 ms; improvement well below 10 ms) and Jota et al. 2013 (up to
  125 ms on commercial devices), both abstracts on OpenAlex, and MDN on
  requestAnimationFrame.

React concepts:
- role="switch" on a native button with aria-checked: the switch is
  the control, so keyboard (Space / Enter on keydown), pointer and
  screen readers all get one element. Vue: the same markup.
- An async event handler: start() awaits measureFrame() (a Promise
  around 30 requestAnimationFrame callbacks) and sets state after.
  React accepts async handlers; state set after the await simply
  triggers another render. Vue: the same.
- ScatterChart gained an optional yTicks prop for a fixed axis, so a
  percentage chart always runs 0–100% instead of auto-scaling.
```

## 32. Make the whole app coherent with thirteen demos: README, LEARNING, How it's built (`29ed88e`)

```text
- README: the intro and demo table now cover all thirteen demos in their
  four groups; folder map, stack (lazy routes, DotPlot), quality bar
  (the timer-driven fade, the steering exception), a new "Decisions made
  while adding nine demos" section, the roadmap (built items struck
  through; GitHub Pages on hold while the repo stays private; tests for
  the new pure logic), and every new source with the page it was read
  on.
- LEARNING.md: lessons 20–31 from the commit bodies, and nine new rows
  in the Vue → React cheat sheet (disclosure, lazy routes,
  useSyncExternalStore, useEffectEvent, keydown vs click, custom hook
  with cleanup, :style, computed keys, controlled components).
- How it's built: folder map, components (DemosMenu, DotPlot, Adjuster,
  useCueClock, sessionResults), a flow card for each of the thirteen
  demos, 22 new rows in the concept index with their lesson numbers,
  and the quality list (aria-disabled for focus, the steering
  exception, honest timing, computed Stroop inks, no flicker, thin
  evidence said out loud).
- index.html: the meta description no longer lists only three laws.

Concept: documentation as data. The concept index and the flow cards
are arrays in howItsBuiltContent.ts rendered by the same components as
before; adding thirteen flows and 22 concepts needed no markup change,
and ResultsTable sorts the longer index exactly as it did the short one.
Vue: the same split, a .ts data file imported into a template.
```

## 33. Browser pass over all fifteen pages: no focus ring on parked-focus stages (`94375b6`)

```text
Checked every page in a real browser at 768, 1024 and 1920 px: no
horizontal overflow; one h1 per page and a page title; every button,
link and input has an accessible name and every chart a text
alternative; computed text contrast passes AA everywhere except the
contrast checker's live preview, which shows the trial's own grey on
grey on purpose; notes stack below 1024 px and sit side by side from
1024; the All demos menu fits at 768 px, closes on Escape (focus back on
the button), on tabbing out and on choosing a demo (focus to the page);
no console errors. Each new demo had already been run end to end with
scripted keyboard, pointer and simulated observers.

One fix, found by looking at screenshots: when a run starts, focus is
parked on the stage so Space and the answer keys work, and the global
focus ring drew a bright orange frame around the whole display. In a
change-blindness task that frame is itself an attention cue. The six
parked-focus containers (change, memory, search, Weber stages, the
Stroop panel and the Hick cue box) now use focus:outline-none, as <main>
already does. They aren't controls, so nothing loses a visible focus
indicator: real buttons and inputs keep the ring.

Concept: a programmatic focus target (tabIndex -1) isn't an
interactive control. The focus ring tells keyboard users where their
next key press goes; on a container that only exists to receive
shortcuts, the status line says that instead. Vue: identical.
```
