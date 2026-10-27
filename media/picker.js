// @ts-check
(function () {
  'use strict';

  // @ts-ignore
  const vscode = acquireVsCodeApi();
  const $ = (id) => /** @type {HTMLElement} */ (document.getElementById(id));

  const sv = $('sv');
  const thumb = $('svThumb');
  const hue = /** @type {HTMLInputElement} */ ($('hue'));
  const hexInput = /** @type {HTMLInputElement} */ ($('hex'));
  const preview = $('preview');
  const previewText = $('previewText');
  const presetsEl = $('presets');
  const recentsEl = $('recents');
  const recentsTitle = $('recentsTitle');

  // Current color in HSV: h 0-360, s and v 0-1.
  let h = 210;
  let s = 0.7;
  let v = 0.6;
  let hasColor = false;
  let dragging = false;
  let sendTimer;

  const clamp = (x) => Math.max(0, Math.min(1, x));

  function normalizeHex(value) {
    let x = String(value || '').trim().replace(/^#/, '');
    if (/^[0-9a-f]{3}$/i.test(x)) x = x.split('').map((c) => c + c).join('');
    return /^[0-9a-f]{6}$/i.test(x) ? '#' + x.toLowerCase() : undefined;
  }

  function hsvToHex(hh, ss, vv) {
    const f = (n) => {
      const k = (n + hh / 60) % 6;
      return vv - vv * ss * Math.max(0, Math.min(k, 4 - k, 1));
    };
    return '#' + [f(5), f(3), f(1)].map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
  }

  function hexToHsv(hex) {
    const n = parseInt(hex.slice(1), 16);
    const r = ((n >> 16) & 255) / 255;
    const g = ((n >> 8) & 255) / 255;
    const b = (n & 255) / 255;
    const max = Math.max(r, g, b);
    const d = max - Math.min(r, g, b);
    let hh = h; // keep the current hue for grays
    if (d) {
      if (max === r) hh = ((g - b) / d) % 6;
      else if (max === g) hh = (b - r) / d + 2;
      else hh = (r - g) / d + 4;
      hh = (hh * 60 + 360) % 360;
    }
    return { h: hh, s: max ? d / max : 0, v: max };
  }

  // Same rule the extension uses for the title/status bar text.
  function textColor(hex) {
    const n = parseInt(hex.slice(1), 16);
    const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
      c /= 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.25 ? '#1e1e1e' : '#ffffff';
  }

  const currentHex = () => hsvToHex(h, s, v);

  function render() {
    const hex = currentHex();
    sv.style.backgroundColor = `hsl(${h}, 100%, 50%)`;
    thumb.style.left = `${s * 100}%`;
    thumb.style.top = `${(1 - v) * 100}%`;
    thumb.style.backgroundColor = hex;
    hue.value = String(Math.round(h));

    preview.classList.toggle('empty', !hasColor);
    if (hasColor) {
      preview.style.backgroundColor = hex;
      preview.style.color = textColor(hex);
      previewText.textContent = hex;
    } else {
      preview.style.backgroundColor = '';
      preview.style.color = '';
      previewText.textContent = 'Nessun colore: scegline uno';
    }

    if (document.activeElement !== hexInput) hexInput.value = hasColor ? hex : '';
    document.querySelectorAll('.swatch').forEach((el) => {
      el.classList.toggle('selected', hasColor && /** @type {HTMLElement} */ (el).dataset.color === hex);
    });
  }

  // Applies the color to the window. While dragging, messages are throttled.
  function send(immediate) {
    hasColor = true;
    render();
    clearTimeout(sendTimer);
    const color = currentHex();
    const post = () => vscode.postMessage({ type: 'set', color });
    if (immediate) post();
    else sendTimer = setTimeout(post, 60);
  }

  function setHex(hex, immediate) {
    ({ h, s, v } = hexToHsv(hex));
    send(immediate);
  }

  // --- Saturation / brightness area -----------------------------------------

  function svFromPointer(e) {
    const rect = sv.getBoundingClientRect();
    s = clamp((e.clientX - rect.left) / rect.width);
    v = 1 - clamp((e.clientY - rect.top) / rect.height);
  }

  sv.addEventListener('pointerdown', (e) => {
    dragging = true;
    sv.setPointerCapture(e.pointerId);
    sv.focus();
    svFromPointer(e);
    send(false);
  });
  sv.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    svFromPointer(e);
    send(false);
  });
  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    send(true);
  };
  sv.addEventListener('pointerup', endDrag);
  sv.addEventListener('pointercancel', endDrag);

  sv.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 0.1 : 0.02;
    const moves = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
    const move = moves[e.key];
    if (!move) return;
    e.preventDefault();
    s = clamp(s + move[0]);
    v = clamp(v + move[1]);
    send(false);
  });

  // --- Hue slider -------------------------------------------------------------

  hue.addEventListener('input', () => {
    h = Number(hue.value);
    send(false);
  });
  hue.addEventListener('change', () => send(true));

  // --- Hex field --------------------------------------------------------------

  hexInput.addEventListener('input', () => {
    const hex = normalizeHex(hexInput.value);
    if (hex && hexInput.value.replace('#', '').length === 6) setHex(hex, false);
  });
  hexInput.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter') return;
    const hex = normalizeHex(hexInput.value);
    if (hex) setHex(hex, true);
    hexInput.select();
  });
  hexInput.addEventListener('blur', render);

  // --- Buttons ----------------------------------------------------------------

  $('random').addEventListener('click', () => vscode.postMessage({ type: 'random' }));
  $('clear').addEventListener('click', () => vscode.postMessage({ type: 'clear' }));

  function renderSwatches(container, items) {
    container.replaceChildren(
      ...items.map(({ color, title }) => {
        const button = document.createElement('button');
        button.className = 'swatch';
        button.dataset.color = color;
        button.title = title;
        button.setAttribute('aria-label', title);
        button.style.backgroundColor = color;
        button.addEventListener('click', () => setHex(color, true));
        return button;
      })
    );
  }

  // --- Messages from the extension -------------------------------------------

  window.addEventListener('message', (event) => {
    const msg = event.data;
    if (!msg || msg.type !== 'state') return;

    renderSwatches(presetsEl, msg.presets.map((p) => ({ color: p.color, title: `${p.name} ${p.color}` })));
    renderSwatches(recentsEl, msg.recents.map((c) => ({ color: c, title: c })));
    recentsTitle.hidden = msg.recents.length === 0;

    if (!dragging) {
      const color = normalizeHex(msg.color);
      if (color && (!hasColor || color !== currentHex())) ({ h, s, v } = hexToHsv(color));
      hasColor = Boolean(color);
    }
    render();
  });

  render();
  vscode.postMessage({ type: 'ready' });
})();
