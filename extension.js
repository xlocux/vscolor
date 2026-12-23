'use strict';

const vscode = require('vscode');
const fs = require('fs');
const path = require('path');
const { readUsage, counter } = require('./usage');

const PRESETS = [
  { name: 'Rosso', color: '#c62828' },
  { name: 'Arancione', color: '#e65100' },
  { name: 'Giallo', color: '#f9a825' },
  { name: 'Verde', color: '#2e7d32' },
  { name: 'Verde acqua', color: '#00796b' },
  { name: 'Azzurro', color: '#0277bd' },
  { name: 'Blu', color: '#283593' },
  { name: 'Viola', color: '#6a1b9a' },
  { name: 'Magenta', color: '#ad1457' },
  { name: 'Marrone', color: '#5d4037' },
  { name: 'Ardesia', color: '#455a64' },
  { name: 'Nero', color: '#212121' }
];

const MAX_RECENTS = 8;
const RECENTS_KEY = 'vscolor.recents';

// ---------------------------------------------------------------------------
// Color helpers
// ---------------------------------------------------------------------------

function normalizeHex(value) {
  if (typeof value !== 'string') return undefined;
  let v = value.trim().replace(/^#/, '');
  if (/^[0-9a-f]{3}$/i.test(v)) v = v.split('').map((c) => c + c).join('');
  return /^[0-9a-f]{6}$/i.test(v) ? '#' + v.toLowerCase() : undefined;
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(rgb) {
  return '#' + rgb.map((x) => Math.round(Math.max(0, Math.min(255, x))).toString(16).padStart(2, '0')).join('');
}

function mix(hex, otherHex, amount) {
  const a = hexToRgb(hex);
  const b = hexToRgb(otherHex);
  return rgbToHex(a.map((x, i) => x + (b[i] - x) * amount));
}

function hslToHex(h, s, l) {
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return rgbToHex([f(0) * 255, f(8) * 255, f(4) * 255]);
}

function hueOf(hex) {
  const [r, g, b] = hexToRgb(hex).map((x) => x / 255);
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  if (d === 0) return undefined;
  let h;
  if (max === r) h = ((g - b) / d) % 6;
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}

function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    c /= 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// White text unless the background is light enough that dark text reads clearly better.
function contrastText(hex) {
  return luminance(hex) > 0.25 ? '#1e1e1e' : '#ffffff';
}

// Random pleasant color, choosing the hue farthest from the recently used ones.
function randomColor(recents) {
  const used = recents.map(hueOf).filter((h) => h !== undefined);
  let best;
  let bestDistance = -1;
  for (let i = 0; i < 12; i++) {
    const h = Math.random() * 360;
    const distance = used.length
      ? Math.min(...used.map((u) => Math.min(Math.abs(h - u), 360 - Math.abs(h - u))))
      : 0;
    if (distance > bestDistance) {
      bestDistance = distance;
      best = h;
    }
  }
  return hslToHex(best, 0.55 + Math.random() * 0.2, 0.35 + Math.random() * 0.12);
}

// ---------------------------------------------------------------------------
// workbench.colorCustomizations
// ---------------------------------------------------------------------------

function buildCustomizations(base, elements) {
  const fg = contrastText(base);
  const dim = fg + '99';
  const result = {};
  if (elements.titleBar) {
    Object.assign(result, {
      'titleBar.activeBackground': base,
      'titleBar.activeForeground': fg,
      'titleBar.inactiveBackground': base + 'cc',
      'titleBar.inactiveForeground': dim,
      'titleBar.border': base,
      'window.activeBorder': base,
      'window.inactiveBorder': base + 'cc'
    });
  }
  if (elements.activityBar) {
    Object.assign(result, {
      'activityBar.background': base,
      'activityBar.foreground': fg,
      'activityBar.inactiveForeground': dim,
      'activityBar.activeBorder': fg,
      'activityBarBadge.background': fg,
      'activityBarBadge.foreground': base
    });
  }
  if (elements.statusBar) {
    const remote = mix(base, '#000000', 0.25);
    Object.assign(result, {
      'statusBar.background': base,
      'statusBar.foreground': fg,
      'statusBar.border': base,
      'statusBarItem.hoverBackground': fg + '26',
      'statusBarItem.remoteBackground': remote,
      'statusBarItem.remoteForeground': contrastText(remote)
    });
  }
  return result;
}

const MANAGED_KEYS = new Set(
  Object.keys(buildCustomizations('#000000', { titleBar: true, activityBar: true, statusBar: true }))
);

function enabledElements() {
  const cfg = vscode.workspace.getConfiguration('vscolor');
  return {
    titleBar: cfg.get('titleBar', true),
    activityBar: cfg.get('activityBar', true),
    statusBar: cfg.get('statusBar', true)
  };
}

function branchElementsList() {
  return vscode.workspace.getConfiguration('vscolor').get('branchElements', ['statusBar']);
}

function branchElements() {
  const list = branchElementsList();
  return { titleBar: list.includes('titleBar'), activityBar: list.includes('activityBar'), statusBar: list.includes('statusBar') };
}

function hasWorkspace() {
  return Boolean((vscode.workspace.workspaceFolders && vscode.workspace.workspaceFolders.length) || vscode.workspace.workspaceFile);
}

function ensureWorkspace() {
  if (hasWorkspace()) return true;
  vscode.window.showWarningMessage(
    'VSColor: apri una cartella o un workspace. Il colore viene salvato nelle impostazioni del workspace, così ogni finestra ha il suo.'
  );
  return false;
}

function currentColor() {
  const inspected = vscode.workspace.getConfiguration('vscolor').inspect('color');
  return normalizeHex(inspected && inspected.workspaceValue);
}

// branchColors maps glob patterns ("*" wildcard) to colors; the first matching entry wins.
let currentBranch;

function branchColor() {
  if (!currentBranch) return undefined;
  const map = vscode.workspace.getConfiguration('vscolor').get('branchColors', {});
  for (const [pattern, value] of Object.entries(map || {})) {
    const re = new RegExp('^' + pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$');
    if (normalizeHex(value) && re.test(currentBranch)) return normalizeHex(value);
  }
  return undefined;
}

function sameObject(a, b) {
  const ka = Object.keys(a);
  return ka.length === Object.keys(b).length && ka.every((k) => JSON.stringify(a[k]) === JSON.stringify(b[k]));
}

async function writeColor(color) {
  const config = vscode.workspace.getConfiguration();
  const inspected = config.inspect('workbench.colorCustomizations');
  const existing = (inspected && inspected.workspaceValue) || {};

  // Keep whatever the user customized by hand, replace only our keys.
  const next = {};
  for (const [key, value] of Object.entries(existing)) {
    if (!MANAGED_KEYS.has(key)) next[key] = value;
  }
  // The branch color paints only vscolor.branchElements; the rest keeps the window's own color,
  // so two windows on the same branch stay tellable apart.
  const enabled = enabledElements();
  const byBranch = branchColor();
  const branchOn = byBranch ? branchElements() : {};
  const windowOn = {};
  for (const k of Object.keys(enabled)) windowOn[k] = enabled[k] && !branchOn[k];
  if (color) Object.assign(next, buildCustomizations(color, windowOn));
  if (byBranch) {
    const on = {};
    for (const k of Object.keys(enabled)) on[k] = enabled[k] && Boolean(branchOn[k]);
    Object.assign(next, buildCustomizations(byBranch, on));
  }

  if (!sameObject(existing, next)) {
    await config.update(
      'workbench.colorCustomizations',
      Object.keys(next).length ? next : undefined,
      vscode.ConfigurationTarget.Workspace
    );
  }
  if (currentColor() !== (color || undefined)) {
    await vscode.workspace
      .getConfiguration('vscolor')
      .update('color', color || undefined, vscode.ConfigurationTarget.Workspace);
  }
}

// Settings writes are serialized; while one is running only the latest request is kept,
// so dragging in the picker never piles up writes.
let pending;
let draining;

function applyColor(color) {
  pending = { color: color || null };
  if (!draining) {
    draining = (async () => {
      try {
        while (pending) {
          const next = pending.color;
          pending = undefined;
          await writeColor(next);
        }
      } finally {
        draining = undefined;
      }
    })();
  }
  return draining;
}

function showError(err) {
  vscode.window.showErrorMessage(`VSColor: impossibile salvare il colore — ${err && err.message ? err.message : err}`);
}

// ---------------------------------------------------------------------------
// Extension
// ---------------------------------------------------------------------------

function activate(context) {
  const statusItem = vscode.window.createStatusBarItem('vscolor.status', vscode.StatusBarAlignment.Right, 1000);
  statusItem.name = 'VSColor';
  statusItem.command = 'vscolor.pick';
  context.subscriptions.push(statusItem);

  const updateUsage = watchUsage(context);

  let panel;

  const getRecents = () => context.globalState.get(RECENTS_KEY, []).map(normalizeHex).filter(Boolean);

  async function addRecent(color) {
    const recents = [color, ...getRecents().filter((c) => c !== color)].slice(0, MAX_RECENTS);
    await context.globalState.update(RECENTS_KEY, recents);
  }

  function updateStatusBar() {
    const show = vscode.workspace.getConfiguration('vscolor').get('showStatusBarItem', true);
    if (!show) {
      statusItem.hide();
      return;
    }
    const color = currentColor();
    const byBranch = branchColor();
    statusItem.text = '$(symbol-color)';
    statusItem.tooltip = byBranch
      ? `VSColor: ${byBranch} dal branch "${currentBranch}"`
      : color
        ? `VSColor: ${color} — clic per cambiare colore`
        : 'VSColor: clic per colorare questa finestra';
    statusItem.show();
  }

  function postState() {
    if (!panel) return;
    panel.webview.postMessage({
      type: 'state',
      color: currentColor() || null,
      presets: PRESETS,
      recents: getRecents()
    });
  }

  async function setColor(color) {
    await applyColor(color);
    if (color) await addRecent(color);
    updateStatusBar();
    postState();
  }

  // Small SVG swatches used as quick pick icons. They live inside the extension folder,
  // which the workbench is always allowed to load images from.
  function swatchIcon(color) {
    try {
      const dir = path.join(context.extensionPath, 'swatches');
      const file = path.join(dir, `${color.slice(1)}.svg`);
      if (!fs.existsSync(file)) {
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(
          file,
          `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 16 16">` +
            `<circle cx="8" cy="8" r="7" fill="${color}" stroke="#8080807f" stroke-width="1"/></svg>`
        );
      }
      return vscode.Uri.file(file);
    } catch {
      return new vscode.ThemeIcon('circle-filled');
    }
  }

  async function pickColor() {
    if (!ensureWorkspace()) return;

    const original = currentColor();
    const recents = getRecents().filter((c) => !PRESETS.some((p) => p.color === c));
    const presetName = (c) => (PRESETS.find((p) => p.color === c) || {}).name;

    const baseItems = [
      { label: 'Color picker…', description: 'qualsiasi colore', iconPath: new vscode.ThemeIcon('symbol-color'), action: 'picker' },
      { label: 'Colore casuale', iconPath: new vscode.ThemeIcon('sync'), action: 'random' }
    ];
    baseItems.push({ label: 'Colori per branch…', description: currentBranch ? `branch: ${currentBranch}${branchColor() ? ' → ' + branchColor() : ''}` : 'regole per main, develop, hotfix/*…', iconPath: new vscode.ThemeIcon('git-branch'), action: 'branches' });
    const usageOn = () => vscode.workspace.getConfiguration('vscolor').get('showClaudeUsage', true);
    const usageLabel = (on) => `${on ? '☑' : '☐'} Consumo Claude`;
    const usageItem = { label: usageLabel(usageOn()), description: 'sessione e settimana nella status bar', action: 'usage' };
    baseItems.push(usageItem);
    if (original) {
      baseItems.push({ label: 'Rimuovi colore', description: original, iconPath: new vscode.ThemeIcon('close'), action: 'clear' });
    }
    if (recents.length) {
      baseItems.push({ label: 'Recenti', kind: vscode.QuickPickItemKind.Separator });
      baseItems.push(...recents.map((c) => ({ label: c, iconPath: swatchIcon(c), color: c })));
    }
    baseItems.push({ label: 'Predefiniti', kind: vscode.QuickPickItemKind.Separator });
    baseItems.push(
      ...PRESETS.map((p) => ({
        label: p.name,
        description: p.color + (p.color === original ? '  (attuale)' : ''),
        iconPath: swatchIcon(p.color),
        color: p.color
      }))
    );

    const qp = vscode.window.createQuickPick();
    qp.title = 'VSColor — colore di questa finestra';
    qp.placeholder = 'Frecce = anteprima · Invio = conferma · Esc = annulla · oppure scrivi un colore (es. #1e88e5)';
    qp.matchOnDescription = true;
    qp.items = baseItems;

    let previewTimer;
    let previewed = false;
    let accepted = false;

    const preview = (color) => {
      clearTimeout(previewTimer);
      previewTimer = setTimeout(() => {
        previewed = true;
        applyColor(color).catch(showError);
      }, 120);
    };

    qp.onDidChangeValue((value) => {
      // Accept "#abc", "#aabbcc" or "aabbcc", so words like "bad" are not mistaken for colors.
      const typed = value.trim();
      const hex = typed.startsWith('#') || typed.length === 6 ? normalizeHex(typed) : undefined;
      if (hex) {
        const name = presetName(hex);
        qp.items = [
          { label: `Usa ${hex}`, description: name, iconPath: swatchIcon(hex), color: hex, alwaysShow: true },
          ...baseItems
        ];
      } else {
        qp.items = baseItems;
      }
    });

    qp.onDidChangeActive(([item]) => {
      if (item && item.color) preview(item.color);
    });

    qp.onDidAccept(async () => {
      const item = qp.selectedItems[0] || qp.activeItems[0];
      if (!item) return;
      if (item.action === 'usage') {
        // A checkbox: the menu stays open.
        try {
          await vscode.workspace.getConfiguration('vscolor').update('showClaudeUsage', !usageOn(), vscode.ConfigurationTarget.Global);
          usageItem.label = usageLabel(usageOn());
          qp.items = baseItems;
          qp.activeItems = [usageItem];
        } catch (err) {
          vscode.window.showErrorMessage(`VSColor: impossibile salvare l'impostazione — ${err.message}`);
        }
        return;
      }
      accepted = true;
      clearTimeout(previewTimer);
      qp.hide();
      try {
        if (item.color) {
          await setColor(item.color);
          return;
        }
        if (previewed) await applyColor(original);
        if (item.action === 'picker') openPicker();
        else if (item.action === 'random') await setColor(randomColor(getRecents()));
        else if (item.action === 'clear') await setColor(null);
        else if (item.action === 'branches') await manageBranches();
      } catch (err) {
        showError(err);
      }
    });

    qp.onDidHide(() => {
      clearTimeout(previewTimer);
      if (!accepted && previewed) applyColor(original).catch(showError);
      qp.dispose();
    });

    qp.show();
  }

  async function pickHex(title, current) {
    const items = PRESETS.map((p) => ({ label: p.name, description: p.color, iconPath: swatchIcon(p.color), color: p.color }));
    items.push({ label: 'Altro…', description: 'esadecimale', iconPath: new vscode.ThemeIcon('symbol-color'), custom: true });
    const it = await vscode.window.showQuickPick(items, { title });
    if (!it) return undefined;
    if (!it.custom) return it.color;
    const v = await vscode.window.showInputBox({
      title,
      value: current,
      prompt: '#rrggbb',
      validateInput: (x) => (normalizeHex(x) ? undefined : 'Colore non valido')
    });
    return normalizeHex(v);
  }

  // Rules live in the user settings (shared by all windows). shortcut: rules defined only in
  // workspace settings are not listed here, and order (first match wins) is edited in settings.json.
  async function manageBranches() {
    const cfg = vscode.workspace.getConfiguration('vscolor');
    const save = (key, value) => cfg.update(key, value, vscode.ConfigurationTarget.Global);
    for (;;) {
      // Defaults and user values are merged by VS Code; a default is removed by overriding it with null.
      const inspected = cfg.inspect('branchColors') || {};
      const own = inspected.globalValue || {};
      const defaults = inspected.defaultValue || {};
      const rules = Object.fromEntries(Object.entries({ ...defaults, ...own }).filter(([, c]) => normalizeHex(c)));
      const items = [
        { label: 'Aggiungi regola…', iconPath: new vscode.ThemeIcon('add'), action: 'add' },
        { label: 'Parti colorate dal branch…', description: branchElementsList().join(', ') || 'nessuna', iconPath: new vscode.ThemeIcon('layout'), action: 'elements' }
      ];
      const entries = Object.entries(rules);
      if (entries.length) items.push({ label: 'Regole', kind: vscode.QuickPickItemKind.Separator });
      items.push(...entries.map(([pattern, color]) => ({
        label: pattern,
        description: color + (pattern === currentBranch ? '  (branch attuale)' : ''),
        iconPath: normalizeHex(color) ? swatchIcon(normalizeHex(color)) : new vscode.ThemeIcon('warning'),
        pattern
      })));
      const it = await vscode.window.showQuickPick(items, {
        title: `VSColor — colori per branch${currentBranch ? ` (ora: ${currentBranch})` : ''}`,
        placeHolder: 'Un pattern può usare * (es. hotfix/*)'
      });
      if (!it) return;
      if (it.action === 'add') {
        const pattern = await vscode.window.showInputBox({
          title: 'Branch o pattern',
          value: currentBranch || '',
          prompt: 'Es. main, develop, hotfix/*',
          validateInput: (x) => (x.trim() ? undefined : 'Obbligatorio')
        });
        if (!pattern) continue;
        const color = await pickHex(`Colore per ${pattern.trim()}`, rules[pattern.trim()]);
        if (color) await save('branchColors', { ...own, [pattern.trim()]: color });
      } else if (it.action === 'elements') {
        const names = { titleBar: 'Barra del titolo', activityBar: 'Activity bar', statusBar: 'Status bar' };
        const on = branchElementsList();
        const picked = await vscode.window.showQuickPick(
          Object.entries(names).map(([k, label]) => ({ label, key: k, picked: on.includes(k) })),
          { canPickMany: true, title: 'Parti che prendono il colore del branch', placeHolder: 'Le altre restano del colore della finestra' }
        );
        if (picked) await save('branchElements', picked.map((x) => x.key));
      } else {
        const act = await vscode.window.showQuickPick(
          [{ label: 'Cambia colore', a: 'edit' }, { label: 'Rimuovi regola', a: 'del' }],
          { title: it.pattern }
        );
        if (!act) continue;
        if (act.a === 'del') {
          const next = { ...own };
          if (it.pattern in defaults) next[it.pattern] = null;
          else delete next[it.pattern];
          await save('branchColors', Object.keys(next).length ? next : undefined);
        } else {
          const color = await pickHex(`Colore per ${it.pattern}`, normalizeHex(rules[it.pattern]));
          if (color) await save('branchColors', { ...own, [it.pattern]: color });
        }
      }
    }
  }

  function openPicker() {
    if (!ensureWorkspace()) return;
    if (panel) {
      panel.reveal();
      return;
    }
    const media = vscode.Uri.joinPath(context.extensionUri, 'media');
    panel = vscode.window.createWebviewPanel('vscolor.picker', 'VSColor', vscode.ViewColumn.Active, {
      enableScripts: true,
      localResourceRoots: [media]
    });
    panel.webview.html = pickerHtml(panel.webview, media);

    // Colors picked by dragging go to the recents only once, when the user leaves the picker.
    let lastPicked;
    const rememberPicked = () => {
      if (lastPicked) addRecent(lastPicked);
      lastPicked = undefined;
    };
    panel.onDidChangeViewState((e) => e.webviewPanel.visible || rememberPicked(), null, context.subscriptions);
    panel.onDidDispose(
      () => {
        rememberPicked();
        panel = undefined;
      },
      null,
      context.subscriptions
    );

    panel.webview.onDidReceiveMessage(
      async (msg) => {
        try {
          if (msg.type === 'ready') {
            postState();
          } else if (msg.type === 'set') {
            const color = normalizeHex(msg.color);
            if (!color) return;
            lastPicked = color;
            await applyColor(color);
            updateStatusBar();
          } else if (msg.type === 'random') {
            lastPicked = undefined;
            await setColor(randomColor(getRecents()));
          } else if (msg.type === 'clear') {
            lastPicked = undefined;
            await setColor(null);
          }
        } catch (err) {
          showError(err);
        }
      },
      null,
      context.subscriptions
    );
  }

  context.subscriptions.push(
    vscode.commands.registerCommand('vscolor.pick', pickColor),
    vscode.commands.registerCommand('vscolor.openPicker', openPicker),
    vscode.commands.registerCommand('vscolor.branches', () => manageBranches().catch(showError)),
    vscode.commands.registerCommand('vscolor.random', () => {
      if (ensureWorkspace()) setColor(randomColor(getRecents())).catch(showError);
    }),
    vscode.commands.registerCommand('vscolor.clear', () => {
      if (ensureWorkspace()) setColor(null).catch(showError);
    }),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (!e.affectsConfiguration('vscolor')) return;
      updateStatusBar();
      if (e.affectsConfiguration('vscolor.showClaudeUsage')) updateUsage();
      // Re-apply when the user toggles which parts to color or edits vscolor.color by hand.
      // Ignored while we are writing ourselves, otherwise our own echo would override newer requests.
      const color = currentColor();
      if (!draining && (color || branchColor() || e.affectsConfiguration('vscolor.branchColors'))) {
        applyColor(color).catch(showError);
      }
    })
  );

  watchBranch(context, () => {
    updateStatusBar();
    applyColor(currentColor()).catch(showError);
  });

  updateStatusBar();
}

// Claude plan usage, one counter per limit: the 5 hour session and the week. Returns the refresh function.
function watchUsage(context) {
  const time = { hour: '2-digit', minute: '2-digit' };
  const counters = [
    { key: 'session', label: '', name: 'Claude: sessione', format: time, priority: 1002 },
    { key: 'week', label: 'W ', name: 'Claude: settimana', format: { weekday: 'short', ...time }, priority: 1001 }
  ].map((c) => {
    const item = vscode.window.createStatusBarItem(`vscolor.usage.${c.key}`, vscode.StatusBarAlignment.Right, c.priority);
    item.name = c.name;
    context.subscriptions.push(item);
    return { ...c, item };
  });
  const cacheFile = path.join(context.globalStorageUri.fsPath, 'usage.json');
  const enabled = () => vscode.workspace.getConfiguration('vscolor').get('showClaudeUsage', true);

  async function update() {
    const usage = enabled() ? await readUsage(cacheFile) : undefined;
    for (const { key, label, name, format, item } of counters) {
      const c = usage && enabled() && counter(usage[key], usage.at, Date.now(), format);
      if (!c) {
        item.hide();
        continue;
      }
      item.text = label + c.text;
      item.backgroundColor = c.alarm ? new vscode.ThemeColor('statusBarItem.errorBackground') : undefined;
      item.tooltip =
        `${name}, quota usata e reset — letto alle ${new Date(usage.at).toLocaleTimeString('it-IT', time)}` +
        (usage.error ? `\nUltimo aggiornamento non riuscito: ${usage.error}` : '');
      item.show();
    }
  }

  const refresh = () => update().catch((err) => console.error('VSColor: consumo Claude', err));
  const timer = setInterval(refresh, 60000);
  context.subscriptions.push({ dispose: () => clearInterval(timer) });
  refresh();
  return refresh;
}

// Follows the checked-out branch through the built-in git extension; calls onChange when it changes.
async function watchBranch(context, onChange) {
  const ext = vscode.extensions.getExtension('vscode.git');
  if (!ext) return;
  const git = (ext.isActive ? ext.exports : await ext.activate()).getAPI(1);
  const refresh = () => {
    // shortcut: only the first repository is followed, extend for multi-root with several repos.
    const repo = git.repositories[0];
    const name = repo && repo.state.HEAD && repo.state.HEAD.name;
    if (name === currentBranch) return;
    currentBranch = name;
    onChange();
  };
  const watch = (repo) => context.subscriptions.push(repo.state.onDidChange(refresh));
  git.repositories.forEach(watch);
  context.subscriptions.push(git.onDidOpenRepository((repo) => { watch(repo); refresh(); }));
  refresh();
}

function pickerHtml(webview, media) {
  const nonce = Array.from({ length: 32 }, () => Math.floor(Math.random() * 36).toString(36)).join('');
  const css = webview.asWebviewUri(vscode.Uri.joinPath(media, 'picker.css'));
  const js = webview.asWebviewUri(vscode.Uri.joinPath(media, 'picker.js'));
  return `<!DOCTYPE html>
<html lang="it">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource}; script-src 'nonce-${nonce}';">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="stylesheet" href="${css}">
  <title>VSColor</title>
</head>
<body>
  <main>
    <div id="preview" class="preview">
      <span id="previewText">Nessun colore</span>
    </div>

    <div id="sv" class="sv" tabindex="0" aria-label="Saturazione e luminosità">
      <div id="svThumb" class="thumb"></div>
    </div>
    <input id="hue" class="hue" type="range" min="0" max="359" step="1" aria-label="Tonalità">

    <div class="row">
      <input id="hex" class="hex" type="text" maxlength="7" spellcheck="false" placeholder="#rrggbb" aria-label="Colore esadecimale">
      <button id="random" title="Colore casuale">Casuale</button>
      <button id="clear" class="secondary" title="Torna ai colori del tema">Rimuovi</button>
    </div>

    <h2>Predefiniti</h2>
    <div id="presets" class="swatches"></div>

    <h2 id="recentsTitle" hidden>Recenti</h2>
    <div id="recents" class="swatches"></div>

    <p class="hint">Il colore si applica subito a questa finestra e viene salvato nelle impostazioni del workspace.</p>
  </main>
  <script nonce="${nonce}" src="${js}"></script>
</body>
</html>`;
}

function deactivate() {}

module.exports = { activate, deactivate };
