// 조각 서랍 — 생식세포 조각을 끌어 SVG의 빈 원([data-slot])에 넣기 (마우스·터치, 누르고 원 누르기도 됨)
export function makeTray(ctx, { trayEl, svg, enabled, onPlace, onClickSlot }) {
  let sel = null, drag = null, items = [], hint = '';
  const html = p => p.replace(/([A-Z])/g, '<b>$1</b>');

  function render(list, h) {
    items = list; hint = h;
    trayEl.innerHTML = `<span class="tl">${h}</span>` + list.map(p => `<button class="btn piece${sel === p ? ' sel' : ''}" data-p="${p}" aria-pressed="${sel === p}" aria-label="생식세포 조각 ${p}">${html(p)}</button>`).join('');
    trayEl.classList.toggle('off', !enabled());
  }
  const refresh = () => render(items, hint);
  function slotAt(x, y) {
    const el = document.elementFromPoint(x, y);
    return el && el.closest && svg.contains(el) ? el.closest('[data-slot]') : null;
  }
  let hoverEl = null;
  function setHover(el) { if (hoverEl === el) return; hoverEl && hoverEl.classList.remove('hover'); hoverEl = el; el && el.classList.add('hover'); }

  trayEl.addEventListener('pointerdown', e => {
    const b = e.target.closest('.piece');
    if (!b || ctx.app.locked) return;
    if (!enabled()) { ctx.sfx.wrong(); ctx.shake(trayEl); return; }
    e.preventDefault();
    const r = b.getBoundingClientRect();
    const g = b.cloneNode(true); g.classList.add('ghost'); g.classList.remove('sel');
    g.style.width = r.width + 'px'; g.style.height = r.height + 'px';
    const lift = e.pointerType === 'touch' ? 50 : 0;
    drag = { p: b.dataset.p, b, g, x0: e.clientX, y0: e.clientY, lift, moved: false, home: r, id: e.pointerId };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
  });
  function place(x, y) {
    const g = drag.g;
    g.style.left = (x - g.offsetWidth / 2) + 'px'; g.style.top = (y - drag.lift - g.offsetHeight / 2) + 'px';
  }
  function move(e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 6) {
      drag.moved = true; document.body.appendChild(drag.g); ctx.sfx.tok();
    }
    if (!drag.moved) return;
    place(e.clientX, e.clientY);
    setHover(slotAt(e.clientX, e.clientY - drag.lift));
  }
  function finish() {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', cancel);
    setHover(null);
  }
  function bounceHome(g, home) {
    g.classList.add('back');
    g.style.left = home.left + 'px'; g.style.top = home.top + 'px';
    setTimeout(() => g.remove(), 360);
  }
  function up(e) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null; finish();
    if (!d.moved) {   // 누르기 → 고르기
      sel = sel === d.p ? null : d.p; ctx.sfx.tok(); refresh();
      return;
    }
    const slot = slotAt(e.clientX, e.clientY - d.lift);
    if (slot && !ctx.app.locked) {
      const ok = onPlace(d.p, slot.dataset.slot);
      if (ok) { d.g.remove(); return; }
    }
    bounceHome(d.g, d.home);
  }
  function cancel() { if (!drag) return; const d = drag; drag = null; finish(); d.g.remove(); }

  svg.addEventListener('click', e => {
    if (ctx.app.locked) return;
    const slot = e.target.closest('[data-slot]'); if (!slot) return;
    if (sel && enabled()) {
      const ok = onPlace(sel, slot.dataset.slot);
      if (ok) { sel = null; refresh(); }
    } else onClickSlot && onClickSlot(slot.dataset.slot);
  });

  return {
    render, refresh,
    clearSel() { if (sel) { sel = null; refresh(); return true; } return false; },
    cancel,
    get sel() { return sel; },
  };
}
