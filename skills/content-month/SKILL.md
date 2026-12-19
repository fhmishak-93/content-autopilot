---
name: content-month
description: The monthly cycle - prepare a whole month of posts for one client, turn them into a proposal the client can review on the phone, apply their revisions by post number, and once they say OK approve everything and schedule it in Buffer. Use when asked to prepare next month's content, make or send the proposal, change post N, or when the client approves the month.
---

# Monthly content cycle

The agency takes 2-3 days to prepare the month, sends one proposal, the client replies, and the approved month goes straight into Buffer.

**Which client.** In an agency workspace (a `clients/` folder exists), work on one client folder: take it from the user's words, or list `clients/*` with their `business` names and ask. All paths below are inside that folder and every script gets `--ws clients/<slug>`. In a single-client workspace leave `--ws` out.

Month = `YYYY-MM`. Default: next month. Read `brand.md` and `autopilot.config.json` first; if `brand.md` is still mostly empty, stop and suggest `/autopilot-setup`.

## Stage 1 - Prepare (day 1-2)
1. Ask (manual run) for anything special in that month: promotions, launches, closed days, events. Write the answers into `content/ideas.md` under a `## YYYY-MM` heading. Check the local calendar yourself too (cuti umum, Ramadan/raya, merdeka, 11.11, 12.12, payday, school holidays).
2. Do `/content-plan` for the whole month: `cadence.postsPerWeek` on `cadence.days` at `cadence.time`, every week of the month, into `content/plan-YYYY-MM.md`.
3. Do `/content-create` for that plan. Every post is `status: draft` (even in auto approval mode; this cycle has its own approval). Media comes from the Drive media bank first; posts with no fitting media get a `visual:` brief.
4. Read every post once more as the client would: no repeated hooks, no invented prices or claims, the call to action from brand.md, one hard sell in five at most.

## Stage 2 - Propose (day 2-3)
1. Run `node .autopilot/proposal.mjs YYYY-MM` (plus `--ws clients/<slug>` in an agency workspace). It writes:
   - `proposals/YYYY-MM.html`: calendar + every post numbered, caption and media, made to read on a phone;
   - `proposals/YYYY-MM.txt`: a short WhatsApp message.
   It also prints which number is which file; the numbers follow date order and stay the same until a post is added or removed.
2. Give the client the proposal:
   - If the claude-artifacts tools are available: publish `proposals/YYYY-MM.html` as a private artifact titled `Cadangan konten <business> <Bulan YYYY>` (copy the file to the scratchpad first if publish refuses the path) and save its slug in `proposals/.artifacts.json` as `{"YYYY-MM": "<slug>"}`; on later rounds republish the same slug. The user shares the link with the client from claude.ai.
   - Otherwise: tell the user to send the HTML file (it opens in any phone browser) or the `.txt` text.
3. Tell the user what to send and that the client replies with post numbers.

## Stage 3 - Revisions
The client answers in words like "no 3 tukar gambar", "no 7 buang", "no 12 lebih santai", "tambah satu post pasal promosi raya", "OK semua kecuali 5".
- Map numbers to files with the mapping from the last `proposal.mjs` run (run it again if unsure).
- Change only what was asked. Removed post: delete its file (also its media stays free in the bank). Added post: new file on a free day.
- Run `proposal.mjs` again so the numbers and the artifact match the new version, and say what changed.

## Stage 4 - Approve and schedule
Only on a clear OK from the client, relayed by the user ("client OK", "approve bulan ni", "OK semua kecuali 5"):
1. Set `status: approved` on every post of that month that was OKed (leave the excepted ones `draft`). Change nothing else.
2. Do `/content-publish`. Buffer's free plan holds **10 scheduled posts** at a time, so it sends the earliest ones now and leaves the rest `approved`; the weekly run (`/content-weekly`) tops the queue up every week until the month is done. On a paid Buffer plan the whole month goes in at once.
3. Posts still waiting for media stay `approved`; they go out on the weekly run once the file is in Drive. List them with their `visual:` briefs.
4. Reply: N approved, N scheduled now (until which date), N waiting for the weekly top-up, N waiting for media. Commit `content/` and `proposals/` with message `content: approve YYYY-MM`.

Never set a post to `approved` without the client's OK, and never send anything that is not `approved`.
