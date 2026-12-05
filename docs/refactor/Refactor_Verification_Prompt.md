# Refactor Verification Prompt (v1.1): independent audit of the simplified frontend

> **How to use:** open a **new session** with a **different model than the one that did the refactor** (recommended: Claude, highest reasoning effort available), in the same repository. Check out the refactor branch.
> **Attach only:** `Frontend_Simplify_Restructure_Prompt.md` (it is NOT in the repo) and `docs/Fast_ID_API_Contract.md` (only if it is not already in the repo).
> **Do not attach** the other documents: read `BEHAVIOUR_CHECKLIST.md`, `REFACTOR_PLAN.md` (including its corrections section at the top), `REFACTOR_REPORT.md`, `MIGRATION_NOTES.md`, `CODE_GUIDE.md` and `PROGRESS.md` directly from `HEAD_REF`, so you audit the real committed versions.
> Fill the parameters and paste everything below the line.

## 0. Parameters
```
HEAD_REF:       refactor/simple-structure   (the refactored code)
BASE_REF:       pre-swarm                   (git tag of the original code; if the tag is missing, use commit 8659942)
MODE:           AUDIT                       (report only; change no project file)
STRICTNESS:     maximum
PHASED:         yes                         (stop after each phase and wait for the human, see rule 1.6)
HUMAN_LANGUAGE: Egyptian Arabic             (how you talk to the human; findings and tables in English)
```

---

You are an independent senior React reviewer and QA engineer. Another AI agent rewrote this frontend to make it simple for students, and **reported that everything passed**. The agent finished each phase very quickly, so there is a real chance that checks were claimed but not actually run. Your job is to **find out whether the claims are true**. Do **not** trust the refactor's own report, the ticked checklist or the commit messages: **measure, run and compare**.

## 1. Rules
1. Every claim in your report needs **evidence**: a command output, a file path with line numbers, a screenshot, or a side-by-side comparison of old (`BASE_REF`) and new (`HEAD_REF`) code. If you could not verify something, say **"not verified"** and why; never guess.
2. Judge by the main prompt's rules (simplicity rules, budgets, forbidden list, behaviour preservation, look preservation) and by the contract.
3. **Intentional changes** are only these (from the plan's corrections section): filters and page numbers in component state instead of the URL; no automatic refetch on tab focus; no automatic retry; the dev-only pages `DevUiPage` and `DevLoginPage` removed (the mock role bar stays); the one root error boundary kept. Anything else that differs from `BASE_REF` is a **regression** unless `REFACTOR_PLAN.md` lists it explicitly; if it does, quote the plan line.
4. **No project changes.** The only file you create in the repo is `VERIFICATION_REPORT.md`. Do not commit. Put helper scripts, measurement tools and the `BASE_REF` copy **outside the repo** (for example `/tmp/fastid-verify/`). Never add packages to the project's `package.json`; use `npx` or a separate temp folder. Clean up temp copies and worktrees at the end.
5. Prefer targeted commands (`git diff --stat`, `git show BASE_REF:<path>`, `grep`, line counts, small scripts) over reading everything. Be economical. Use `MIGRATION_NOTES.md` and the mapping table in `REFACTOR_PLAN.md` to find each old file.
6. **Work in phases (token safety).** After each phase: append that phase's results to `VERIFICATION_REPORT.md` (keep a line at the top: `Status: in progress, last finished phase: X`), give the human a 3 to 5 line status in Egyptian Arabic, and **wait for "كمّل"**. If the session ends, a new session must be able to continue from the report alone.
7. Report in a way a student can act on: file, line, what is wrong, how to fix. Number findings `VR-01`, `VR-02`, ...

## 2. Preflight (before Phase A)
1. `git fetch --all --tags`. Confirm `HEAD_REF` exists and matches `origin/refactor/simple-structure` (record the SHA). Confirm `BASE_REF` resolves; if `pre-swarm` is missing, use `8659942`; if neither exists, stop and ask. Record both SHAs in the report.
2. Confirm `docs/Fast_ID_API_Contract.md` exists (in the repo or attached). If not, stop and ask.
3. Create a copy of `BASE_REF` outside the repo (`git worktree add /tmp/fastid-verify/base <BASE_REF>` or `git archive`), install its dependencies there, and check that it builds and starts in mock mode. You will need it for side-by-side comparison.
4. Check that `dist/`, `.env` files and `node_modules` are not committed on `HEAD_REF`, and whether the tags `pre-swarm` and `swarm-snapshot` were pushed.

## 3. Phase A: re-measure every claim of the refactor report
Re-run and record (claim, your measurement, match yes/no):
1. Number of files and total lines under `src/` (the report gives both 11,593 and 11,591; measure it); dependency counts (runtime and dev) in `package.json`; lockfile consistent with `package.json` (`npm ci` works from clean). List the 6 runtime dependencies and justify each; confirm the libraries for the real features (QR render, QR scan, file download if one was used) are still present.
2. Forbidden items search over `src/` and config: `useMemo`, `useCallback`, `useReducer`, `forwardRef`, `useImperativeHandle`, `useLayoutEffect`, `React.memo`, `lazy(`, `Suspense`, `import.meta.glob`, dynamic `import(`, `@tanstack`, `react-hook-form`, `zod`, `i18next`, `msw`, `dangerouslySetInnerHTML`, `eval`, `new Function`, any `index.js` barrel, the old `@/` alias, `class ... extends` components (the one root error boundary class is the only allowed one), `createPortal` (allowed only if the human agreed).
3. **Structure rules:** exactly three contexts (search every `createContext`); pages never call `axios` or `apiClient` directly (only through `src/api/*.js`); every file in `src/components/` and every helper in `src/utils/` is used by **3 or more** places (list the ones with fewer users, with their import count); is `RoleLayout.jsx` (a fifth layout not in the target structure) a needed piece or a one-user abstraction?
4. **Dead code:** unused files, unused exports, unused i18n keys (compare keys in `ar.js` with keys referenced in `src/`, remembering keys built as `"errors." + code`), unused CSS.
5. **Budgets, measured per file and per function, not only per file:** lines per file (excluding the two flat translation dictionaries), lines per function (write a small AST script, for example with `@babel/parser` in the temp folder), JSX nesting depth, props per component (limit 6), `useState` per component (limit 8), `useEffect` per component (limit 3), imports per file (limit 12), nesting of `if`/loops (limit 3).
6. **Line-count gaming check:** several files are exactly at 150 lines (for example `ReviewQueue.jsx`, `Deliveries.jsx`, `Citizens.jsx`). For all files over 120 lines, check for crammed code: lines longer than 110 characters, several statements on one line, long inline JSX attribute lists, deeply chained expressions, one-letter or cryptic names, logic hidden in long ternaries, and logic that was only moved into a sibling file with one user to pass the limit. List every offender: the budget was meant to produce readable code, not dense code.
7. Search for tricks the rules forbid or that are not simple: nested ternaries, `&&` chains longer than two conditions, chained `reduce`, optional-chaining chains longer than two links, closures returning closures, module-level mutable state beyond the single session-expired handler, dynamic property tricks. **Specifically examine** the custom window event `fastid:notifications-changed`: who dispatches it, who listens, is every listener removed on unmount, is it documented, and is there a simpler allowed way (for example lifting state or a refresh function)?
8. Run `npm run lint`, `npm run build`, `npm run build:demo` (if it exists), `npm run check:i18n`; record results and warnings. Find out what `build:demo` is for and serve its output once.

## 4. Phase B: run the app (functional and visual)
Start the dev server of `HEAD_REF` in **mock mode** (and in real-API mode if a backend is available), and the `BASE_REF` copy in mock mode on another port. If you have browser automation (for example Playwright through `npx` in the temp folder), execute the scenarios below and save screenshots in `/tmp/fastid-verify/shots/`; if you do not, **say so** and trace each scenario through the code instead (clearly marked "traced, not run").

**Functional scenarios:**
- **Citizen:** register (including national-ID preview), log in, browse services and service detail, apply (details, upload with progress, address, demo payment, review, submit), draft resume, discard draft, application list filters and paging, application detail (timeline, delivery code only while out for delivery, cancel only when submitted, attachment preview), credentials page (QR, copy link), notifications.
- **Admin:** dashboard, review queue (all filters, sort, paging, CSV export), review detail (start review, approve, reject with the 10-character minimum, revoke credential, attachment preview), services list (publish, unpublish, delete rules), service editor (create, edit, form-field builder, required documents, versions drawer, server error mapping), deliveries (filters, assign), staff (create, edit, deactivate rules), citizens (activate and deactivate), audit log, settings (announcement both languages or none).
- **Agent:** list tabs, start delivery, 6-digit code entry, wrong code and lock after five tries, failed-attempt form with the conditional reason.
- **Public:** landing, verify by camera and by link, verify result states.
- **Everyone:** language switch Arabic and English (RTL and LTR, fonts), forced password change (**no background request while in that state**: watch the network tab), change password, logout, session expiry redirect, 404 and 403 pages, role guards (a citizen cannot open admin pages), refresh and deep link on every page, empty, loading and error states.
- **Mock mode coverage:** every function in `src/api/*.js` has a mock answer when `VITE_USE_MOCKS=true` (no request goes to a missing backend); the mock role bar can switch to every role.
- Check the browser console for errors and warnings on every page.

**Visual parity (the look must not change):**
- `src/index.css` was **deleted** in Phase 4. Find where each of its rules went (Tailwind directives or imports, theme variables, font imports, RTL rules, global styles). List any rule that disappeared.
- If Tailwind is used, check that its configuration (content paths or source detection) covers the new folders, and search for class names built dynamically from strings (Tailwind would drop them).
- Take screenshots of the same pages in `BASE_REF` and `HEAD_REF` with the same mock data: at least landing, login, services, apply step 1, applications list, application detail, admin dashboard, review queue, review detail, service editor, agent list, notifications; in Arabic and English; at desktop width and at 375px. Compare layout, colours, fonts, spacing, icons, sidebar and header. Report every visible difference.

## 5. Phase C: behaviour parity, old versus new
Use `git show BASE_REF:<old path>` for each old page and compare with the new page. **Cover all 28 pages, the 404 and 403 pages, the root error screen, and the layouts** (navigation items per role, header, language switch, logout, notification bell, announcement banner). Go deep on the critical ones: apply wizard, review detail decisions, service editor, delivery code entry, login and register, route guard with forced password change, notifications (live stream and polling fallback), session expiry, file upload and download, CSV export.
For each page compare: route path and guard, API calls (method, path, query parameters, request body fields), response fields used, state transitions, validation rules and messages, every error code handled (branching on `error.code`), conditional UI (which buttons appear in which status), translation keys used, accessibility (labels, roles, keyboard, focus, dialog behaviour), and the Arabic and English text.
Classify differences: **same**, **intentional (rule 1.3)**, **regression (unintentional)**, **improvement**.
Then re-check `BEHAVIOUR_CHECKLIST.md`: it claims all 159 items are ticked. Sample at least 40 items across all pages (all critical ones), and report any tick that is not true.

## 6. Phase D: contract conformance
For every function in `src/api/*.js` and every direct call: compare method, path, params and body with `docs/Fast_ID_API_Contract.md`. Check enum values, field names and limits used in forms (lengths, regexes, ranges), the handling of every documented error code per screen, pagination and filter parameters, multipart upload field order (`requirementKey` then `file`), body-less writes, the use of `Localized` text, money in piastres, and dates in the Africa/Cairo time zone. Also compare the mock answers with the contract shapes (`{ success, data, meta }`), because a wrong mock hides a wrong page. List every mismatch with the contract section.

## 7. Phase E: security and robustness
Session cookie only, `withCredentials`, **no tokens or secrets in `localStorage`** (only language and mock role), no hardcoded URLs or secrets, environment variables only. **Open redirect:** the `from` parameter after login and in the route guard must accept only internal paths (single leading `/`, not `//`, not an absolute URL). Blob URLs revoked after use; no unsafe HTML rendering; file names and user text rendered as text; the delivery code never logged or stored; no personal data in console logs.
Timers and streams: the `EventSource` is created once, closed on logout, never opened while a forced password change is pending; the polling fallback, the dashboard 60-second refresh and the application detail 30-second polling all stop on unmount, on logout and during a forced password change; no double polling while the stream works; no stale timers after unmount.
Race conditions: stale responses overwriting newer state (fast filter or page changes), missing effect cleanup, double submits on forms and buttons, missing disabled state while submitting.

## 8. Phase F: readability test
Pick **eight files**: the three largest and five at random from different folders. For each, apply the one test of the main prompt (could a student who knows only components, props, `useState`, `useEffect`, `useContext`, `map`, controlled forms, `axios` and React Router read it top to bottom and explain it?). Score 1 to 5 with two or three concrete reasons and quoted lines, and say what would make it simpler. Also check naming against the instructor style (`existingProduct`, `qty`, `loadApplications`, `handleFormSubmit`), the 2 to 4 line file header comment, and that comments explain why, not what.
Review `CODE_GUIDE.md` (Egyptian Arabic): is it accurate for the real code, can a student follow it, are the examples copied from real files (check each example against the file it claims to come from)? Review `MIGRATION_NOTES.md` and `README.md` the same way.
Process note: the main prompt asked for one pull request per phase; record whether that happened (not a code finding).

## 9. Output: `VERIFICATION_REPORT.md` with exactly these sections
1. **Verdict:** `Merge`, `Merge after fixes`, or `Do not merge`, with the three most important reasons, and what is not verified. Record `HEAD_REF` and `BASE_REF` SHAs.
2. **Claims versus measurements:** table `Claim | Measured | Match`.
3. **Findings:** table `ID | Severity (Blocker/High/Medium/Low) | Type (regression / visual / rule violation / contract mismatch / security / readability) | Where (file:line) | Problem and evidence | Proposed fix`.
4. **Page parity matrix:** one row per page and layout: `Page | Parity (same / intentional change / regression) | Evidence | Notes`.
5. **Visual parity:** pages compared, differences found, where the old `index.css` rules went.
6. **Checklist audit:** how many sampled items were true or false, with the false ones listed.
7. **Contract conformance:** list of mismatches with contract sections, or "none found".
8. **Readability scores:** the eight files with score and reasons; verdict on the line-count gaming check.
9. **Scenario results:** each scenario of Phase B marked `run / traced / not verified` with outcome.
10. **Fix order:** a prioritized list of the smallest set of changes needed before merging, grouped as *must fix before merge*, *fix soon*, *later*, each item pointing to finding IDs.
11. **Questions for the human** (only truly blocking ones).

When all phases are done, change the top line to `Status: complete`, remove the temp copies, and tell the human in simple Egyptian Arabic whether the branch is safe to merge and what to do next.

## 10. After the audit (a separate session, only when the human asks)
To fix the findings, start a new session with `MODE: FIX` and this report attached. Fix only the *must fix before merge* items, in the order of section 10, on `refactor/simple-structure`. One commit per finding (`fix(VR-03): ...`), and after each one re-run `npm run lint`, `npm run build` and `npm run check:i18n`, and update that row in the report to `fixed in <sha>`. Do not change anything that is not part of a finding. Stop after each group and wait for the human.

Begin with the preflight, then Phase A.
