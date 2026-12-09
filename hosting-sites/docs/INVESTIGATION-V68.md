# School Reboot — v68 / abandoned laboratory

Local prototype update. Works on the existing v67 data-driven investigation engine; both physical cases are unchanged. The update also accepts the exact v66 source snapshot supplied by the user. No database or credentials in the archive; no changes to Worker, database migrations, preview server or GigaChat configuration.

## Run on Windows

From the repository root, apply the update archive with `node <extracted-folder>/apply-v68.cjs`. The installer verifies every source and destination hash and backs up changed existing files to a sibling directory. It stops before writing if a changed file does not match v66, v67 or v68. Then run `Start-v68.cmd` (port 4175) or, in `hosting-sites`, run `node build.mjs`, set `$env:SCHOOL_PREVIEW_PORT='4175'`, then `node tools/preview.mjs`. Open `http://127.0.0.1:4175/investigation`. Close the previous preview with Ctrl+C if it already occupies that port, or use another free port.

## New room

- Brown/olive palette, weathered wood, damaged plaster, exposed brick, cracks, moss, ivy, scattered books and loose papers, fallen chair and detached drawer, faded poster, ragged curtains. All surfaces and props are original procedural geometry and textures.
- Fully enclosed room for first-person view; cutaway for overview. WASD (arrows: forward/back and rotate), drag mouse to look, click targets; directional touch buttons. Boundaries and basic rectangular furniture collision. Choose the grey SberCat or ginger SberCat heroine in header; original hero choice is passed from old school, session choice retained when the browser supports sessionStorage. Camera eye height and visible stylized paw colours change with the selected character. No new cat GLB assets needed.
- Cinematic conversation panel with CPU-rendered portraits of the actual NPC geometry and live first-person camera framing when a character is selected (WebGL mode). Portraits are still images, not video. Click another object, drag the mouse or move to leave close-up. Fullscreen keeps the notebook accessible.
- Static overview fallback automatically loads without WebGL; all educational actions remain available via markers and notebook. First-person movement requires WebGL.
- Investigation state remains in memory until reload, like v67. Dialogue remains scripted; no new AI calls or gradebook integration.

## Verified in development environment

- Build and 20 smoke suites (18 original, v67 and v68) pass; UI test of both case branches, correct-answer skip, clue collection, experiment, proof and independent test in Chromium fallback. Hero selection, portrait loading, mobile width verified.
- Camera, eye height, fur colours, movement, collision, NPC close-up and disposal tested with a mock renderer and real Three.js scene geometry. Actual GPU drawing and performance not verified because this environment cannot create a WebGL context. The fallback and preview images are software renders of the real scene geometry, not design mockups.
