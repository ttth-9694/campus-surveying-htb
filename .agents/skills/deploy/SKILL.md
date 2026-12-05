---
name: deploy
description: >-
  Use this skill when the user types /deploy or asks to verify, commit, and push updates to GitHub (origin main) for automatic Vercel deployment.
---

# Deploy to GitHub & Vercel (`/deploy`)

Execute all 4 steps below strictly in sequence before pushing any changes to GitHub.

> **Environment & Safety Rules:**
> - **Windows PowerShell 5.1:** Do not use `&&` or `||` command chaining; use `;` and check `$LASTEXITCODE` / exit codes.
> - Use `.cmd` wrappers (`npx.cmd`, `npm.cmd`) for Node/npm commands.
> - **Never** skip Step 1 pre-flight checks, **never** force-push (`--force`), **never** commit secret files, **never** modify `next.config.ts` to work around sandbox errors, and **never** stop a running dev server or delete `.next\dev\lock`.

---

## Step 1: Pre-flight Check (Windows `npm.cmd` / `npx.cmd`)

Run these three verification commands in order:

1. `npx.cmd tsc --noEmit`
2. `npm.cmd run lint`
3. `npm.cmd run build`
   - Always try `npm.cmd run build` in standard sandbox mode first.
   - If Turbopack fails in the sandbox with a loopback error (`connect EACCES 127.0.0.1:<port>` while evaluating `@tailwindcss/turbopack`), clear only the cached failure (`if (Test-Path .next\cache) { Remove-Item -Recurse -Force .next\cache }` — never delete `.next\dev\lock`), then re-run `npm.cmd run build` with `BypassSandbox: true` using the exact same `toolSummary`.

**Stop Rule:** If any of the three commands exits with a non-zero exit code (other than retrying the known sandbox loopback `EACCES` on `next build`), **stop immediately**, report the failing command and exact errors clearly to the user, and **do not commit or push** to GitHub.

---

## Step 2: Git & Security Check

1. Run `git status` (and `git status --porcelain`):
   - If the working tree is clean (`nothing to commit`), inform the user concisely and **stop**.
2. **Secret File Audit:** Inspect all modified and untracked file paths shown by `git status`:
   - Confirm that **`.env.local`**, `.env`, `.env.*.local`, `*.pem`, `*.key`, `*secret*`, `*credential*`, and `serviceAccount*.json` are **not** present in pending changes (`.env.local.example` containing only placeholders is permitted).
   - If any secret/sensitive file is found in pending changes, **stop immediately**, warn the user, and do not stage or push.
3. **Branch & Remote Check:** Run `git branch --show-current; git remote -v`:
   - Confirm `origin` is configured and the current branch is `main`.
   - If the branch is not `main` (e.g. `master`) or `origin` is missing, **stop and inform the user** with exact setup commands (e.g. `git branch -M main`, `git remote add origin <github-repo-url>`).

---

## Step 3: Auto Commit & Push to GitHub

1. Run `git diff --stat` (plus review untracked files from `git status --short`) to summarize the changes and craft a concise, meaningful commit message (for example: `update: refresh daylight palette and login school logo` or `feat: ...` / `fix: ...`).
2. Execute sequentially:
   1. `git add .`
   2. Verify staged files before committing (`git diff --cached --name-only`): double-check that `.env.local` and any secret files were **not** staged. If any sensitive file is staged, run `git reset HEAD <file>` and **stop immediately**.
   3. `git commit -m "<commit-message>"`
   4. `git push origin main`
      - Run `git push origin main` in the sandbox first; if the sandbox blocks network access, retry `git push origin main` by itself with `BypassSandbox: true` and the identical `toolSummary`.
      - If push fails, report the error and stop.

---

## Step 4: Report Results

1. Run `git show --stat --oneline -1` (or `git rev-parse --short HEAD`) to retrieve the latest commit hash and updated file count.
2. Output a concise summary containing:
   - **Latest commit hash** and **commit message**
   - **Number of updated files** (with a brief overview of what changed)
   - Confirmation that updates were pushed to **`origin/main`** successfully so **Vercel** will automatically rebuild and redeploy in about 1 minute.
