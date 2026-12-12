# Follow-up prompt

Paste this into a new session to continue.

---

Continue improving Current School (this repo). Read AGENTS.md and IDEAS.md first and follow them: mobile-first, English and Hungarian for every visible text, edit `src/` and run `npm run build`, test each change (unit tests plus a 375 px phone viewport and desktop in the browser), commit each improvement separately, and keep IDEAS.md current.

Goal: take a learner from secondary-school physics to the level a trainee electrician (Hungarian Villanyszerelő, 4 0713 04 07) works from, and keep it fun and hands-on. The Trade track (`src/trade/`) has nine modules, each with two concepts, a lab, a challenge and three questions. It also has XP, levels, streaks and a speed drill. Build on it in this order, one commit each:

1. **Exam mock.** A timed 20-question test that mixes every trade module, with a score breakdown by module, a pass mark, and links back to weak modules. Missed questions go to Smart review.
2. **More questions.** Raise each trade module to 8 questions, including typed numeric answers (voltage drop, Zs, kWh cost, line voltage). Keep three options for multiple choice, since `orderedChoices` assumes three.
3. **Intermediate switching.** Add an intermediate (crossover) switch part to the workshop and a level that controls one corridor light from three places, plus a staircase timer variant.
4. **Star-delta and reversing control.** Extend the contactor lab with a forward/reverse circuit with electrical interlock, then a star-delta starter with a timer. Each gets a task checklist like the start/stop panel.
5. **RCD tester.** Add a simulated RCD test (½×, 1× and 5× IΔn) to the earthing module, with the expected results and a challenge.
6. **Power factor.** A small lab on P, Q, S and cos φ, leading to three-phase power P = √3 × U × I × cos φ.
7. **Plan-reading game.** Show an installation plan drawn with the IEC symbols in `src/trade/games.jsx` and ask for its bill of materials.
8. **Hub motivation.** A daily XP goal and a 7-day XP chart on the trade hub (store XP per day), plus badges for finishing each tier.
9. **Phone polish.** Make workshop terminals easier to hit (at least 44 px touch targets) and stop the sticky parts tray from covering the floor plan after placing a part (both in IDEAS.md).
10. **Regulations reference.** A short, well-sourced overview of Hungarian rules (40/2017 NGM decree, MSZ HD 60364, who may do what), with links.

Check facts carefully: this is safety content. Label simplified models as simplified. When everything is done and tested, push to `origin master`, which deploys to GitHub Pages, and confirm the live site loads the new build.
