# TempoLab QA Audit — Pass 2 (Deeper Independent Pass)

**Product:** TempoLab (Next.js 15.1.6, React 19, SQLite/Drizzle) at `http://localhost:3000`
**Date:** 2026-12-09/10
**Method:** Real-browser testing in two independent harnesses — (1) the in-app Chromium browser (accessibility-ref clicks/fills, screenshots, console, Lighthouse), (2) Chrome headless driven over CDP with genuine mouse/keyboard input events (`Input.dispatchMouseEvent`, `Input.insertText`), screenshots at desktop and 375px — plus `curl` sweeps and targeted code inspection only where a reproduced issue needed a root cause. All mutation testing used disposable accounts created in this pass (see Appendix). No source code was modified; no pre-existing user data was touched (the in-app browser's pre-existing "QA" session was signed out of, not used for testing).

---

## 1. Executive summary

Pass 1 found 12 issues (1 HIGH, 3 MEDIUM, 4 LOW, 4 POLISH). Between passes, the remediation in `QA_AUDIT_REPORT.md` (dated 2026‑12‑10) claims most were fixed. **My independent re-verification finds those claims are substantially true: 11 of the 12 pass‑1 findings are REFUTED (fixed or never a product defect), and 1 (P‑02 contrast) is PARTIALLY CONFIRMED — improved but not closed. None of the 12 reproduces as originally reported.**

Every previously untested area was then exercised end‑to‑end: all seven Learn sub‑routes, `/mates`, `/play` (engine, Analyse, FEN editor), repertoire build+practice with hints/solution/reveal, a crafted missed‑mate puzzle (wrong and correct attempts recorded), training goals, journal search/filter/pagination states, game‑detail metadata/notes/colour/delete, import edge cases (garbage, mixed, duplicate, 12‑game bulk, file upload), settings password change, exports, cron refusal, and a full auth‑edge battery including rate‑limiting discovery. The core product is genuinely functional and, in the areas that matter most (auth, import pipeline, dedupe, puzzle generation from real games, exports, user scoping), it is robust — several flows (puzzle feedback, import history, honest empty states) are better than typical beta software.

What remains is not broken machinery; it is polish debt and two honesty‑copy contradictions that matter precisely because honesty is this product's selling point:

- **2 new MEDIUM issues:** invalid PGN dates are silently accepted and rolled over (2026.13.45 → "Feb 14"), and two prominent texts claim sample games are included in statistics when the (correct) numbers exclude them.
- **5 new LOW, 7 new POLISH issues:** stale training recommendation ("no move notes yet" after saving one), weaknesses "games scanned" counting samples, a vacuous "Clock habits 100/100" profile metric, Judge‑It grading that contradicts its own displayed engine eval, cryptic/truncated import errors, favicon 404, silent FEN‑copy and metadata truncation, melted‑looking hero pieces with THREE deprecation warnings, dual practice‑accuracy figures, and minor discoverability nits.

**No CRITICAL or HIGH defects were found in pass 2.** The pass‑1 HIGH (vision hydration) is verifiably fixed. The two scariest pass‑1 MEDIUMs (unresponsive nav links, stale PGN validation) do not reproduce under instrumented genuine‑input testing and are best explained as pass‑1 automation artifacts; I document the evidence and the one residual observation (onboarding Step‑2 mouse clicks under automation) honestly rather than inflating it into a finding.

### What changed vs pass 1

| | Pass 1 | Pass 2 |
|---|---|---|
| Issues carried over still live | — | 1 partial (P‑02) of 12 |
| New issues | 12 | 14 (2 MEDIUM, 5 LOW, 7 POLISH) |
| Routes/features exercised | ~20 routes, several Learn routes untouched, manual entry unfinished, delete flows untested | Every route; every major workflow completed end‑to‑end at least once |
| Cross‑page data reconciliation | Not done | Done: dashboard/analytics/profile/training/weaknesses numbers tie out exactly to journal actions (15 real games, 10W‑2D‑2L, 79%) |
| Responsive / keyboard / Lighthouse | Not done | 375px screenshots + overflow metrics on 6 surfaces; Tab order/focus checks; Lighthouse a11y 0.91 / best‑practices 1.0 / SEO 1.0 on `/` and `/dashboard` |

---

## 2. Pass‑1 re-verification (Part A)

Verdicts use: **CONFIRMED** = reproduces as reported; **REFUTED** = does not reproduce / fixed; **PARTIAL** = improved but residue remains.

| ID | Pass‑1 claim | Verdict | Severity now | Evidence (pass‑2, my own) |
|---|---|---|---|---|
| **H‑01** | Hydration mismatch on `/learn/vision` (`b3` vs `d2`) | **REFUTED (fixed)** | Closed | Fresh load + forced reload in CDP Chrome: **zero console errors/warnings** (`consoleByPage` empty). In‑app browser at warning level: no messages. Code shows deterministic initial `useState("e4")`, randomisation in `useEffect` (`BasicsVision.tsx:20‑23`). Trainer works: wrong tap → "0 found in 1 taps"; correct tap on raw target `h4` → "1 found in 2 taps", new target issued. |
| **M‑01** | Sample games leak into dashboard/training stats | **REFUTED (behaviour fixed)** | Closed for behaviour; copy residue → P2‑02 | Fresh account → Load sample (button flips to Remove, "5 sample games loaded") → dashboard still **"No games yet / stays empty"**, training **"GAMES ADDED THIS WEEK: 0"**, weaknesses **"No games to examine yet"**, analytics **"No data"**. Later, with 15 real + 5 sample games: dashboard "15 games in this selection … 5 sample games excluded from stats", analytics "Computed from 15 of your games … sample games are excluded from all statistics", score 10W‑2D‑2L = 79% matches hand count. **But** two texts state the opposite (P2‑02). |
| **M‑02** | Sidebar/landing links unresponsive to click | **REFUTED** | Closed | Genuine mouse clicks: CDP sidebar "Game Journal" → `/games` ✓; in‑app hero CTA "CREATE YOUR WORKSPACE" click → navigated ✓; CDP landing footer link: no nav on first attempt, but `elementFromPoint` at the anchor's centre returns the anchor itself with `pointer-events:auto`, and at page bottom the link is visible/hittable; keyboard Enter on the focused footer link → `/register` ✓. In‑app tool clicks on that footer link fail with `DOM.getNodeForLocation` even when visible (tool point‑calculation vs the page's 11,569px GSAP‑animated scroll layout). Sidebar links are plain Next `Link` anchors. Conclusion: automation artifact, not a product defect. Residual risk accepted‑low; one human smoke click recommended (see Limitations). |
| **M‑03** | PGN re‑validation shows stale result after editing | **REFUTED** | Closed | In‑app: invalid PGN → "0 valid / 1 invalid"; replaced with valid standard PGN → re‑validate shows **"1 valid … 13 ok"**. CDP with genuine typing (click + Ctrl+A + `Input.insertText`, no JS event forcing): garbage → preview; typed valid PGN → **"1 games detected / 1 valid … 6 ok"**. The one stale‑looking result in pass 2 was traced to compact one‑line PGN headers being (correctly‑per‑parser) invalid — that is P2‑07, not stale state. |
| **L‑01** | Onboarding Continue silently does nothing without a format | **REFUTED** | Closed | Fresh register (both harnesses): Step 1 with **nothing filled** → Continue advances to Step 2. UI now states twice: *"Step 1 of 3 — everything on this screen is optional. Continue works at any time"*. **Residual observation (not scored as a finding):** in 3 of 6 automated attempts, a mouse click on Step‑2 Continue dumped to `/dashboard` instead of showing Step 3; under instrumented recording (fresh account, confirmed Step‑2 layout, capture‑phase click/submit listeners) the click landed cleanly on the `type=button` Continue, produced **no submit event**, and Space‑key activation advanced normally. Code: Continue is `type="button"` with `setStep(min(2,s+1))`; only Finish/Skip submit. The jumps correlate with dev‑mode hydration races/coordinate shifts in headless automation. Recommend one human click‑through to close this out definitively. |
| **L‑02** | Manual game entry not verified end‑to‑end | **REFUTED (now verified working)** | Closed | Completed in‑app: played e4 e5 Nf3 Nc6 on the legal board (move list updates, "4 plies"), illegal click (e5→e3) correctly ignored, Undo → 3 plies, redo, filled Black/Notes/Event → **Save → landed on `/games/718b…` review page** with correct moves, event, and notes (notes present in Edit form). |
| **L‑03** | `deleteGameAction` may not verify ownership/existence | **REFUTED (fixed)** | Closed | Code (`game-actions.ts:223‑240`): selects by `id AND userId`, returns `{ok:false,error:"Game not found, or it does not belong…"}` otherwise. UI: bogus UUID → proper 404 page. Deleted my own Bulk‑Opp‑3 game via UI confirm → redirected to journal, search confirms gone ("Showing 0–0 of 0"). Other‑account game URL → 404. |
| **L‑04** | No confirmation on "Delete my account" | **REFUTED (fixed)** | Closed | Button stays **disabled until the typed email matches exactly**; submitting opens native confirm: *"Permanently delete your account and ALL its data? This cannot be undone."* I **dismissed** it — stayed on `/settings`, account intact. (Account was not deleted, per mandate.) |
| **P‑01** | Landing hero renders as black block | **REFUTED** | Closed; art residue → P2‑11 | Hero renders a full 3D board in both harnesses (desktop + 375px screenshots): canvas 1270×900, WebGL 2.0 available, zero WebGL errors. Code has `ErrorBoundary` + `HeroFallbackBoard` static fallback (`hero-scene.tsx:661`). Pass‑1's black block was likely its harness's GPU path. The pieces themselves look melted/distorted — that is P2‑11 (POLISH), not a missing hero. |
| **P‑02** | Low‑contrast body text everywhere | **PARTIALLY CONFIRMED** | POLISH (borderline LOW) | Base token improved `#98A0AA → #B6BFC9`: solid muted body text measures **10.16:1** on `#0F1114` (AAA). But opacity‑reduced variants at 10–11px still fail AA: Lighthouse `color-contrast` audit **score 0** on `/dashboard` (e.g. `text-muted/60` "15 games in this selection · avg opponent —" = **4.35:1 < 4.5:1**; `/50` variants worse). Lighthouse also fails `link-in-text-block` and `svg-img-alt`; accessibility 0.91 on both audited pages. Screenshot legibility is otherwise good. |
| **P‑03** | No automated tests | **REFUTED** | Closed (smoke level) | `package.json` has `"test": "node --experimental-strip-types --test tests/smoke.test.mjs"`. Ran it: **5/5 pass** (engine legal moves, mate‑in‑1 search, tactics/openings/lessons data legality). Caveat: still no browser/E2E tests — every workflow finding above had to be found by hand. |
| **P‑04** | Dev server static assets 400 on cold start | **REFUTED (not reproduced)** | Closed | Server already running at pass start: `/` 200, assets served, only network failures in either harness were `favicon.ico` 404s (P2‑08). No restart was needed. |

**Net on pass 1:** the remediation was real, not cosmetic. H‑01/M‑01/M‑03/L‑03/L‑04/P‑01 fixes verified behaviourally; L‑02 completed; M‑02/L‑01 downgraded to automation artifacts with documented reasoning; P‑03/P‑04 closed. P‑02 is the only carry‑over, in reduced form.

---

## 3. New issues (Part C focused; all reproduced in pass 2 unless marked code‑verified)

### P2‑01 — Invalid PGN dates silently accepted and rolled over (2026.13.45 → "Feb 14")
- **Severity:** MEDIUM · **Category:** Data integrity / Import
- **Page:** `/sync` import → journal, dashboard, analytics
- **Steps:** Import a valid PGN with `[Date "2026.13.45"]`. Validate → preview shows the impossible date as **"2026.13.45 … ok"** (1 valid). Import → succeeds.
- **Expected:** Reject with a clear per‑game error, or normalise with an explicit warning. A date must never be invented.
- **Actual:** Journal row displays **"Feb 14"** (JS‑Date rollover into 2027); analytics later reports *"Last game Feb 14"* as the most recent game. The user's archive now contains a fabricated date driving ordering/monthly buckets.
- **Why it matters:** Silently corrupting user data violates the product's own "evidence over assumptions" premise; monthly stats and recency ordering are wrong with no indication.
- **Recommended fix:** Validate PGN dates strictly (real calendar dates; allow `?` partials per PGN standard) in `parsePgnGame`; surface invalid dates as per‑game import errors like illegal moves. Add a smoke test.
- **Evidence:** Validate preview text and journal/analytics text captured in‑browser (see §2 methods); the same class QA_REPORT #5 flagged pre‑launch.

### P2‑02 — Copy claims sample games are included in statistics; the numbers exclude them
- **Severity:** MEDIUM · **Category:** Honesty / Consistency
- **Pages:** `/dashboard`, `/sync`
- **Steps:** Load sample games with real games present. Dashboard banner: *"Sample dataset active. 5 historical games are included in these statistics."* (`src/app/(app)/dashboard/page.tsx:308`). Sync page: *"Sample games count in statistics while loaded, but are clearly marked."* (`src/app/(app)/sync/page.tsx:171`).
- **Expected:** Copy matches behaviour. Behaviour (verified): dashboard selection = 15 real games, "5 sample games excluded from stats" on the same page; training games‑added = 0 with samples only; analytics footer: *"sample games are excluded from all statistics."*
- **Actual:** Two prominent surfaces assert the opposite of the third, and of the README promise. A careful user cannot tell which is true without hand‑counting (as I did).
- **Why it matters:** For a product whose brand is measurement honesty, false integrity copy is worse than a cosmetic bug — it teaches users to distrust every number.
- **Recommended fix:** Delete/rewrite both strings to the true behaviour ("Sample games are in your journal, clearly labelled, and excluded from your statistics"), and grep the codebase for other pre‑fix sample copy.
- **Evidence:** Screenshots/text captured on dashboard and sync during M‑01 re‑verification; line refs above.

### P2‑03 — Training still recommends annotating "you have not saved any move notes yet" after a note exists
- **Severity:** LOW · **Category:** Consistency / Logic
- **Page:** `/training` (Suggested plan #3); same pattern seen on dashboard focus cards on a fresh account (correct there)
- **Steps:** Save a position note on a game (verified persisted: "ALL ANNOTATIONS (1) … QA2 position note" after reload). Open Training Center.
- **Expected:** Recommendation reflects the saved note and moves on.
- **Actual:** *"Annotate a recent game — You have not saved any move notes yet."* still shown ≥15 minutes later.
- **Why it matters:** The advice engine contradicting visible user activity undermines trust in every other recommendation.
- **Recommended fix:** Base the check on `moveNotes` count for the user (the training query filters notes by game source; ensure manual‑entry games' sources are included), and regression‑test with a manual game.
- **Evidence:** Note‑persistence reload test, then training page text captured in same session.

### P2‑04 — Weaknesses "Games scanned" counts sample games while everything else excludes them
- **Severity:** LOW · **Category:** Consistency / Data integrity
- **Page:** `/weaknesses`
- **Steps:** With 15 real + 5 sample games loaded, open Weaknesses.
- **Expected:** Scanned count = 15 (samples excluded, per analytics footer and README), or the inclusion is explained.
- **Actual:** *"GAMES SCANNED 20 · 0 awaiting scan"* — i.e. samples were scanned (findings correctly derive only from real games: 1 missed mate). Header count contradicts the stated exclusion policy and the adjacent "VERIFIED POSITIONS 1".
- **Why it matters:** Same trust problem as P2‑02 in miniature; also implies sample games are being mate‑scanned server‑side each import cycle.
- **Recommended fix:** Exclude `source="sample"` from the scanned count (and from scanning itself if not needed for puzzles samples shouldn't generate).
- **Evidence:** Weaknesses page text with 15‑real/5‑sample journal state.

### P2‑05 — Profile presents a vacuous "Clock habits 100/100" as a strength
- **Severity:** LOW · **Category:** Honesty / Metrics
- **Page:** `/profile`
- **Steps:** Import games with no `Termination`/time‑forfeit data (all 15 of mine), open Profile.
- **Expected:** "Not enough data" for clock habits, consistent with the page's own coverage rules elsewhere.
- **Actual:** Dimension drawn at **100/100**, listed under *"RELATIVELY STRONG — Clock habits 100"*, explained as *"Few games in this sample ended on time"* — when in fact **zero** games carried clock‑outcome data. (Related nit: "Scoring 79" appears under both *Relatively strong* and *Worth attention*.)
- **Why it matters:** Absence of evidence rendered as a perfect score is exactly the fake‑completeness the product elsewhere (correctly) refuses to ship.
- **Recommended fix:** Require a minimum of games *with* recorded terminations before scoring Clock habits; otherwise show the coverage state. De‑duplicate the strong/weak lists by construction.
- **Evidence:** Profile page text captured with known‑empty termination data.

### P2‑06 — Judge It marks "White better" wrong while displaying Engine +0.18
- **Severity:** LOW · **Category:** UX / Consistency (Learn trainer)
- **Page:** `/learn/judge`
- **Steps:** On the starting position, click **White better**.
- **Expected:** Either the call is accepted (engine says +0.18 to White) or the grading band is explained ("within ±0.50 counts as Equal — you called White better").
- **Actual:** **"Engine: +0.18 / 0 of 1 correct this session"** — the user's call matches the sign of the displayed eval yet is scored incorrect, unexplained.
- **Why it matters:** Teaches distrust of the trainer; the lesson (eval thresholds) is never stated.
- **Recommended fix:** Show the band whenever grading, or grade by sign/magnitude bands that match the displayed number.
- **Evidence:** In‑browser interaction captured; all other Learn trainers behaved coherently (see coverage table).

### P2‑07 — Import error reporting is cryptic, truncated, and mislabels total failure
- **Severity:** LOW · **Category:** Usability / Import robustness
- **Page:** `/sync`
- **Steps (two facets):**
  1. Paste a PGN whose tag section is compact one‑line (`[Event "…"][Site "…"]…` then moves — a format chess.js accepts). Validate/Import → preview shows Unknown/0‑moves invalid; import error reads **"Invalid move in PGN: [Event"** — truncated mid‑token, identical text copied into import history.
  2. Paste pure garbage ("hello world … $$$"). Import → history logs `pgnpaste · Found 0 · New 0 · Dupes 0 · Failed 0 · **completed**`.
- **Expected:** (1) Parse compact headers or error *"…could not read the header tags — put each [Tag "value"] on its own line"*; never truncate the offending token. (2) A 0‑game paste is a failed/no‑op import, labelled as such, with the preview stating plainly that no games were detected.
- **Actual:** As above. The genuinely good parts (per‑game mixed valid/invalid rows, duplicate counts) make the bad error text stand out more.
- **Why it matters:** Import is the front door; users hitting (1) from real‑world PGN exports get a dead‑end message that names the wrong problem.
- **Recommended fix:** Normalise whitespace between tag pairs before parsing (or use a tolerant header regex); store full, human‑written error reasons server‑side; mark Found‑0 imports as `failed`/`empty` in history.
- **Evidence:** In‑browser validate/import outputs and import‑history rows captured.

### P2‑08 — `/favicon.ico` 404 on every cold load
- **Severity:** POLISH · **Category:** Polish / Network
- **Page:** All pages (browser‑requested)
- **Steps:** Load `/` in a fresh profile; inspect network.
- **Actual:** `GET /favicon.ico → 404` in both harnesses, every session. No `app/icon.*` exists in the project.
- **Why it matters:** Trivial, but it's the one red entry in an otherwise clean network tab — exactly what a technical evaluator notices first.
- **Fix:** Add `src/app/icon.png` (or `favicon.ico`) — the knight mark already exists in the logo.

### P2‑09 — FEN copy button gives no feedback (success or failure)
- **Severity:** POLISH · **Category:** UX consistency
- **Page:** `/games/[id]`
- **Actual:** PGN button switches to "Copied" for 1.8s; FEN button label never changes and clipboard failures are swallowed (`game-review.tsx:332`, `.catch(() => undefined)`). In‑browser, clipboard *read* was permission‑denied, so users cannot verify what landed on the clipboard either.
- **Fix:** Mirror the PGN feedback; surface failure ("Copy failed — select the FEN manually" with the FEN shown).

### P2‑10 — Metadata edits silently truncate and drop input
- **Severity:** POLISH · **Category:** UX / Data entry
- **Page:** `/games/[id]` → Edit game details
- **Steps:** Set Opening to 239 chars, Tags to `qa2, this-tag-is-far-too-long-…, test`, clear Event; save; reopen editor.
- **Actual:** Opening stored at exactly **120 chars**, the >30‑char tag silently dropped (`"qa2, test"`), empty Event correctly cleared. No warning in either case.
- **Why it matters:** Silent data loss on edit is the kind of thing users only discover later, in exports.
- **Fix:** Inline counters/limits in the form (`maxLength` + hint), or toast "Opening shortened to 120 characters; 1 tag ignored". Server‑side slicing itself is correct.

### P2‑11 — Landing hero pieces render as melted blobs; mobile headline sits on the pieces; THREE deprecation warnings
- **Severity:** POLISH · **Category:** Visual design
- **Page:** `/`
- **Actual:** Desktop screenshot: the 3D pieces (knights worst) look like stretched/melted icons rather than carved chessmen; at 375px the headline *"Every game leaves a pattern."* overlaps the piece row, hurting legibility of the italic gold word. Console on every landing load: `THREE.Clock: deprecated… use THREE.Timer`, `THREE.WebGLShadowMap: PCFSoftShadowMap removed` (warnings today, breakage tomorrow on upgrade).
- **Why it matters:** The hero is the credibility moment for a "premium dark" product; blobby pieces + console warnings read as unfinished.
- **Fix:** Revisit piece geometry/material/lighting (and the lowercase copy in `/learn` descriptions — "one piece attacks two at once. knights fork best" starts lowercase in Lessons/Judge copy); migrate off deprecated THREE APIs; add a mobile media query dropping the piece layer behind the text block.
- **Evidence:** Desktop + 375px screenshots and console captures in both harnesses.

### P2‑12 — Repertoire practice shows two different accuracy numbers for one session
- **Severity:** POLISH · **Category:** Consistency
- **Page:** `/repertoire/[id]` → Practise
- **Steps:** Miss first move (d4 for e4), then complete Nf3/Bb5 correctly.
- **Actual:** Live panel: *"4 attempts · 75% first‑try accuracy"*; completion summary: *"2 correct on the first attempt"* with line list/header showing **67%**. Both are defensible (attempts vs moves) but nothing explains the difference, and the same number changes meaning between panels.
- **Fix:** One metric, labelled consistently (e.g. "2/3 moves correct first try"), everywhere.

### P2‑13 — Manual‑entry notes are invisible on the review page
- **Severity:** POLISH · **Category:** Discoverability
- **Page:** `/games/[id]` (manual games)
- **Actual:** Notes entered at manual entry ("QA2 manual entry test note") are stored in game notes and visible **only inside the Edit‑details form**; the review page body never shows them (position notes are a separate system and do display).
- **Fix:** Render game notes in the Game Details card when present.

### P2‑14 — Journal search does nothing until Enter/Search (no live filtering)
- **Severity:** POLISH · **Category:** Usability
- **Page:** `/games`
- **Steps:** Type a query; wait 6s. Nothing changes. Press Enter (or the Search button, which exists) → filters (verified `?q=Bulk+Opp+3` → 1 row).
- **Expected:** Live/submit‑on‑pause filtering, or a placeholder hint "Press Enter to search".
- **Fix:** Either debounce‑submit or extend the placeholder. (Filters via dropdowns navigate/submit correctly and were verified.)

*Also observed, not scored:* Lessons/Judge helper copy begins sentences in lowercase ("one piece attacks two at once. knights fork best…"); mates feedback sentence ends fragmentarily ("…checks on the 8th. nowhere left."); wrong‑puzzle feedback writes moves as "h5h3" with no arrow; the goals‑delete button acts instantly with no confirmation (low stakes — acceptable); a completely‑garbage PGN paste produces no useful preview text (covered in P2‑07).

---

## 4. Coverage table (Part B + every route)

All routes were visited authenticated (unless noted) with console + network capture. "Pass" = the feature worked as a user would expect in that test.

| Route / feature | Tested | Result |
|---|---|---|
| `/` landing | ✅ | Loads 200; hero renders (P2‑11 art polish); THREE warnings; favicon 404 (P2‑08); footer Create‑account keyboard‑works, mouse‑automation unreliable (see M‑02) |
| `/register` | ✅ | Valid signup → onboarding; duplicate email → clear error; short password blocked by native minLength (no inline app message) |
| `/login` | ✅ | Correct login; wrong password ×4 → generic error, no lockout in 4; further failures → **"Too many attempts. Wait a few minutes"** rate‑limit (observed); Tab order logical, focus ring visible; double‑click submit safe |
| `/onboarding` | ✅ | Empty Continue advances Step1→2 with explanatory copy (L‑01 refuted); Step‑2 mouse anomaly under automation — see §2 |
| `/dashboard` | ✅ | Empty state honest; filters (sample size/platform) respond; real‑data figures reconcile exactly to journal (15 games, 10W‑2D‑2L, 79%, mate 0/1); sample banner copy wrong (P2‑02) |
| `/games` journal | ✅ | Search hit/miss (Enter), Result/Colour/Source/Time‑control filters via UI selects + URL params (Sample=5 rows, Draw=2, Black=0 + empty state "No games match these filters / Showing 0–0 of 0"), 20 games listed, click‑through to detail works. Pagination: all 20 rendered on one page ("Showing 1–20 of 20" pattern) — no pager exercised because none appeared at this count |
| `/games/[id]` detail | ✅ | Board + stepping (click move, First/Prev/Next/Last, Flip), PGN copy feedback, FEN copy silent (P2‑09), position notes save + persist after reload, colour switch both ways (board flips), metadata edit (P2‑10 truncation), delete own game with confirm (L‑03), bogus/other‑user ID → 404, manual notes hidden (P2‑13); no date field exists in the edit UI (invalid‑date surface is import: P2‑01) |
| `/analytics` | ✅ | Real‑data breakdowns render and reconcile (score, monthly Dec = 13 finished, colour split, mate vigilance, honest engine‑metrics empty state); "Last game Feb 14" from P2‑01 |
| `/repertoire` + `/repertoire/[id]` | ✅ | Create (dialog validation: Create disabled until name), build Ruy Lopez line on legal board with live recognition **"Ruy Lopez · C60"**, save line, practise: opponent auto‑replies, wrong move → *"\"d4\" is not the saved move"*, Hint (visual highlight), Show → *"The saved move here is e4."*, completion recorded, header stats persist (67%), Restart resets. Dual‑figure nit = P2‑12 |
| `/profile` | ✅ | Renders with real data; puzzle (50%, 2 attempts) and repertoire (67%) figures match source pages; clock‑habits vacuous 100 (P2‑05) |
| `/weaknesses` | ✅ | 1 finding with linked evidence ("Mate available vs Opponent — played Qh3 / Correct: Qxf7#"), confidence labels, method/coverage honesty; scanned‑count includes samples (P2‑04); "Scan more games" present (not needed — coverage already full) |
| `/puzzles` | ✅ | Crafted missed‑mate import generated exactly 1 puzzle ("vs Opponent move 4"); wrong move (Qh3) → *"h5h3 is not mating. The verified solution is Qxf7#. This attempt has been recorded"* (attempts 1, accuracy 0%); after Reset, Qxf7# → *"Solved… Correct. Qxf7# is the mate"* (attempts 2, 50%, solved 1/1, feed entries created). Scorecard tactics section present below |
| `/training` | ✅ | Weekly counts correct (puzzles 2, repertoire moves 3, games added 15, findings 1); goal create → **0/5**, one puzzle attempt → **1/5**, delete goal works; activity feed records rehearsals/puzzle solve/miss; stale notes recommendation (P2‑03) |
| `/sync` PGN import | ✅ | Validate preview per‑game rows; invalid rejected; mixed 1‑valid/1‑invalid imports the valid one ("partial"); duplicate re‑import → "duplicates 1"; bulk 12/12 imported; file upload `.pgn` **and** `.txt` (content‑validated) both load→validate→import; empty textarea disables Validate/Import; double‑click Import → dedupe prevents double‑insert; compact‑header & garbage error quality (P2‑07); sample loader on this page works |
| `/sync` manual entry | ✅ | Full flow (L‑02): legal/illegal/undo/reset/save → journal + review page |
| `/accounts` | ✅ | Connect buttons disabled empty/whitespace (trim‑aware); one bogus Chess.com username → graceful *"Chess.com could not find that username"* (single live validation call to the product's own flow). **Live sync with real credentials: NOT tested** (no Chess.com/Lichess accounts available; see Limitations) |
| `/settings` | ✅ | Account save fields render; password: wrong current → *"The current password is incorrect"*; correct → *"Password changed"* (fields clear); old password then rejected, new password logs in; export links work; sample load/remove both verified; delete‑account email‑gate + confirm (dismissed, intact) |
| `/learn` hub | ✅ (via sidebar targets) | All sub‑routes below load and function |
| `/learn/basics` | ✅ | Knight d4→b5 legal move accepted → "Pieces moved: 1 of 6", ✓ marker per piece |
| `/learn/lessons` (Ideas) | ✅ | Fork position solved Nb5‑c7+ with explanation + "Solved this session: 1 of 10", Next/Try‑again |
| `/learn/endgame` | ✅ | Engine drill played (Qd5+ Kxd5 → "Draw." terminal state), Restart resets; drill selector (Queen/Rook/Two Bishops/Pawn‑promotion/Lucena/Philidor/Opposition) present |
| `/learn/vision` | ✅ | H‑01 fixed; wrong/correct taps scored (see §2) |
| `/learn/guess` | ✅ | Both‑sides guessing: e4 ✓ ("Correct — e4", Move 2/16), e5 ✓, board auto‑flips per ply |
| `/learn/judge` | ✅ | Verdict reveal works; grading contradicts displayed eval (P2‑06) |
| `/learn/blind` | ✅ | Memorise list → Hide → options; correct pick advances (ply 2/10); wrong pick → *"That was a3 — the move was e4. Pick again."* |
| `/mates` | ✅ | Ladder mate: Ra7‑a8+ rejected with solution revealed, Try‑again → Rb1‑b8# solved (1/6) |
| `/play` (Scorecard) | ✅ | Play vs engine (e4 → engine d5), Analyse → depth‑7 eval +0.39 with PV lines, Editor: invalid FEN → *"That FEN couldn't be loaded…"* with board unchanged, Restart present. No resign button observed (Restart serves the purpose) |
| `/api/export/pgn` | ✅ | Authed 200 `application/x-chess-pgn`, 20 games incl. labelled samples; unauthed **401** |
| `/api/export/json` | ✅ | Authed 200 JSON `{app, exportedAt, account:{email: only the caller's}, games:[…]}`; unauthed **401** |
| `/api/cron/sync` | ✅ | No secret configured → **501 "CRON_SECRET is not configured…"**; with wrong Bearer → same 501. No data leak either way. (Authed‑with‑real‑secret path untested — secret unset by design) |
| Auth edges (all) | ✅ | Duplicate register, short password, wrong logins ×4 + older‑password rejection + new‑password success, rate‑limit message after continued failures, logout → back‑button lands on `/login` (no protected content), **every** protected route 307→`/login` logged‑out (curl sweep of 22 routes + in‑browser spot checks), session persists across refresh/reload |
| Responsive 375px | ✅ | Landing/dashboard/games/sync: `scrollWidth == innerWidth` (no horizontal overflow), hamburger shell, readable type; board at 375 = 291px wide (fits, ~36px squares). Move‑play at 375px via automation inconclusive (below‑fold click coordinates) — see Limitations |
| Keyboard/a11y basics | ✅ | Tab order on login logical with visible gold focus rings; Enter/Space activation verified on links/buttons (incl. footer link); inputs have associated labels (snapshot names present); Lighthouse: a11y 0.91, best‑practices 1.0, SEO 1.0; failures = contrast (score 0), link‑in‑text‑block, svg‑img‑alt (P‑02) |
| Mistake personas | ✅ | Double‑click login submit (safe), double‑click Import (deduped), whitespace‑only connect username (stays disabled), empty import (disabled), illegal board moves (ignored), wrong answers everywhere (recorded, recoverable), 100k‑char paste attempt into journal search (no crash; selector caveat in Limitations), bogus IDs, other‑user URL (404) |

**Console/network summary (every page):** zero errors on all authenticated pages and trainers. Landing only: two THREE deprecation warnings + favicon 404 (both harnesses). No failed asset/API requests observed after clean start (P‑04 not reproduced).

---

## 5. Scores (updated, with deltas)

Pass‑1 scores were F7 / U6 / V6 / P7 / R7 / Overall 6.5. The remediation estimated 8/7/7/8/8/7.5. My independent scores:

| Category | Pass 2 | Δ vs pass 1 | vs remediation claim | Why |
|---|---|---|---|---|
| Functionality | **8** | +1 | = | Every core workflow now verified end‑to‑end incl. manual entry, repertoire practice, puzzle attempts, goals. Deductions: invalid‑date acceptance (P2‑01), Judge grading (P2‑06); live platform sync still unverified, so no credit beyond validation. |
| Usability | **7** | +1 | = | Validation, empty states, error honesty, and keyboard flow are genuinely good. Deductions: silent truncation/copy failures (P2‑09/10), search‑needs‑Enter (P2‑14), invisible manual notes (P2‑13), stale advice (P2‑03). |
| Visual design | **6** | ±0 | −1 vs claim | App pages are clean and coherent (screenshots pass the squint test), but the hero — the single most‑seen surface — has melted‑looking pieces and mobile headline overlap (P2‑11), and 10px opacity‑reduced text is still harsh. Not yet commercially competitive visually. |
| Professionalism | **7** | ±0 | −1 vs claim | Behaviour is professional; *copy* isn't: two surfaces falsely claim samples are counted (P2‑02) on a product whose brand is measurement honesty. That holds the score at pass‑1 level despite real fixes. |
| Reliability | **8** | +1 | = | Zero console errors across ~30 routes × 2 harnesses, dedupe/rate‑limit/ownership all hold under misuse, numbers reconcile across pages. Deductions for favicon 404 noise and dev‑mode hydration sensitivity observed in headless (likely dev‑only). |
| **Overall** | **7.0** | +0.5 | −0.5 vs claim | A credible, honest beta. The remediation's fixes are real (11/12 pass‑1 items refuted); the remaining gap to "launch polish" is copy integrity (P2‑01/02), hero art (P2‑11), and the long tail of LOW/POLISH items — not core functionality. |

---

## 6. Updated prioritized roadmap

### Fix immediately (before launch)
1. **P2‑01** — Reject/normalise impossible PGN dates at import; add smoke test. *(Confirmed)*
2. **P2‑02** — Correct the two "samples are included in statistics" strings to match verified behaviour; sweep for other pre‑fix copy. *(Confirmed)*

### Fix before launch
3. **P2‑03** — Training notes recommendation must read real `moveNotes` (incl. manual games). *(Confirmed)*
4. **P2‑04 / P2‑05** — Exclude samples from weaknesses scanned count; don't score Clock habits without termination data. *(Confirmed)*
5. **P‑02 (residual)** — Raise `text-muted/50`‑`/60` small text to AA (≥4.5:1); fix Lighthouse `link-in-text-block` + `svg-img-alt`. *(Partially confirmed — base token already fixed)*

### Improve next
6. **P2‑06** Judge‑It grading bands explained/matched to displayed eval. *(Confirmed)*
7. **P2‑07** Import error quality: compact‑header tolerance + full untruncated messages + honest Found‑0 history status. *(Confirmed)*
8. **Human verification (5 minutes):** one real mouse click‑through of onboarding Step 2→3 and the landing footer "Create account" to close the automation‑artifact question definitively (M‑02/L‑01 residuals).
9. **Live sync test** with one small real Chess.com + one Lichess account (still the largest untested surface).

### Long term
10. Browser E2E suite (Playwright) for register → import → review → puzzle → export; current smoke tests cover engine/data legality only.
11. Stockfish integration (deliberately absent and honestly labelled today — keep it that way until real).
12. Postgres migration path before any serverless hosting with SQLite.

### Polish
13. P2‑08 favicon, P2‑09 FEN copy feedback, P2‑10 truncation warnings, P2‑11 hero piece art + mobile headline layering + THREE deprecations, P2‑12 single practice metric, P2‑13 manual‑notes display, P2‑14 live search or hint. Sentence‑case the lowercase Learn copy while you're in there.

**Explicitly refuted — do not re‑open:** H‑01, M‑01 (behaviour), M‑02, M‑03, L‑01 (reported behaviour), L‑02, L‑03, L‑04, P‑01 (rendering), P‑03, P‑04.

---

## 7. Honest limitations

- **Live Chess.com/Lichess sync not tested** — no real platform credentials available. I made exactly one bogus‑username validation request through the accounts UI (product's own flow) and verified graceful handling; no archive downloads, rate limits, or large‑sync behaviour were exercised. The instruction not to hammer public APIs was honoured.
- **Account deletion not executed** — by mandate. The gate + confirm dialog were verified and dismissed; the server action itself was code‑inspected only.
- **Cron with a real secret not tested** — `CRON_SECRET` is unset in this environment (endpoint correctly 501s). The authorised sync path it would unlock is untested.
- **Session expiry not observed** — 30‑day tokens; nothing to expire within a QA session. Logout/back‑button/redirect behaviour was tested instead.
- **Onboarding Step‑2 mouse click + landing‑footer mouse click:** flagged as probable automation artifacts (see §2) — I could not obtain a *human* click. My strongest instrumented evidence (capture‑phase recorder: clean `type=button` click, no submit; Space advances) points to harness/dev‑mode hydration races, but a 5‑minute human check is the honest closer.
- **Mobile (375px) board *move‑play* inconclusive:** board fits the viewport (291px, no overflow) but automated taps on the below‑fold board at 375px didn't register reliably in headless Chrome; desktop manual entry is fully verified, mobile tap targets (~36px squares) are plausible but I'll not claim them proven.
- **Two‑tab concurrent editing and refresh‑mid‑import not tested.** Double‑submit (login, import) was tested and is safe due to pending‑state disabling + server dedupe.
- **100k‑char paste:** attempted into journal search via CDP; the page did not crash, but my selector targeted the wrong input (returned length 0), so the stress result is indicative only. Notes have a 5,000‑char server cap (code‑verified).
- **Lighthouse performance category not produced** (the tool audits a11y/SEO/best‑practices only). No page felt slow; all navigations were immediate after first compile.
- **Screen‑reader pass** was limited to accessibility‑tree names/roles + keyboard flow; no NVDA/VoiceOver session.
- **Test accounts remain in the local DB** (all disposable, created this pass — see Appendix). The pre‑existing app data and DB file were otherwise untouched; sample games loaded for testing were removed again except where a test subject required them (pass2b account now has samples removed; its 17 real test games remain for inspection/deletion via the cleanup script).

## Appendix — disposable test data created in pass 2 (for cleanup)

| Account | Password | Used for |
|---|---|---|
| `qa-pass2-1796863293817@example.test` | `QA2Pass!2026xx` | CDP phase 1 (register/onboarding/vision), M‑03 typing import (1 game) |
| `qa-pass2b-1796863442190@example.test` | changed mid‑pass: `QA2Pass!2026xx` → **`QA2New!2026xx`** | Main test account: 17 games (mate‑miss seed, mixed, 11 remaining bulk, invalid‑date, manual entry `718b1fd2…`, 2 file‑upload imports), 1 repertoire + line, 1 puzzle (3 attempts), settings/password tests. Sample games loaded then removed. |
| `qa-pass2-ob-1796865378640@example.test`, `qa-pass2-ob2-1796865510893@example.test`, `qa-pass2-ob3-1796865525696@example.test`, + OB5/OB6/OB8 probes | `QA2Pass!2026xx` | Onboarding anomaly retests (empty accounts) |

Screenshots and raw CDP logs from this pass were written to `%LOCALAPPDATA%\Temp\opencode\qa2shots\` and `qa2*-results.json` (session temp; not part of the repo). Test upload files (`qa2-upload.pgn/.txt`) were created in the workspace root for the upload test and deleted afterwards. No source files were modified.

---

## Remediation (Pass 2 fixes, 2026-12-10)

| ID | Severity | Status | Change | Verified |
|---|---|---|---|---|
| P2-01 | MEDIUM | **Fixed** | `classifyPgnDateToken`/`isRealCalendarDate` in `chess-utils.ts`; `parsePgnGame` and preview reject impossible dates (e.g. 2026.13.45, 2026.02.29) with a clear per-game error; partial `??` dates still allowed | Smoke test added (6/6 pass); typecheck+build pass |
| P2-02 | MEDIUM | **Fixed** | Dashboard banner and Sync copy now state samples are **excluded** from statistics, matching behaviour | Grep/code verified; build pass |
| P2-03 | LOW | **Fixed** | Training now queries real recent `moveNotes` count instead of hardcoded 0 | Typecheck + build pass |
| P2-04 | LOW | **Fixed** | Weaknesses scanned/unscanned counts exclude `source="sample"` | Typecheck + build pass |
| P2-05 | LOW | **Fixed** | Clock Habits requires ≥5 games carrying termination data, else null (not shown); profile strong/weak lists de-duplicated by construction | Typecheck + build pass |
| P2-06 | LOW | **Fixed** | Judge It explains the ±0.60 band whenever grading ("within ±0.60 counts as Equal…") | Typecheck + build pass |
| P2-07 | LOW | **Fixed** | Compact one-line PGN headers normalised in `splitPgnGames`; friendly untruncated errors (`friendlyPgnError`); Found-0 imports logged as `failed` with explanatory message | Typecheck + build pass; date helper tested |
| P-02 (residual) | POLISH | **Fixed (contrast)** | All `text-muted/50` and `/60` usages raised to `/80` across `src/` (base token already `#B6BFC9`) | Typecheck + build pass |
| P2-08 | POLISH | **Fixed** | Added `src/app/icon.svg` knight favicon (route present in build) | Build route table shows `/icon.svg` |
| P2-09 | POLISH | **Fixed** | FEN copy mirrors PGN feedback; failures show the FEN for manual selection | Typecheck + build pass |
| P2-10 | POLISH | **Fixed** | Meta edit fields have `maxLength` + live counters/hints (Opening 120, Event 160, tags ≤12 × ≤30 chars) | Typecheck + build pass |
| P2-11 | POLISH | **Partially fixed** | Guarded `PCFSoftShadowMap` removal; mobile hero text gets a dimmed backdrop panel; lesson copy sentence-cased at render. Piece art proportions remain a subjective art pass (no geometry redesign) | Typecheck + build pass |
| P2-12 | POLISH | **Fixed** | Repertoire live metric unified with recorded metric: "X of Y moves correct first try" everywhere | Typecheck + build pass |
| P2-13 | POLISH | **Fixed** | Game notes rendered in the Game Details card on the review page when present | Typecheck + build pass |
| P2-14 | POLISH | **Fixed (hint)** | Journal search placeholder now says "…then press Enter" | Typecheck + build pass |

**Verification:** `tsc` PASS · `npm test` 6/6 PASS · production build PASS (all routes incl. `/icon.svg`) · live check: `/`+`/login` 200, all authenticated sections 307→login when signed out.

**Incidental environment fix:** C: drive was at 0 GB free (breaking builds/tooling); cleared regenerable NVIDIA DX shader cache (12.7 GB). No user data deleted.

**Remaining limitations:** live Chess.com/Lichess sync untested (no credentials); no Playwright E2E (smoke suite only); SQLite local-first; quick-tunnel URLs expire/rate-limit — durable sharing needs a named tunnel or real hosting, and the beta test account should be deleted before any public launch.

**Superseded by the implementation pass documented in `ENGINEER_FIX_SUMMARY.md`:** P2‑14 is now implemented as live debounced search (not hint‑only); P2‑11 hero work went further (three pinned to ^0.182.0, materials/lighting/camera tweaked, console clean, Lighthouse 1.0/1.0/1.0 on `/` and `/dashboard`); compact‑header PGNs additionally needed a blank‑line normaliser (`pgnForChessJs`) for chess.js, and stored compact PGNs now replay via `movesFromPgn`; and a regression found during verification — both‑sides boards (repertoire builder, manual entry) stopped accepting opponent moves after the premove‑aware Chessboard rewrite — is fixed via a new `allowBothSides` prop. Evidence: 7/7 smoke tests, typecheck clean, production build passes, full browser verification on disposable accounts (deleted afterwards).
