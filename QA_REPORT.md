# TempoLab QA Report — Critical Issues

## 🔴 Critical — Must fix first

### #1: Registration and login are completely broken (500 errors)
**File:** `src/lib/auth.ts` (and `src/server/actions/auth-actions.ts`)
**Issue:** `createSession()` calls `cookies()` after an `await`, which loses Next.js request async scope → throws `cookies() was called outside a request scope`
**Same issue in:** `destroySession()` (logout)
**Impact:** `/register` and `/login` both return 500 — no user can create an account or sign in, so every authenticated feature is unreachable

### #2: Users without a profile row are permanently locked out
**File:** `src/lib/auth.ts`
**Issue:** `getCurrentUser()` inner-joins `profiles`; if no profile exists, it returns `null` even with valid credentials

## 🟠 High severity

### #3: PGN import "Validate & preview" / "Import games" buttons may not respond to clicks
**Needs verification after auth is fixed**

### #4: `deleteGameAction` doesn't verify the game existed
**Issue:** Always redirects with false success even if the game ID doesn't exist or doesn't belong to the user

### #5: Weak date validation — impossible dates like `2026-13-45` can slip through

## 🟡 Medium severity / data integrity

### #6: Sample games flow into dashboard stats and weakness detection
**Issue:** Contradicts README promise that sample games are never mixed into "your play" claims

### #7: Games with "Unknown opening" are silently excluded from opening statistics

## 🔐 Security

### #8: Test account `austin@tempolab.test` / `tempo-lab-2026` exists in the DB
**Issue:** README says to delete/change before exposing the app

### #9: Rate limiting is in-memory only (resets on restart)

### #10: Session cookie `secure` flag only set in production

## 🛠 Code quality

### #11: `next.config.ts` webpack cross-drive workaround is undocumented in code

### #12: Zero automated tests exist (unit, integration, or E2E)

## What's still running
There's a background `npm run dev` process still active — the dev server.

---

**Recommended next step:** Bug #1 blocks everything else. Fix that first, then re-run the full authenticated test matrix.
