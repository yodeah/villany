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
| Suggest the next challenge | S | Medium | After a design test passes, offer a button to the next unsolved mode, the way the home page offers the next lesson. |
| Drag a wire end to another terminal | M | Medium | Changing a connection means removing the wire and drawing a new one. With a wire highlighted, its two end rings could be dragged to a new terminal, reusing the existing pin drag code. |
| Show the short-circuit path in "Each wire" colors | S | Medium | Wire colors now show identity, so a short circuit is only reported in the supply bar and message. Outlining the wires on the shorted path in red, or offering "Show the short" that highlights them, would point straight at the problem. |
| Redo alongside undo | S | Low | Undo keeps 20 steps in `houseHistory`, but a step undone by mistake can't be restored. |

## New content

| Idea | Tokens | Impact | Why |
| --- | --- | --- | --- |
| Household cable colors | S | Medium | A third wire color option using real cable colors (brown line, blue neutral, green and yellow earth) would link the workshop to the Household circuits lesson. Needs a rule for which wires count as line or neutral, such as the side of the supply they connect to. |
| Ammeter mode for the multimeter | M | High | The meter reads volts and ohms but not current. Measuring amps means breaking the circuit and putting the meter in series, which is the step learners most often get wrong. The solver already computes each part's current. |
| Random faults for repeat hunts | M | Medium | The three multimeter hunts always hide the same fault, so they can only be solved once. Picking a random lamp, wire or switch from a seeded list each time would make them practice rather than puzzles. `meterHunts` in `src/workshop/levels.js` already takes the answer as data. |
| Review questions for the new levels | S | Medium | Smart review has no questions about two-way switches, master switches or meter readings such as OL and 0 Ω, so what the new levels teach is never revisited. |
| Skill check covers the multimeter | S | Medium | The skill check's learning map points at lessons and the workshop as a whole. It could send learners who miss measurement questions straight to the Multimeter lab. |
| Overload house call | M | High | Breakers already trip above 1.25 A, but no level uses it. A call where a new heater on the kitchen circuit trips the breaker would teach that the fix is a separate circuit, not a bigger breaker. Needs a heater part and limited rewiring in a call. |
| RCD test button | S | Medium | Real RCDs have a T button that should be pressed every few months. A test button on the RCD part that trips it on purpose would teach that habit, using `settleProtection` in `src/workshop/circuit.js`. |
| Prove dead before working | S | Medium | House calls check isolation, but not that the learner proved the part dead with a meter first. Recording a 0 V reading on the part before a repair and rewarding it on the job sheet would teach the full safe isolation routine. |
| Draw review diagrams as SVG | M | Medium | The circuit questions in Smart review show text diagrams in `<pre>`, which are hard to read on phones and for screen readers. Drawing them with the same parts as the workshop makes the two look like one course. |
| More detective cases | M | Medium | There are three cases. Ideas: a lamp that stays on with its switch off, a fan wired in series with a lamp, and a loose junction. Each needs a story and a fault label in both languages, plus a board. |

## Reliability and saved progress

| Idea | Tokens | Impact | Why |
| --- | --- | --- | --- |
| Check saved boards when loading | S | High | [state.js:18](src/state.js:18) copies the saved house without checking each board. The wire drawing now skips wires whose terminals are missing, but other workshop code still assumes every wire and part is valid. Drop invalid boards or wires and keep the rest. |
| Keep unreadable progress instead of overwriting it | XS | Medium | If saved progress fails to parse, the next save replaces it. Copy the raw text to a backup key first so it can still be recovered. |
| Export and import progress as a file | M | Medium | Progress lives only in one browser, so clearing site data or changing devices loses it. A download and upload in the reference page would fix that and still work offline. |
| Tests for loading saved progress | S | Medium | Nothing tests the load-time checks: unknown pages, invalid review queues, older saves without `evidence`, or the workshop modes list. |

## Code structure

| Idea | Tokens | Impact | Why |
| --- | --- | --- | --- |
| Move the workshop to React state | XL | High | The workshop keeps its state in shared mutable objects, listens for events on the whole document, and redraws the entire app on every tap with `flushSync`. Moving it to components with their own state would make new modes cheaper and keep taps fast as the board grows. Split it: views first, then the controller, then drag handling. |
| Move course pages from HTML strings to components | L | Medium | Lessons, cases, labs, and the reference page are template strings inserted as raw HTML through [Markup.jsx](src/Markup.jsx). Components would remove that and let React handle form state. Best done after the workshop, page by page. |
| Browser tests for workshop interactions | M | Medium | The unit tests cover logic only. Scripted browser tests for placing and moving parts, dragging and tapping wires, scrolling during a drag, prediction, replay, and reloading saved progress would catch the regressions AGENTS.md asks us to check by hand. Needs a test-only dev dependency such as Playwright. |
| Test that inline translations are complete | S | Low | Strings in `data.js` all have English and Hungarian, but about 230 inline `say()` calls aren't checked. A test that scans the source for `say()` calls with an empty or identical second string would catch missed translations. |

## Accessibility and polish

| Idea | Tokens | Impact | Why |
| --- | --- | --- | --- |
| Fix the hero heading for screen readers | XS | Low | `Electricity<br>from scratch` in [pages.js:15](src/pages.js:15) is read as "Electricityfrom scratch". Add a space before the `<br>`. |
| Give the progress bar its full range | XS | Low | Add `aria-valuemin` and `aria-valuemax` to the progress bar in [App.jsx](src/App.jsx). |

## Done

| Idea | Commit |
| --- | --- |
| Tests for every workshop mode, circuit tracing, and review scheduling | 3e71a71 |
| Skill check with a learning map | 7bac36a |
| Distinct wire colors and numbers, routing around parts, tap a wire to highlight or remove it, and Escape that skips empty redraws | b5f212e |
| Workshop levels in Beginner, Intermediate and Pro tiers, two-way switching, a master switch, repair levels, and a Multimeter lab with volt and ohm lessons and fault hunts | 3036080 |
| Pro++ house calls with a consumer unit: circuit breakers and an RCD that trip, an insulation tester, safe isolation checks, and five fault-finding jobs | ec81aa7 |
