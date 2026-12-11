# Current School

- Work mobile-first. Make the narrow portrait layout usable before refining desktop. Keep workshop controls within reach, provide tap and keyboard alternatives for dragging, and let users scroll naturally outside dedicated drag handles.
- Edit the React source in `src/` and run `npm run build` to regenerate the single self-contained `index.html`. Preserve the English and Hungarian interfaces, offline operation, and existing browser-local progress. Add both translations when changing visible text.
- Test each meaningful change before committing. For workshop changes, cover part placement and movement, wire dragging and tap-to-connect, scrolling, prediction, replay, and saved progress as relevant. Check a narrow phone viewport and desktop. Test physical touch on a phone when one is available and distinguish device testing from touch emulation and pointer tests.
- After each meaningful improvement has been tested, automatically create a local Git commit with a short descriptive message. Stage only task-related files and preserve unrelated edits. If verification or a commit is blocked, report the specific blocker. Push only when explicitly requested.
