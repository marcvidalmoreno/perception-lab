# Perception Lab

Interactive, in-browser demos where you **feel** a perception law on yourself, then read what it means for the
interfaces we build. Each demo measures you, shows your own data, and ends with a short science note (with a checked
source) and a plain-words UI note with one real-world example.

| Demo | You do | You see |
| --- | --- | --- |
| **Fitts's law** (`/fitts`) | Click targets of three sizes at three distances, 18 trials | Your movement time against the index of difficulty, with a fitted line |
| **Hick's law** (`/hick`) | Pick the named command out of 2, 4, 8 and 16 options, 32 choices | Your reaction time growing with each doubling (log₂ of the options) |
| **Gestalt grouping** (`/gestalt`) | Move sliders for proximity, colour and enclosure, record what you see | The same 32 dots regrouping; a table of what you reported at each setting |

No flashing or flickering content. Nothing leaves the browser.

## Run it

Needs Node 20 or later (built with Node 24). On Windows, use `npm.cmd` in PowerShell.

```bash
npm.cmd install
```

```bash
npm.cmd run dev
```

Then open <http://localhost:5173>. Other scripts: `npm.cmd run build` (type-check and production build into `dist/`),
`npm.cmd run preview` (serve the build), `npm.cmd run typecheck`.

## Stack

- **Vite 8 + React 19 + TypeScript** (strict, with `noUncheckedIndexedAccess`)
- **TanStack Router**: code-based routes, one typed route per demo, router type registered so every `<Link to>` is checked
- **TanStack Table v9**: each demo's results, sortable, with mean and median in the footer
- **Tailwind CSS v4**: design tokens in `@theme` (`src/index.css`): colour, type scale, spacing step, radius, shadow
- **Charts in plain SVG**: no chart library (`src/components/ScatterChart.tsx`)

```text
src/
  router.tsx            route tree + type registration
  index.css             design tokens (@theme) and global base styles
  components/           Layout, DemoPage/Section/Notes, Button, ResultsTable, ScatterChart
  hooks/                usePageTitle, useTrials
  lib/stats.ts          mean, median, least-squares fit, shuffle
  demos/<name>/         one folder per demo: pure logic (<name>.ts) + component
```

## Learning notes

This project is also how I'm learning React and TanStack, coming from Vue 3. Every commit body explains the concept it
introduces, why, and the Vue equivalent. [LEARNING.md](LEARNING.md) collects those lessons in reading order, with a
Vue → React cheat sheet.

## Quality bar

- Full keyboard use: every control is a native button, input or link; focus moves on purpose when the focused element
  disappears (between trials, rounds and pages); a skip link; one visible focus style.
- WCAG AA contrast: token contrast ratios are noted in `src/index.css` and were computed, not eyeballed. Chart colours
  passed a colour-blind-separation and chroma check.
- `prefers-reduced-motion` turns off every transition.
- Tested from 768 to 1920 px wide.
- Empty, in-progress and finished states for every demo.

## Decisions made while building v1

- **Code-based routes, not file-based.** With three demos an explicit route tree is easier to read and learn from;
  switching to the file-based Vite plugin later is mechanical.
- **Fitts stage scales with the page.** Sizes use container query units, so distance ÷ width (the difficulty) is the same
  on every screen. Absolute pixel sizes differ between screens; the law doesn't care.
- **Keyboard runs are allowed but labelled.** In Fitts, keyboard trials measure reaction rather than pointing, so they're
  marked in the table and left out of the fit whenever pointer trials exist.
- **Hick uses named commands in a grid**, clicked or picked with the key shown on each. That's closer to real menus than
  Hick's lamps and keys, but adds visual search; the science note says so.
- **Gestalt gets a "record what you see" log**, so it has trials and a results table like the others. It records what
  you report and never predicts it: no invented weights or "most people see" claims.
- **Nothing invented.** Every science claim is backed by a source checked on a real page; UI notes give design advice
  and real examples, not made-up numbers.
- **Two data colour tokens** (`--color-data-1/2`), because the UI accent reads too grey for chart marks.

## Roadmap

- **Change blindness**: spot the change between two scenes with a slow cross-fade or a mudsplash, never a flicker
- **Contrast**: perceived contrast and the WCAG ratio vs APCA, side by side
- **Simple reaction time**: a baseline to compare the Hick results against
- **GitHub Pages deploy**: set Vite `base` to the repo name (the router already reads `import.meta.env.BASE_URL`) and add
  a 404.html fallback for client-side routes
- Later: export results as CSV, unit tests for `lib/stats.ts`, file-based routes once there are more demos

## Sources

Checked on Crossref (each link is the DOI); the Gestalt claims were checked against the review's open manuscript
([PMC3482144](https://pmc.ncbi.nlm.nih.gov/articles/PMC3482144/)):

- Fitts, P. M. (1954). The information capacity of the human motor system in controlling the amplitude of movement.
  *Journal of Experimental Psychology, 47*(6), 381–391. <https://doi.org/10.1037/h0055392>
- MacKenzie, I. S. (1992). Fitts' law as a research and design tool in human-computer interaction.
  *Human–Computer Interaction, 7*(1), 91–139. <https://doi.org/10.1207/s15327051hci0701_3>
- Hick, W. E. (1952). On the rate of gain of information. *Quarterly Journal of Experimental Psychology, 4*(1), 11–26.
  <https://doi.org/10.1080/17470215208416600>
- Hyman, R. (1953). Stimulus information as a determinant of reaction time. *Journal of Experimental Psychology, 45*(3),
  188–196. <https://doi.org/10.1037/h0056940>
- Palmer, S. E. (1992). Common region: A new principle of perceptual grouping. *Cognitive Psychology, 24*(3), 436–447.
  <https://doi.org/10.1016/0010-0285(92)90014-S>
- Wagemans, J., Elder, J. H., Kubovy, M., et al. (2012). A century of Gestalt psychology in visual perception: I.
  Perceptual grouping and figure–ground organization. *Psychological Bulletin, 138*(6), 1172–1217.
  <https://doi.org/10.1037/a0029333>
- W3C. Understanding Success Criterion 1.4.1: Use of Color. WCAG 2.2.
  <https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html>

## Author

Marc Vidal Moreno, UX designer and frontend developer.
