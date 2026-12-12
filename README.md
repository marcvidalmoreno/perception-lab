# Perception Lab

Interactive, in-browser demos where you **feel** a perception law on yourself, then read what it means for the
interfaces we build. Each of the thirteen demos measures you, shows your own data, and ends with a short science note
(with checked sources) and a UI note with concrete guidelines and one real-world example. They're grouped by theme;
a separate page, [How it's built](#how-its-built), documents the stack and the code.

![Fitts's law demo](docs/screenshot.png)

**Live:** https://perception-lab-two.vercel.app

| Group | Demo | You do | You see |
| --- | --- | --- | --- |
| Moving | **Fitts's law** (`/fitts`) | Click targets of three sizes at three distances, 18 trials | Your movement time against the index of difficulty, with a fitted line |
| Moving | **Steering law** (`/steering`) | Drag through 12 tunnels of two lengths and three widths (pointer only) | Your steering time against length ÷ width, with a fitted line |
| Time and choice | **Simple reaction time** (`/reaction-time`) | Press as soon as a circle appears after a random wait, 20 times | Every press with your median; next to your Hick results if you did Hick in the same visit |
| Time and choice | **Hick's law** (`/hick`) | Pick the named command out of 2, 4, 8 and 16 options, 32 choices | Your reaction time growing with each doubling (log₂ of the options) |
| Time and choice | **Perceived latency** (`/latency`) | Flip a switch that answers after 0–700 ms, 32 times, and say if it felt instant | Your share of "instant" per delay, the delay as measured, and where "instant" fell below half |
| Attention and memory | **Visual search** (`/visual-search`) | Find a tilted orange bar among 4–32 bars, by one feature or by a combination | Two lines: nearly flat for one feature, rising with every item for a combination |
| Attention and memory | **Stroop interference** (`/stroop`) | Name the ink of 36 words: XXXX, matching and conflicting colour words | Your time per kind of word and the cost of a conflict |
| Attention and memory | **Change blindness** (`/change-blindness`) | Watch a mock dashboard; say when and what changed (sudden, mudsplash or slow fade) | Which changes you caught, how fast, by technique; every change revealed |
| Attention and memory | **Memory span and chunking** (`/memory-span`) | Type back strings of digits, ungrouped or in threes, 14 strings | The lengths you got right per layout |
| Seeing | **Gestalt grouping** (`/gestalt`) | Move sliders for proximity, colour and enclosure, record what you see | The same 32 dots regrouping; a table of what you reported at each setting |
| Seeing | **Contrast** (`/contrast`) | Match a grey square on seven backgrounds with one on mid grey, then check any colour pair | Your matching error against background luminance; the WCAG 2.2 ratio and AA/AAA verdicts for the same colours |
| Seeing | **Just-noticeable difference** (`/weber`) | Say which of two bars is longer at three base lengths; a staircase finds your threshold | Your threshold growing with the base (Weber's law), one small chart per staircase |
| Seeing | **Optical alignment** (`/optical-alignment`) | Size a circle to match a square and centre a play icon by eye, three of each | Your settings against same width, same area, Material's keylines, bounding box and centroid |

Each science note has four parts: the rule, how it was measured, where it holds and where it's less clear, and what
the demo simplifies.

No flashing or flickering content. Nothing leaves the browser.

## How it's built

`/how-its-built` is the project's own documentation, in the app: why it exists, the stack with versions, the folder map
and data flow, a component catalogue, how each demo's state flows, a sortable index of every React, TanStack, TypeScript
and Tailwind concept used (with its Vue equivalent and its lesson in [LEARNING.md](LEARNING.md)), the quality decisions,
and how to run it.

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
- **TanStack Router**: code-based routes, one typed route per demo, each demo lazy-loaded as its own chunk, router type
  registered so every `<Link to>` is checked
- **TanStack Table v9**: each demo's results, sortable, with mean and median in the footer
- **Tailwind CSS v4**: design tokens in `@theme` (`src/index.css`): colour, type scale, spacing step, radius, shadow
- **Charts in plain SVG**: no chart library (`src/components/ScatterChart.tsx`, `src/components/DotPlot.tsx`)

```text
src/
  router.tsx            route tree + type registration
  index.css             design tokens (@theme) and global base styles
  components/           Layout, DemosMenu, DemoPage/Section/Notes/NoteHeading/NoteList, Button, Adjuster,
                        ResultsTable, ScatterChart, DotPlot
  hooks/                usePageTitle, useTrials, useCueClock
  lib/stats.ts          mean, median, least-squares fit, shuffle
  lib/chart.ts          axis ticks and steady jitter for the SVG charts
  lib/contrast.ts       WCAG 2.2 relative luminance, contrast ratio, thresholds
  lib/sessionResults.ts in-memory results shared between demos (reaction time and Hick)
  demos/catalog.ts      the 13 demos, their four groups and reading order
  demos/<name>/         one folder per demo: pure logic (<name>.ts) + component
  routes/               Home, How it's built (markup + content file)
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
- `prefers-reduced-motion` turns off every transition. The change-blindness fade runs on a timer instead, because it's
  a slow opacity change, not motion, and making it instant would turn it into a sudden change.
- One documented exception to keyboard use: the steering demo needs a pointer, because the law is about the path of a
  movement. WCAG 2.1.1 exempts path-dependent input; the page says so, and the rest of it works with a keyboard.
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
- **Notes stack below 1024 px.** The science and UI notes sit side by side only from 1024 px; between 768 and 1023 px
  two columns of long text would be too narrow to read comfortably.
- **Two data colour tokens** (`--color-data-1/2`), because the UI accent reads too grey for chart marks.

## Decisions made while adding nine demos (November 2026)

- **Grouped by theme.** Thirteen cards in one grid don't scan, so Home shows four headed groups (Moving; Time and
  choice; Attention and memory; Seeing), the header has one "All demos" disclosure instead of thirteen links, and every
  demo ends with links to the previous and next one. `src/demos/catalog.ts` holds the order for all three.
- **Still code-based routes.** Thirteen explicit `createRoute` calls are still easy to read, and each demo is now
  lazy-loaded, so the switch to file-based routes stays on the roadmap rather than happening for its own sake.
- **Steering is pointer-only, under WCAG 2.1.1's exception** for path-dependent input, said plainly on the page.
- **Latency measures instead of assuming.** The delay recorded runs from the input event to the frame that painted the
  switch; the page explains the ~17 ms frame step and the device delay no page can see. The popular 400 ms "Doherty
  threshold" is left out: no peer-reviewed source could be found and read.
- **Stroop inks chosen by computation.** White, yellow, blue and red on the dark ink panel keep every pair at least 17
  OKLab units apart under simulated protan, deutan and tritan vision, with at least 5.1:1 contrast. Blue and red share a
  lightness, so the page says the demo won't work without colour vision.
- **Change blindness without flicker.** Mock dashboard scenes in SVG (no photos, no licensing), single mudsplashes and
  slow fades; sudden changes are the control. Each scene ends by revealing the change.
- **Results shared between demos stay in memory.** Reaction time and Hick show each other's results from the same visit
  through a tiny store; nothing is written to storage.
- **Thin evidence said out loud.** For the perceived centre of a triangle no readable peer-reviewed source was found, so
  the optical alignment demo shows geometry (bounding box, centroid) and design practice (Material's keylines), never a
  predicted "right answer".

## Roadmap

- ~~**Change blindness**~~ Built (`/change-blindness`), with eight more demos: steering law, simple reaction time,
  perceived latency, visual search, Stroop, memory span, just-noticeable difference and optical alignment
- ~~**Contrast**~~ Built (`/contrast`): simultaneous contrast and the WCAG 2.2 ratio. APCA side by side is on hold:
  the WCAG 3 Working Draft (10 September 2026) says its contrast algorithm is yet to be determined
- ~~**Simple reaction time**~~ Built (`/reaction-time`), linked with the Hick demo
- **GitHub Pages deploy**, on hold while the repo stays private: set Vite `base` to the repo name (the router already
  reads `import.meta.env.BASE_URL`) and add a 404.html fallback for client-side routes
- Later: export results as CSV, unit tests for `lib/stats.ts` and the pure demo logic (staircases, grouping, summaries),
  file-based routes

## Sources

Checked on Crossref (each link is the DOI); the Gestalt claims were checked against the review's open manuscript
([PMC3482144](https://pmc.ncbi.nlm.nih.gov/articles/PMC3482144/)):

- Fitts, P. M. (1954). The information capacity of the human motor system in controlling the amplitude of movement.
  *Journal of Experimental Psychology, 47*(6), 381–391. <https://doi.org/10.1037/h0055392>
- MacKenzie, I. S. (1992). Fitts' law as a research and design tool in human-computer interaction.
  *Human–Computer Interaction, 7*(1), 91–139. <https://doi.org/10.1207/s15327051hci0701_3>
- MacKenzie, I. S. (1992), author's full text, read for the Fitts note's details (Fitts vs Shannon index, the tapping
  task, index of performance, effective width, 2D targets). <https://www.yorku.ca/mack/hci1992.html>
- W3C. Understanding Success Criterion 2.5.8: Target Size (Minimum). WCAG 2.2.
  <https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html>
- W3C. Understanding Success Criterion 2.5.5: Target Size (Enhanced). WCAG 2.2.
  <https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html>
- Hick, W. E. (1952). On the rate of gain of information. *Quarterly Journal of Experimental Psychology, 4*(1), 11–26.
  <https://doi.org/10.1080/17470215208416600>
- Hyman, R. (1953). Stimulus information as a determinant of reaction time. *Journal of Experimental Psychology, 45*(3),
  188–196. <https://doi.org/10.1037/h0056940>
- Proctor, R. W., & Schneider, D. W. (2018). Hick's law for choice reaction time: A review. *Quarterly Journal of
  Experimental Psychology, 71*(6), 1281–1299. <https://doi.org/10.1080/17470218.2017.1322622> (abstract read on
  Europe PMC)
- Palmer, S. E. (1992). Common region: A new principle of perceptual grouping. *Cognitive Psychology, 24*(3), 436–447.
  <https://doi.org/10.1016/0010-0285(92)90014-S>
- Wagemans, J., Elder, J. H., Kubovy, M., et al. (2012). A century of Gestalt psychology in visual perception: I.
  Perceptual grouping and figure–ground organization. *Psychological Bulletin, 138*(6), 1172–1217.
  <https://doi.org/10.1037/a0029333>
- W3C. Understanding Success Criterion 1.4.1: Use of Color. WCAG 2.2.
  <https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html>

Contrast demo: the papers were checked on Crossref (each link is the DOI) and their abstracts read on Europe PMC; the
W3C pages were read on w3.org.

- Economou, E., Zdravković, S., & Gilchrist, A. (2007). Anchoring versus spatial filtering accounts of simultaneous
  lightness contrast. *Journal of Vision, 7*(12), 2. <https://doi.org/10.1167/7.12.2>
- Gilchrist, A., Kossyfidis, C., Bonato, F., et al. (1999). An anchoring theory of lightness perception.
  *Psychological Review, 106*(4), 795–834. <https://doi.org/10.1037/0033-295X.106.4.795>
- Kingdom, F. A. A. (2011). Lightness, brightness and transparency: A quarter century of new ideas, captivating
  demonstrations and unrelenting controversy. *Vision Research, 51*(7), 652–673.
  <https://doi.org/10.1016/j.visres.2010.09.012>
- W3C. Web Content Accessibility Guidelines (WCAG) 2.2: relative luminance, contrast ratio, large scale text, SC 1.4.3,
  1.4.6 and 1.4.11. <https://www.w3.org/TR/WCAG22/>
- W3C. Understanding Success Criterion 1.4.3: Contrast (Minimum). WCAG 2.2.
  <https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html>
- W3C. W3C Accessibility Guidelines (WCAG) 3.0, Working Draft, 10 September 2026. <https://www.w3.org/TR/wcag-3.0/>
- W3C WAI. WCAG 3 Introduction (updated 25 September 2026).
  <https://www.w3.org/WAI/standards-guidelines/wcag/wcag3-intro/>

Reaction time, visual search, Stroop, just-noticeable difference, change blindness, memory span, optical alignment,
steering law and perceived latency (added November 2026). Each claim was read on the page linked: full texts on PMC,
psychclassics.yorku.ca and authors' sites; abstracts on OpenAlex (api.openalex.org) where the publisher page blocks
automated reading; W3C, NN/g, MDN, MedlinePlus, Google and Material Design pages directly.

- Woods, D. L., Wyma, J. M., Yund, E. W., Herron, T. J., & Reed, B. (2015). Factors influencing the latency of simple
  reaction time. *Frontiers in Human Neuroscience, 9*, 131. <https://pmc.ncbi.nlm.nih.gov/articles/PMC4374455/>
- Niemi, P., & Näätänen, R. (1981). Foreperiod and simple reaction time. *Psychological Bulletin, 89*(1), 133–162.
  <https://doi.org/10.1037/0033-2909.89.1.133> (cited by Woods et al.; metadata checked on OpenAlex)
- W3C. Understanding Success Criterion 2.2.1: Timing Adjustable. WCAG 2.2.
  <https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html>
- Gmail Help. Undo Send (5, 10, 20 or 30 seconds). <https://support.google.com/mail/answer/2819488>
- Treisman, A. M., & Gelade, G. (1980). A feature-integration theory of attention. *Cognitive Psychology, 12*(1),
  97–136. <https://doi.org/10.1016/0010-0285(80)90005-5> (metadata on Crossref and OpenAlex; its findings as summarised
  by Wolfe, 2021, because ScienceDirect blocks automated reading)
- Wolfe, J. M. (2021). Guided Search 6.0: An updated model of visual search. *Psychonomic Bulletin & Review, 28*(4),
  1060–1092. <https://pmc.ncbi.nlm.nih.gov/articles/PMC8965574/>
- Wolfe, J. M., & Horowitz, T. S. (2017). Five factors that guide attention in visual search. *Nature Human Behaviour,
  1*, 0058. <https://doi.org/10.1038/s41562-017-0058>
- Stroop, J. R. (1935). Studies of interference in serial verbal reactions. *Journal of Experimental Psychology, 18*(6),
  643–662. <https://psychclassics.yorku.ca/Stroop/>
- MacLeod, C. M. (1991). Half a century of research on the Stroop effect: An integrative review. *Psychological
  Bulletin, 109*(2), 163–203. <https://doi.org/10.1037/0033-2909.109.2.163>
- MedlinePlus Genetics. Color vision deficiency. <https://medlineplus.gov/genetics/condition/color-vision-deficiency/>
- OpenStax. *Psychology 2e*, 5.1 Sensation versus Perception.
  <https://openstax.org/books/psychology-2e/pages/5-1-sensation-versus-perception>
- Norman, J. F., Todd, J. T., Perotti, V. J., & Tittle, J. S. (1996). The visual perception of three-dimensional length.
  *Journal of Experimental Psychology: Human Perception and Performance, 22*(1), 173–186.
  <https://doi.org/10.1037/0096-1523.22.1.173>
- Holden, J. K., et al. (2011). An undergraduate laboratory exercise to study Weber's law. *Journal of Undergraduate
  Neuroscience Education, 9*(2), A71–A74. <https://pmc.ncbi.nlm.nih.gov/articles/PMC3592720/>
- Penconek, M. (2025). Weber's law as the emergent phenomenon of choices based on global inhibition. *Frontiers in
  Neuroscience, 19*, 1532069. <https://pmc.ncbi.nlm.nih.gov/articles/PMC11861519/>
- Rensink, R. A., O'Regan, J. K., & Clark, J. J. (1997). To see or not to see: The need for attention to perceive
  changes in scenes. *Psychological Science, 8*(5), 368–373. <https://doi.org/10.1111/j.1467-9280.1997.tb00427.x>
- O'Regan, J. K., Rensink, R. A., & Clark, J. J. (1999). Change-blindness as a result of "mudsplashes". *Nature, 398*,
  34. <https://doi.org/10.1038/17953> (abstract read on <https://www2.psych.ubc.ca/~rensink/publications/abs.99.5.html>)
- Simons, D. J., Franconeri, S. L., & Reimer, R. L. (2000). Change blindness in the absence of a visual disruption.
  *Perception, 29*(10), 1143–1154. <https://doi.org/10.1068/p3104>
- Miller, G. A. (1956). The magical number seven, plus or minus two: Some limits on our capacity for processing
  information. *Psychological Review, 63*(2), 81–97. <https://psychclassics.yorku.ca/Miller/>
- Cowan, N. (2010). The magical mystery four: How is working memory capacity limited, and why? *Current Directions in
  Psychological Science, 19*(1), 51–57. <https://pmc.ncbi.nlm.nih.gov/articles/PMC2864034/>
- W3C. Understanding Success Criterion 3.3.7: Redundant Entry, and 3.3.8: Accessible Authentication (Minimum).
  WCAG 2.2. <https://www.w3.org/WAI/WCAG22/Understanding/redundant-entry.html>,
  <https://www.w3.org/WAI/WCAG22/Understanding/accessible-authentication-minimum.html>
- Krider, R. E., Raghubir, P., & Krishna, A. (2001). Pizzas: π or square? Psychophysical biases in area comparisons.
  *Marketing Science, 20*(4), 405–425. <https://doi.org/10.1287/mksc.20.4.405.9756>
- Material Design 2. System icons: grid and keyline shapes (square 18 dp, circle 20 dp; read in the browser).
  <https://m2.material.io/design/iconography/system-icons.html>
- Accot, J., & Zhai, S. (1997). Beyond Fitts' law: Models for trajectory-based HCI tasks. *Proceedings of CHI '97*,
  295–302. <https://doi.org/10.1145/258549.258760>
- Kulikov, S., MacKenzie, I. S., & Stuerzlinger, W. (2005). Measuring the effective parameters of steering motions.
  *CHI '05 Extended Abstracts*, 1569–1572. Author's full text: <http://www.yorku.ca/mack/chi05.html>
- Ahlström, D. (2005). Modeling and improving selection in cascading pull-down menus using Fitts' law, the steering law
  and force fields. *Proceedings of CHI 2005*, 61–70. <https://doi.org/10.1145/1054972.1054982>
- Laubheimer, P. (2019). Accot-Zhai steering law: Implications for UI design. Nielsen Norman Group.
  <https://www.nngroup.com/articles/steering-law/>
- W3C. Understanding Success Criterion 2.1.1: Keyboard, and 2.5.7: Dragging Movements. WCAG 2.2.
  <https://www.w3.org/WAI/WCAG22/Understanding/keyboard.html>,
  <https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html>
- Nielsen, J. (1993, updated 2014). Response times: The 3 important limits. Nielsen Norman Group.
  <https://www.nngroup.com/articles/response-times-3-important-limits/>
- Miller, R. B. (1968). Response time in man-computer conversational transactions. *AFIPS Fall Joint Computer
  Conference*, 267–277. <https://doi.org/10.1145/1476589.1476628>
- Ng, A., Lepinski, J., Wigdor, D., Sanders, S., & Dietz, P. (2012). Designing for low-latency direct-touch input.
  *UIST '12*, 453–464. <https://doi.org/10.1145/2380116.2380174>
- Jota, R., Ng, A., Dietz, P., & Wigdor, D. (2013). How fast is fast enough? A study of the effects of latency in
  direct-touch pointing tasks. *CHI '13*, 2291–2300. <https://doi.org/10.1145/2470654.2481317>
- MDN Web Docs. Window: requestAnimationFrame() method.
  <https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame>

## Author

Marc Vidal Moreno, UX designer and frontend developer.
