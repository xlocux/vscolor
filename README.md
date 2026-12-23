# VSColor

Give every VS Code window its own color so you can tell them apart at a glance.

If you keep several VS Code windows open (for example a backend, a frontend and an infra project), VSColor colors the **title bar**, **activity bar** and **status bar** of each window. You pick the color from a quick menu with live preview or from a full color picker, and it's saved per project.

![Three VS Code windows colored green, blue and orange by VSColor](images/screenshot.png)

> The images in this README are illustrations drawn with the colors VSColor applies, not captures of VS Code.

> The extension's UI (command names, menus, picker) is in Italian. This README gives the English meaning next to each label.

---

## Features

- **One-click access**: a 🎨 button in the status bar opens the color menu.
- **Live preview**: move through the colors with the arrow keys and the window changes color as you go. Press Enter to keep the color, or Esc to go back to the previous one.
- **12 preset colors**, plus your **recently used** colors.
- **Type any hex color** directly in the menu (`#1e88e5`, `1e88e5`, `#18f`).
- **Random color** that picks a hue far from the ones you used recently, so windows stay easy to tell apart.
- **Full color picker** with a saturation/brightness area, hue slider, hex field, presets and recents. The window updates while you drag.
- **Readable text**: white or dark text is chosen automatically based on the background.
- **Saved per project**: when you reopen the folder, the color is still there.
- **Non-destructive**: any `workbench.colorCustomizations` you added yourself are left untouched.
- **Colors by git branch**: `main` always red, `develop` always blue, `hotfix/*` orange… with defaults you can edit from a menu. See [Colors by git branch](#colors-by-git-branch).
- **Claude plan usage** in the status bar: 5-hour session and week. See [Claude usage counters](#claude-usage-counters).
- **No dependencies, no build step**: plain JavaScript, about 23 KB packaged.

---

## Installation

### Requirements

- VS Code **1.90** or newer
- [Node.js](https://nodejs.org/) (only to build the package from source)

### Download and install

1. Download the `.vsix` file from the [latest release](https://github.com/xlocux/vscolor/releases/latest).
2. In VS Code, press `Ctrl+Shift+P`, run **Extensions: Install from VSIX...** and choose the file.

If the 🎨 button doesn't appear in the status bar, reload the window: `Ctrl+Shift+P` → **Developer: Reload Window**.

### Build and install from source

```powershell
git clone https://github.com/xlocux/vscolor.git
cd vscolor
npx @vscode/vsce package
code --install-extension vscolor-0.3.1.vsix
```

### Update

Download and install the new `.vsix` the same way. If you build from source, pull the latest changes, then build and install again with `--force`:

```powershell
git pull
npx @vscode/vsce package
code --install-extension vscolor-0.3.1.vsix --force
```

### Uninstall

```powershell
code --uninstall-extension local.vscolor
```

Uninstalling doesn't remove colors that are already applied. To remove them, run **VSColor: Rimuovi colore** first, or delete the `vscolor.color` and `workbench.colorCustomizations` entries from `.vscode/settings.json`.

---

## Usage

> A folder or workspace must be open. VS Code can only store per-window colors in workspace settings, so an empty window has nowhere to save the color.

### Quick menu (fastest)

1. Click the **🎨** button at the bottom right of the status bar.
2. Use **↑ / ↓** to move through the colors. The window previews each color live.
3. Press **Enter** to keep the highlighted color, or **Esc** to cancel and restore the previous one.

The menu also contains:

| Menu entry | Meaning | What it does |
| --- | --- | --- |
| **Color picker…** | Color picker | Opens the full color picker in an editor tab |
| **Colore casuale** | Random color | Applies a random color, avoiding hues you used recently |
| **Colori per branch…** | Colors per branch | Opens the menu to edit the [branch color rules](#edit-the-rules-from-a-menu) |
| **☑ Consumo Claude** | Claude usage | Checkbox: shows or hides the [Claude usage counters](#claude-usage-counters) in every window |
| **Rimuovi colore** | Remove color | Restores the theme colors for this window (shown only when a color is set) |
| **Recenti** | Recent | Your recently used custom colors |
| **Predefiniti** | Presets | The 12 built-in colors |

You can also **type a hex color** in the menu's input box. A `Usa #rrggbb` ("Use #rrggbb") entry appears at the top. Press Enter to apply it. Accepted formats: `#1e88e5`, `1e88e5`, `#18f`.

You can type a preset's name to filter the list, for example `blu`, `verde` or `viola`.

### Color picker

Open it from **Color picker…** in the quick menu, or from the Command Palette with **VSColor: Apri color picker**.

- **Big square**: drag to choose saturation (left/right) and brightness (up/down). It also works with the keyboard: focus it and use the arrow keys (hold **Shift** for bigger steps).
- **Rainbow slider**: choose the hue.
- **Hex field**: type a color and press **Enter**.
- **Casuale** (Random) and **Rimuovi** (Remove) buttons.
- **Predefiniti** (Presets) and **Recenti** (Recent) swatches: click one to apply it.

The color is applied while you interact. There's no "Apply" button: close the tab when you're happy with the color.

### Coloring three windows

In each window, click 🎨 and pick a different color, or just use **Colore casuale** (Random color) in each one. The random choice avoids hues you used recently, so the three windows will look clearly different.

---

## Colors by git branch

VSColor can also color the window according to the **git branch** you are on, so you notice at a glance that you are on `main` before committing.

By default only the **status bar** follows the branch. The title bar and activity bar keep the window's own color, so two windows that are both on `main` don't end up identical: the status bar is red in both, but you still tell them apart by the rest.

![Three windows on main: red status bar everywhere, different window colors](images/branch-same.png)

When you switch branch, the status bar changes right away:

![The same window on main, develop and hotfix/login: red, blue and orange status bar](images/branch-switch.png)

### Default rules

| Branch | Color |
| --- | --- |
| `main`, `master` | red |
| `dev`, `develop` | blue |
| `release/*` | purple |
| `hotfix/*` | orange |
| `feature/*` | green |

`*` is a wildcard and the first matching rule wins. Branches with no rule keep the window color.

### Edit the rules from a menu

Click the 🎨 button and choose **Colori per branch…** (Colors per branch), or run **VSColor: Colori per branch** from the Command Palette. From there you can:

- **Aggiungi regola…** (Add rule): the branch name is pre-filled with the current one, then pick a color from the presets or type a hex.
- Click a rule to **change its color** or **remove it**.
- **Parti colorate dal branch…** (Parts colored by the branch): choose which of title bar, activity bar and status bar follow the branch.

Rules are saved in your **User** settings, so they apply to every window.

### Edit the rules in settings.json

```jsonc
{
  "vscolor.branchColors": {
    "main": "#b71c1c",      // change a default
    "master": null,         // turn a default off
    "staging": "#00796b"    // add your own
  },
  "vscolor.branchElements": ["statusBar", "activityBar"]
}
```

Your entries are merged with the defaults. Rules are matched in order, defaults first, so put specific names before broad patterns.

---

## Claude usage counters

If you are logged in to [Claude Code](https://claude.com/claude-code) with a Claude plan, two counters appear next to the 🎨 button:

| Counter | Meaning |
| --- | --- |
| `◔ 36% · 18:50` | 5-hour session: share used, and when it resets |
| `W ◔ 37% · mar 01:00` | Week: share used, and when it resets |

A counter turns red from 90%. It shows `?` when the last reading is over an hour old or from before a reset; the tooltip says when it was read and why the update failed.

### Set up the counters

1. Install [Claude Code](https://claude.com/claude-code), on the same computer as VSColor.
2. Run `claude` in a terminal, type `/login` and sign in with your **Claude plan account**. An API key doesn't work: it has no session or weekly limits to show.
3. Wait up to a minute: the counters appear next to the 🎨 button. There is nothing to configure in VSColor.

If they don't appear or show `?`:

| Problem | What to do |
| --- | --- |
| No counters | Click 🎨 and check that **Consumo Claude** is ticked (☑) |
| Still no counters | Check that `.credentials.json` exists in `~/.claude` (`%USERPROFILE%\.claude` on Windows). If not, repeat step 2. On macOS the login may be in the Keychain, which VSColor does not read |
| You use `CLAUDE_CONFIG_DIR` | VS Code must see the variable too: set it for your user, then restart VS Code |
| `?`, and the tooltip says `login scaduto` (login expired) | Send a message in Claude Code to renew the login. The counters update within a minute |
| `?` with another error | Usually the network or the service: VSColor tries again every 10 minutes |

### How the counters work

- Usage is read every 10 minutes, once for all windows.
- VSColor reads Claude Code's login from `~/.claude/.credentials.json` (or `CLAUDE_CONFIG_DIR`) and sends the token only to `api.anthropic.com`. It never stores, changes or renews it: an expired login is renewed the next time you use Claude Code.
- With no such file, nothing is shown. This includes macOS when Claude Code keeps its login in the Keychain.
- The endpoint is not documented by Anthropic and may change.

To turn the counters on or off, click 🎨 and choose **Consumo Claude**, or change `vscolor.showClaudeUsage` in the settings.

---

## Commands

Open the Command Palette (`Ctrl+Shift+P`) and type `VSColor`:

| Command | Meaning | Description |
| --- | --- | --- |
| `VSColor: Cambia colore finestra` | Change window color | Quick menu with live preview (same as the status bar button) |
| `VSColor: Apri color picker` | Open color picker | Full color picker |
| `VSColor: Colore casuale` | Random color | Applies a random color immediately |
| `VSColor: Rimuovi colore` | Remove color | Removes this window's color |
| `VSColor: Colori per branch` | Colors per branch | Menu to add, change and remove branch rules |

### Keyboard shortcut

VSColor doesn't add a default shortcut, to avoid clashing with other extensions or with AltGr combinations on non-US keyboards. To add your own, open **Preferences: Open Keyboard Shortcuts (JSON)** and add, for example:

```json
[
  { "key": "ctrl+alt+shift+c", "command": "vscolor.pick" },
  { "key": "ctrl+alt+shift+r", "command": "vscolor.random" }
]
```

Command IDs: `vscolor.pick`, `vscolor.openPicker`, `vscolor.random`, `vscolor.clear`, `vscolor.branches`.

---

## Settings

| Setting | Default | Description |
| --- | --- | --- |
| `vscolor.titleBar` | `true` | Color the title bar |
| `vscolor.activityBar` | `true` | Color the activity bar (the vertical icon bar) |
| `vscolor.statusBar` | `true` | Color the status bar |
| `vscolor.showStatusBarItem` | `true` | Show the 🎨 button in the status bar |
| `vscolor.showClaudeUsage` | `true` | Show the [Claude usage counters](#claude-usage-counters) in the status bar |
| `vscolor.branchColors` | see [defaults](#default-rules) | Branch pattern → color. `*` is a wildcard, first match wins, `null` turns a default off |
| `vscolor.branchElements` | `["statusBar"]` | Which parts take the branch color: `titleBar`, `activityBar`, `statusBar` |
| `vscolor.color` | — | The color of this window. VSColor sets it for you, and it's only read from workspace settings. |

You can set all of them except `vscolor.color` in your **User** settings to apply them to every window, or in **Workspace** settings to change them for a single project. When you change them, the current color is re-applied right away.

You can also edit `vscolor.color` by hand in `.vscode/settings.json` (for example `"vscolor.color": "#2e7d32"`). The window updates as soon as you save the file.

---

## How it works / where the color is stored

VS Code only supports different colors per window through **workspace settings**. VSColor writes to:

- `.vscode/settings.json` in the open folder, or
- the `.code-workspace` file if you opened a multi-root workspace.

It writes two things:

```jsonc
{
  "vscolor.color": "#283593",
  "workbench.colorCustomizations": {
    "titleBar.activeBackground": "#283593",
    "statusBar.background": "#283593",
    "activityBar.background": "#283593"
    // ...plus matching foreground, border and badge colors
  }
}
```

VSColor only manages its own keys in `workbench.colorCustomizations`, and every other key in that object is preserved. When you remove the color, VSColor deletes only its own keys. If nothing else is left, it removes the whole `workbench.colorCustomizations` entry.

Recently used colors are stored in VS Code's global extension storage and shared across all windows.

---

## Notes and limitations

- **Git repositories**: coloring a window modifies `.vscode/settings.json`. If you don't want to commit that, add `.vscode/settings.json` to `.gitignore`, or to `.git/info/exclude` to keep it out of the repository without touching the shared `.gitignore`.
- **Empty windows**: a window with no folder open can't be colored. VSColor shows a warning.
- **Title bar**: VS Code only colors the title bar when it draws its own title bar (`window.titleBarStyle` set to `custom`, the default on Windows). If you use the native title bar, only the activity bar and status bar change.
- **Activity bar position**: if you moved the activity bar to the top or hid it (`workbench.activityBar.location`), coloring it has little or no visible effect.
- **Debugging**: the status bar keeps VS Code's default debug color while a debug session is running, so you can still see that a debugger is active.

---

## Development

```text
vscolor/
├─ extension.js      # extension logic: commands, quick menu, settings writes
├─ usage.js          # Claude plan usage: login, request, shared cache
├─ usage.test.js     # self-check: node usage.test.js
├─ media/
│  ├─ picker.js      # color picker webview (HSV picker, swatches)
│  └─ picker.css     # picker styles (uses VS Code theme variables)
├─ package.json      # manifest: commands, settings, activation
└─ README.md
```

- No build step: edit the files and reload.
- To debug, open the folder in VS Code and press **F5** (**Run Extension**). A second VS Code window opens with the extension loaded from source.
- To package, run `npx @vscode/vsce package`.

---

## License

[MIT](LICENSE)
