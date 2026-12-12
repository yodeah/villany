# Ideas

A running list of ways to improve Current School. Each idea has a rough cost and an expected impact so the next piece of work can be picked quickly.

## How to read and update this list

- **Tokens** is a rough estimate of the agent work needed to build, test, and commit the idea: reading the code, editing, rebuilding, and checking a phone and a desktop viewport.
  - **XS**: under 5k tokens. A one-line fix.
  - **S**: 5k–20k. One file or one function, plus a test.
  - **M**: 20k–60k. Several files, new UI in both languages, browser checks.
  - **L**: 60k–150k. A new feature or a structural change across modules.
  - **XL**: over 150k. A rewrite or a multi-step project. Split it before starting.
- **Impact** says who benefits and how much.
  - **High**: learners notice it, it protects their progress, or it unblocks other work.
  - **Medium**: a clear improvement to one area.
  - **Low**: polish or upkeep.
- Within each section, ideas are sorted by impact for the cost, best first.
- Add an idea when you notice a good opportunity during other work, even if you don't act on it. Give it a cost, an impact, and one or two lines on why. Point to the file and line when it helps.
- When an idea ships, move it to **Done** with the commit hash. Delete ideas that turn out to be wrong or no longer useful, and say why in the commit message.

## Learner experience

| Idea | Tokens | Impact | Why |
| --- | --- | --- | --- |
| Show the floor plan sooner on phones | M | High | At 375 px the title, nine mode buttons, and the goal panel all come before the board, so learners scroll before they can build. Put the modes in a compact picker or a collapsible list, and keep the goal short with a "more" toggle. |
| Let the skill check count toward progress | S | Medium | A learner who shows every concept in a lesson still has to pass its knowledge check before it counts. Offer a short "test out" quiz from the learning map, using the lesson questions the skill check didn't ask. |
| Re-run the skill check on what changed | S | Low | After a learner passes lessons from the learning map, offer a short re-check of only those lessons to refresh the map instead of a full retake. |
| Drag a wire end to another terminal | M | Medium | Changing a connection means removing the wire and drawing a new one. With a wire highlighted, its two end rings could be dragged to a new terminal, reusing the existing pin drag code. |

## New content

| Idea | Tokens | Impact | Why |
| --- | --- | --- | --- |
| Household cable colors | S | Medium | A third wire color option using real cable colors (brown line, blue neutral, green and yellow earth) would link the workshop to the Household circuits lesson. Needs a rule for which wires count as line or neutral, such as the side of the supply they connect to. |
| Ammeter mode for the multimeter | M | High | The meter reads volts and ohms but not current. Measuring amps means breaking the circuit and putting the meter in series, which is the step learners most often get wrong. The solver already computes each part's current. |
| Random faults for repeat hunts | M | Medium | The three multimeter hunts always hide the same fault, so they can only be solved once. Picking a random lamp, wire or switch from a seeded list each time would make them practice rather than puzzles. `meterHunts` in `src/workshop/levels.js` already takes the answer as data. |
| Skill check covers the multimeter | S | Medium | The skill check's learning map points at lessons and the workshop as a whole. It could send learners who miss measurement questions straight to the Multimeter lab. |
| Overload house call | M | High | Breakers already trip above 1.25 A, but no level uses it. A call where a new heater on the kitchen circuit trips the breaker would teach that the fix is a separate circuit, not a bigger breaker. Needs a heater part and limited rewiring in a call. |
| Prove dead before working | S | Medium | House calls check isolation, but not that the learner proved the part dead with a meter first. Recording a 0 V reading on the part before a repair and rewarding it on the job sheet would teach the full safe isolation routine. |
| Draw review diagrams as SVG | M | Medium | The circuit questions in Smart review show text diagrams in `<pre>`, which are hard to read on phones and for screen readers. Drawing them with the same parts as the workshop makes the two look like one course. |
| More detective cases | M | Medium | There are three cases. Ideas: a lamp that stays on with its switch off, a fan wired in series with a lamp, and a loose junction. Each needs a story and a fault label in both languages, plus a board. |

## Reliability and saved progress

| Idea | Tokens | Impact | Why |
| --- | --- | --- | --- |
| Export and import progress as a file | M | Medium | Progress lives only in one browser, so clearing site data or changing devices loses it. A download and upload in the reference page would fix that and still work offline. |

## Code structure

| Idea | Tokens | Impact | Why |
| --- | --- | --- | --- |
| Move the workshop to React state | XL | High | The workshop keeps its state in shared mutable objects, listens for events on the whole document, and redraws the entire app on every tap with `flushSync`. Moving it to components with their own state would make new modes cheaper and keep taps fast as the board grows. Split it: views first, then the controller, then drag handling. |
| Move course pages from HTML strings to components | L | Medium | Lessons, cases, labs, and the reference page are template strings inserted as raw HTML through [Markup.jsx](src/Markup.jsx). Components would remove that and let React handle form state. Best done after the workshop, page by page. |
| Browser tests for workshop interactions | M | Medium | The unit tests cover logic only. Scripted browser tests for placing and moving parts, dragging and tapping wires, scrolling during a drag, prediction, replay, and reloading saved progress would catch the regressions AGENTS.md asks us to check by hand. Needs a test-only dev dependency such as Playwright. |

## Accessibility and polish

| Idea | Tokens | Impact | Why |
| --- | --- | --- | --- |
| Bigger terminal targets on phones | S | High | Terminals are 24 px across at 375 px, half the usual 44 px touch target, and a slightly-off tap on a phone misses them. An invisible larger hit area around each `.house-pin`, or snapping a tap to the nearest terminal like `houseDropPin` does for drags, would make tap-to-connect reliable. |
| Keep the sticky parts tray off the board | S | Medium | On a phone the sticky Parts & tools tray covers the top row of the floor plan after placing a part, hiding the supply and an RCD's T button until you scroll. Collapse the tray to one row while the board is in view, or scroll the placed part into the visible area. |

## Trade track

| Idea | Tokens | Impact | Why |
| --- | --- | --- | --- |
| Exam mock: timed mixed test across all trade modules | M | High | The Villanyszerelő exam has a written or interactive part of about 90 minutes. A 20-question timed mock drawn from every module, with a score breakdown by topic, would show readiness and point at weak modules. The questions are already in `questionBank` with a `module` field. |
| More questions per module, with numeric answers | M | High | Each module has three multiple-choice questions, so Smart review soon runs dry. Six to ten each, including typed calculations (Zs, voltage drop, kWh cost), would make spaced review useful. `NumberChallenge` in `src/trade/shared.jsx` already parses typed numbers. |
| Intermediate switching and staircase timers | M | High | Corridor and staircase lighting with intermediate (crossover) switches and a timer relay is standard practical-exam material. Add a crossover part to the workshop in `src/workshop/circuit.js`, plus a module. |
| Star-delta starter simulation | M | Medium | The motors module explains star-delta starting but has no lab. A timed changeover from K2 (star) to K3 (delta) with interlocks, extending `ContactorLab` in `src/trade/labs.jsx`, would cover the next control circuit learners meet. |
| Reverse (forward/reverse) motor control with interlock | M | Medium | The other classic control exercise. Teaches electrical interlocking: two contactors that must never close together. |
| Cable sizing with correction factors | M | Medium | `capacity` in `src/trade/calc.js` is one installation method. Adding grouping and ambient-temperature factors and installation methods (in insulation, in conduit, buried) would match real design tables. |
| Plan-reading game: count materials from an installation plan | M | Medium | Show a small floor plan with IEC symbols and ask for the bill of materials (sockets, switches, cable cores). Builds on the symbol set in `src/trade/games.jsx`. |
| Daily goal and weekly XP chart on the hub | S | Medium | The hub shows XP and a streak but no daily target. A small "today" goal and a 7-day bar chart from `state.trade.days` would make the streak feel rewarding. Needs XP per day, not just practice days. |
| Earthing system lab: RCD trip-time measurement | S | Medium | The loop lab says TT needs an RCD but never measures one. Add a simulated RCD tester (½×, 1×, 5× IΔn) with the expected no-trip, ≤300 ms and ≤40 ms results. |
| Single-phase power with power factor | S | Medium | The track uses P = U × I throughout. Motors and LED drivers have a power factor; a small lab with P, Q, S and cos φ would bridge to three-phase power P = √3 × U × I × cos φ. |
| Hungarian regulations overview | S | Medium | Short reference module on who may do what (MEKH, the network operator's rules, the 40/2017 NGM decree, MSZ HD 60364), with links. Needs careful sourcing. |
| Trade track in the skill check | S | Low | The skill check only covers the eight home lessons. A second stage for learners who pass it could place them in the trade track. |

## Done

| Idea | Commit |
| --- | --- |
| Tests for every workshop mode, circuit tracing, and review scheduling | 3e71a71 |
| Skill check with a learning map | 7bac36a |
| Distinct wire colors and numbers, routing around parts, tap a wire to highlight or remove it, and Escape that skips empty redraws | b5f212e |
| Workshop levels in Beginner, Intermediate and Pro tiers, two-way switching, a master switch, repair levels, and a Multimeter lab with volt and ohm lessons and fault hunts | 3036080 |
| Pro++ house calls with a consumer unit: circuit breakers and an RCD that trip, an insulation tester, safe isolation checks, and five fault-finding jobs | ec81aa7 |
| Hero heading read with a space, and the progress bar gets its full range | 8de0493 |
| Saved boards checked on load, unreadable progress kept in a backup key, and tests for loading progress | a35c819 |
| Redo alongside undo, with Ctrl+Z, Ctrl+Shift+Z and Ctrl+Y | 112cfef |
| Short-circuit path outlined in red on the plan and tagged in Connections | 275725f |
| RCD test button that trips it on purpose and explains testing every few months | 9db6e0a |
| Smart review questions on two-way and master switches, OL and 0 Ω readings, and the RCD test | 3271f74 |
| Test that inline `say()` and `pair()` texts have a Hungarian translation | b58550d |
| Trade track: nine interactive modules (mains AC, three-phase, core colours, symbols, cable sizing, breaker curves, earthing and fault loops, safe isolation and test order, contactor control), XP, levels, streaks and a 60-second speed drill | a39563e |
