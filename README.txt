NOTCH DECK 1.0 - Windows prototype

1. Install Node.js LTS from https://nodejs.org/ if needed.
2. Extract the entire ZIP to a regular folder.
3. Double-click Start-Notch.bat. First run downloads Electron.
4. Move the pointer to the top-center edge of the primary monitor.
5. Use the gear icon or right-click the tray icon for settings.
   Ctrl+Shift+Space also opens the deck.

Default: hidden until pointer approaches the top-center edge. A small preview appears; hover over it to expand. Leave the panel
and it hides again. Always mode keeps a small notch visible. Off disables
it; use the tray or hotkey to reach settings. Stream capture exclusion is
requested by default but is not guaranteed with all capture tools.

Local notes and preferences are stored in Electron's per-user app data.
No AI service, screen reading, background recording, or cloud login.
The timer runs while the app is running. Startup option may depend on
how Electron is launched; use the tray to quit. This is source code, not
a signed Windows installer. Windows behaviour needs testing on your PC.

TERMINAL: Click the Terminal tile to start a local Windows PowerShell session.
Type a command and press Enter or Run. Up/Down recalls commands. Clear
clears visible history; Stop / reset ends the shell. The shell remains open
when the notch collapses, until stopped or the app quits. It runs with your
normal user permissions (no elevation). Standard commands and persistent
working directories are supported; interactive console apps, full-screen
TUI programs and password prompts are not supported (no pseudo-terminal).
Stop resets PowerShell; independently started child processes may survive.
The deck is now 760 x 316 logical pixels when the screen permits.
Page 1 contains your main tools, page 2 contains new widgets, page 3 contains quick launch shortcuts.
Switch using the bottom arrows, page dots, or scroll over the tiles.
Switching pages closes a widget panel without ending the terminal session.
Existing notes, links and settings are retained.

V0.6: Three pages: Main, Tools, Shortcuts. Tools include clipboard
history (manual by default; optional auto-capture may save sensitive
text until cleared or quit), file shelf (references only; resets at exit),
local disk usage, sampled network traffic and local IPv4 addresses,
JSON/Base64/UUID utilities, and Ollama chat. Ollama must already be
running locally on port 11434 with a model installed. The AI panel
sends only explicitly submitted conversation messages to localhost.
Windows disk/network queries use built-in PowerShell commands. No admin
rights are requested. New widgets are enabled once on upgrade; toggle
individual tiles in Settings. No new npm packages are required.

V0.7: Four pages: Main, Tools, Control centre, Shortcuts.
Media: Windows media key controls and current track details on supported
Windows media sessions. Metadata support varies; no album artwork yet.
Audio: volume up/down/mute and a link to the native Windows app mixer.
Servers: add your own HTTP(S) endpoints, manually check status/latency,
open in browser or remove. URLs are saved locally; do not put secrets
in URLs. HEAD requests do not follow redirects; reachable is not healthy.
NetBird: local CLI status and launch an interactive terminal for SSH.
Docker: list containers in the selected local CLI context, start/stop/
restart with confirmation. Docker and NetBird must be installed on PATH.
Power: lock, sleep, restart, shutdown and cancel countdown. Restart and
shutdown require confirmation and are scheduled 60 seconds ahead.
Interactive shell button opens Windows Terminal or PowerShell externally;
the existing embedded PowerShell is unchanged and is not a full PTY.
No additional npm dependencies. New tiles enabled once on upgrade.
Windows-specific APIs and CLI integration require on-device testing.

V0.8: Layout editor with up to 10 pages, drag to reorder or move to page tabs,
page names, deletion, reordering, searchable library, 1x1 / 2x1 / 1x2 / 2x2
widget sizing (clock/date and CPU/RAM are paired fixed-size tiles), 3 themes,
accent colour, dimensions, reveal speed and JSON layout backup. Existing enabled
widgets migrate into the original four pages. Quick launch is now one tile opening
a shortcut menu. All panels have consistent headings and styling; clock and CPU/RAM
have dedicated panels, and timer has presets. No new dependencies. Windows test
required; media, native mixer and terminal limitations from earlier versions remain.

V0.9: Utilities page with to-do list, stopwatch with laps, arithmetic calculator,
local hardware info and read-only process monitor (top 100 by memory).
Existing layouts migrate once; if all ten pages are used, add new widgets manually.
Tasks and file-shelf references are saved locally in Electron userData. Clipboard
history remains session-only and auto-capture is off by default. Media panel
refreshes while open; artwork is a placeholder. Stopwatch state lasts until exit.
No additional npm dependencies. Windows integration must be tested on Windows.

V1.0 RELEASE
Use Start-Notch.bat as before. Quit the older version first.
Build-Installer.bat builds an unsigned Windows x64 NSIS installer locally (internet
and Node.js required for the build only). The built app does not need Node.js.
No prebuilt executable is included; no automatic updater is enabled.
Existing settings are kept in the notch-deck application data directory.
New Live page: GPU engine usage (estimated, Windows counters may be unavailable),
activity centre (Notch Deck timer events only, session-local), live media title,
GPU and activity tile summaries; media album art where the Windows media provider
returns supported artwork under 350 KB. No Windows-wide notification capture.
Terminal Ctrl+L clears output; interactive apps still use the native terminal.
Live polling pauses when the notch is collapsed. All features remain local.

V1.1.0: Visual settings editor, exact slot positioning, drag-and-drop from
widget library, drag-to-remove, widget inspector and Updates tab.
See UPDATE-HOSTING.txt for the one-time release feed setup.
