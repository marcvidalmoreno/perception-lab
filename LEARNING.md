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
