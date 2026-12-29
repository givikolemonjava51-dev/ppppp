// Preview only: switch between colour options. ?colors=orange, purple or electric opens one directly.
(() => {
  const opts = [['brand', 'ბრენდი', ['#142D25', '#A4B5A5', '#D4F54A']], ['orange', '1', ['#0E1836', '#2F5FA7', '#FF6B35']], ['purple', '2', ['#1F3D2B', '#E8DCC4', '#8B5CF6']], ['electric', '3', ['#172554', '#3455F5', '#DDFB42']]];
  const store = v => { try { return v ? localStorage.setItem('colors', v) : localStorage.getItem('colors'); } catch { return null; } };
  const q = new URLSearchParams(location.search).get('colors'); if (q) store(q);
  const set = v => { document.documentElement.dataset.colors = v; store(v); document.querySelectorAll('.colors button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); };
  set(q || store() || 'brand');
  addEventListener('DOMContentLoaded', () => {
    const bar = document.createElement('div'); bar.className = 'colors'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'ფერები');
    bar.innerHTML = opts.map(([v, n, c]) => `<button type="button" data-v="${v}"><i>${c.map(x => `<b style="background:${x}"></b>`).join('')}</i>${n}</button>`).join('');
    bar.onclick = e => { const b = e.target.closest('button'); if (b) set(b.dataset.v); };
    document.body.append(bar); set(document.documentElement.dataset.colors);
  });
})();
