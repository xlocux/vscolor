# VSColor

Give every VS Code window its own color so you can tell them apart at a glance.

If you keep several VS Code windows open (for example a backend, a frontend and an infra project), VSColor colors the **title bar**, **activity bar** and **status bar** of each window. You pick the color from a quick menu with live preview or from a full color picker, and it's saved per project.

![Three VS Code windows in the Windows taskbar preview, colored green, blue and orange by VSColor](images/screenshot.png)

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
- **No dependencies, no build step**: plain JavaScript, about 15 KB.

---

## Installation

### Requirements

- VS Code **1.90** or newer
- [Node.js](https://nodejs.org/) (only to build the `.vsix` package)

### Build and install from source

```powershell
git clone https://github.com/xlocux/vscolor.git
cd vscolor
npx @vscode/vsce package
code --install-extension vscolor-0.1.0.vsix
```

If the 🎨 button doesn't appear in the status bar, reload the window: `Ctrl+Shift+P` → **Developer: Reload Window**.

### Update

Pull the latest changes, then build and install again with `--force`:

```powershell
git pull
npx @vscode/vsce package
code --install-extension vscolor-0.1.0.vsix --force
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

## Commands

Open the Command Palette (`Ctrl+Shift+P`) and type `VSColor`:

| Command | Meaning | Description |
| --- | --- | --- |
| `VSColor: Cambia colore finestra` | Change window color | Quick menu with live preview (same as the status bar button) |
| `VSColor: Apri color picker` | Open color picker | Full color picker |
| `VSColor: Colore casuale` | Random color | Applies a random color immediately |
| `VSColor: Rimuovi colore` | Remove color | Removes this window's color |

### Keyboard shortcut

VSColor doesn't add a default shortcut, to avoid clashing with other extensions or with AltGr combinations on non-US keyboards. To add your own, open **Preferences: Open Keyboard Shortcuts (JSON)** and add, for example:

```json
[
  { "key": "ctrl+alt+shift+c", "command": "vscolor.pick" },
  { "key": "ctrl+alt+shift+r", "command": "vscolor.random" }
]
```

Command IDs: `vscolor.pick`, `vscolor.openPicker`, `vscolor.random`, `vscolor.clear`.

---

## Settings

| Setting | Default | Description |
| --- | --- | --- |
| `vscolor.titleBar` | `true` | Color the title bar |
| `vscolor.activityBar` | `true` | Color the activity bar (the vertical icon bar) |
| `vscolor.statusBar` | `true` | Color the status bar |
| `vscolor.showStatusBarItem` | `true` | Show the 🎨 button in the status bar |
| `vscolor.color` | — | The color of this window. VSColor sets it for you, and it's only read from workspace settings. |

You can set the first four in your **User** settings to apply them to every window, or in **Workspace** settings to change them for a single project. When you change them, the current color is re-applied right away.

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
