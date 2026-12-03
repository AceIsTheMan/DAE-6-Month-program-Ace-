# OpenScreen demo plan

## Request (Ace)
Record my entire demo of TheFarLands for my website, using OpenScreen.

## Already done
- OpenScreen v2.4.0 installed at ~/Applications/Openscreen.app (Apple Silicon)
- MCP server registered: openscreen -> ~/Applications/Openscreen.app/Contents/MacOS/Openscreen mcp
- Skill installed: .agents/skills/openscreen-demo

## Updated request (Ace, 2026-12-01)
Make ONE video per Updates-tab entry (22 total) recording the live TheFarLands project, and show them to Ace. Short clips, 1-3 beats each, callout of 6 words or fewer. Public-facing only: no cheat codes, no Director-only tools. Do not post or commit anything; Ace posts the updates themselves.

### // SYSTEMS ONLINE (15)
1 Rules disclosure (BE ADVISED gate) · 2 Profile customization · 3 AI assistants David & F.R.E.D. · 4 The Forum · 5 VIP Exclusive content · 6 F.R.E.D. on guard (ACCESS DENIED) · 7 Comment section (@mentions) · 8 Mail · 9 Fan Letters · 10 Reports · 11 Chat logs · 12 Store & Cipher Tokens · 13 VIP privileges · 14 Donations · 15 Top Donators

### // DECEMBER 2026 UPDATE (7)
1 David & F.R.E.D. upgraded · 2 Email login · 3 Loading screens · 4 Banner change (Regular/Snow) · 5 VIP countdown · 6 Guest timer · 7 New Agent briefing ("Coming soon: a guided tour of The Far Lands for every new Agent." The tutorial is Director-only and unbuilt, so there is nothing to record. Skip, or use a title card.)

Use a test account and seed data so no real user info is on screen. Start the dev server first.

## Still to decide (ask Ace in the new session)
- Which pages/features the "entire demo" covers, and in what order (a launch-style demo is 20-60 s; a longer walkthrough is possible if Ace wants one)
- Narration with microphone, or callouts only
- Whether Ace drives the mouse (waitForRecording) or the agent does
- Export format/size for the website (MP4 vs GIF)

## Decisions (Ace, 2026-12-01)
- Agent drives the mouse (real mouse via computer-use; OpenScreen records pointer + auto zoom).
- No narration: callouts only, follow the plan's directions.
- Export BOTH MP4 and GIF per entry. Output folder "TFL content" (outside the repo, e.g. ~/Desktop/TFL content) with subfolders "TFL.mp4" and "TFL.gif" holding the matching files. (Interpretation, confirm layout with Ace.)
- MCP fix: register with `/usr/bin/env -u ELECTRON_RUN_AS_NODE <Openscreen> mcp` (VS Code sets ELECTRON_RUN_AS_NODE=1, which kills the server).

## STYLE UPDATE (Ace, 2026-12-02): NO callouts, NO background/padding (full-screen tab, aspectRatio auto, padding 0, radius 0, shadow 0), cursor size 1.5. Clips 1-2 re-exported in this style. Ignore the callout step below.

## PROGRESS (2026-12-01) — paused by Ace, resume at Systems Online #3
Done + exported to ~/Desktop/TFL content/{TFL.mp4,TFL.gif}: 01-rules-disclosure, 02-profile-customization. Naming: NN-slug.mp4/.gif.
Pipeline (works): scratchpad dir = /private/tmp/claude-503/-Users-Adult-Desktop-DAE-6-Month-program-ACE-TheFarLands/c3602e5c-93f0-4a9e-9437-537277e0ef4b/scratchpad
- demo/demo_settings.py (separate DB demo.sqlite3 + media; users Agent_Nova/Agent_Vesper/Agent_Rook, pw DemoPass!2026; Vesper is VIP). Server: `PYTHONPATH=demo DJANGO_SETTINGS_MODULE=demo_settings python3 manage.py runserver 8002 --noreload` (from TheFarLands/). Scratchpad may be gone in a new session: recreate (migrate + seed).
- rec/harness.py (Playwright headed chromium app window, title prefix TFLDEMO, logs pointer events), rec/launch.sh <script> <ctldir>, rec/run.sh <ctldir> (prints downsampled pointer JSON), scenario files rec/sNN_*.py.
- Flow per clip: launch.sh -> startRecording(window "TFLDEMO") -> run.sh -> stopRecording -> setPointerTrack(events) -> `touch ctl/quit` AFTER stopRecording -> setEditorSettings(16:9, padding 6, radius 16, formatFollowCursor false) -> callouts via addAnnotation (bottom, y 93, #8b0000 plate, white bold, pop; <=6 words) -> trim tail -> exportVideo mp4 (good, 30fps) + gif (medium, 15fps).
- Lessons: do NOT quit browser before stopRecording; do not zoom if callout covers a control; click targets need re-measure after scroll (fixed in harness); fresh test data may be needed (e.g. reset Nova alias/bio).
- Stray projects in OpenScreen from failed takes: "TFL 02 Profile customization" x2 earlier attempts (can delete in app).
- Clips 3-21 need demo seed data (forum posts, mail, donors, etc.). Skip #22 (tutorial unbuilt) or title card.

## Permissions needed (macOS)
- Screen Recording for the app running Claude Code (VS Code)
- Accessibility for OpenScreen
- AI settings -> MCP server -> "MCP edits" on, if connected to the in-app server

## Notes
- Do not commit the video to the repo.
- Note: ELECTRON_RUN_AS_NODE is set in the VS Code terminal; run Openscreen with `env -u ELECTRON_RUN_AS_NODE` from a shell.

## PROGRESS 2026-12-03 (stopped at Ace's request: "i just wanted a short video on the tutorial")
Exported to ~/Desktop/TFL content: 01-15 (mp4+gif), 17 (mp4+gif), 22-new-agent-briefing-tutorial.mp4 (mp4 only, ~2:17 total, tutorial part ~1:52).
NOT done (paused): 16 (needs OPENROUTER_API_KEY), 18, 19, 20, 21. Scenarios s16-s21 are in the old scratchpad rec/ dir.
Tutorial video used a demo-only template override (Agents see it) - repo untouched.
