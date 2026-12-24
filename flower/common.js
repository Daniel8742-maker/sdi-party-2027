// 永生花玻璃香氛杯有獎搶答 — 共用設定與工具
const SB_URL = 'https://rtvttsneuiismkxazwnw.supabase.co';
const SB_KEY = 'sb_publishable_bWljDFvYt8BTb1cWU0E1Kg_-NvzObYx';

let clockOffset = 0; // server time - local time (ms)

async function rpc(fn, args) {
  const t0 = Date.now();
  const r = await fetch(SB_URL + '/rest/v1/rpc/' + fn, {
    method: 'POST',
    headers: { apikey: SB_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(args || {})
  });
  if (!r.ok) throw new Error('連線錯誤 ' + r.status);
  const data = await r.json();
  if (data && data.now) {
    const t1 = Date.now();
    clockOffset = Date.parse(data.now) - (t0 + t1) / 2;
  }
  return data;
}

function serverNow() { return Date.now() + clockOffset; }

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const LETTERS = 'ABCDEFGH';
const TYPE_NAMES = { single: '單選題', multi: '多選題', tf: '是非題', open: '問答題' };

const RAM_SVG = `<svg viewBox="0 0 200 200" aria-hidden="true">
<circle cx="100" cy="100" r="94" fill="none" stroke="#c9a55b" stroke-width="1.5" stroke-dasharray="2 6"/>
<path d="M100 170 C40 128 22 92 40 64 C56 40 88 44 100 70 C112 44 144 40 160 64 C178 92 160 128 100 170Z" fill="#fffdf8" stroke="#d6c7a6" stroke-width="10" stroke-linecap="round" stroke-dasharray="0.1 13"/>
<path d="M100 170 C40 128 22 92 40 64 C56 40 88 44 100 70 C112 44 144 40 160 64 C178 92 160 128 100 170Z" fill="none" stroke="#c9a55b" stroke-width="1.2"/>
<g fill="#a9c97f" stroke="#6c8f4e" stroke-width="1.2">
<ellipse cx="64" cy="92" rx="15" ry="9" transform="rotate(-30 64 92)"/><ellipse cx="80" cy="118" rx="14" ry="8" transform="rotate(25 80 118)"/>
<ellipse cx="132" cy="84" rx="15" ry="9" transform="rotate(30 132 84)"/><ellipse cx="140" cy="108" rx="13" ry="8" transform="rotate(-20 140 108)"/>
<ellipse cx="108" cy="132" rx="12" ry="7" transform="rotate(-35 108 132)"/></g>
<g fill="#6e3a8e"><circle cx="118" cy="114" r="4"/><circle cx="125" cy="120" r="4"/><circle cx="114" cy="122" r="4"/><circle cx="122" cy="128" r="3.5"/><circle cx="129" cy="112" r="3.5"/></g>
<g fill="#fff" stroke="#e4cf8c" stroke-width="1"><circle cx="96" cy="104" r="9"/><circle cx="138" cy="96" r="7"/><circle cx="74" cy="104" r="6"/></g>
<g fill="#b48fd0"><circle cx="104" cy="88" r="2.5"/><circle cx="110" cy="92" r="2.5"/><circle cx="86" cy="126" r="2.5"/></g>
<path d="M100 64v-14M100 50c-6-8-2-16 0-20 2 4 6 12 0 20Z" fill="#f2c45a" stroke="#c9a55b" stroke-width="1"/>
</svg>`;

function stageLabel(info) {
  if (!info) return '';
  return `第 ${info.round_no} 關${info.round_name ? '「' + info.round_name + '」' : ''} · 第 ${info.stage} 題／共 ${info.stage_total} 題`;
}
function top3Html(list, me) {
  const medal = ['🥇 冠軍', '🥈 亞軍', '🥉 季軍'];
  if (!list || !list.length) return '<p class="muted" style="margin:0;text-align:center">這題沒有人答對</p>';
  return `<div class="top3">${list.map((t, i) => `<div class="win ${i === 0 ? 'g' : ''}"><div class="m">${medal[i]}${t.ms != null ? ' · ' + (t.ms / 1000).toFixed(1) + ' 秒' : ''}</div><div class="n flash" style="animation-delay:${i * .15}s">${esc(t.name)}${me && t.name === me ? '（你）' : ''}</div></div>`).join('')}</div>`;
}

const TYPE_HINT = {
  single: '只有一個答案，相信你的直覺！',
  multi: '小心！正解可能不只一個 😏',
  tf: '對還是錯？五五波，賭一把！',
  open: '動動手指，打出你的神回覆！'
};

// 每題之間的過場動畫；ms 為停留時間
function showTransition(info, type, ms) {
  if (!info) return;
  try { if (matchMedia('(prefers-reduced-motion: reduce)').matches) ms = 1200; } catch (e) {}
  const old = document.querySelector('.trans'); if (old) old.remove();
  const newRound = info.stage === 1;
  const el = document.createElement('div');
  el.className = 'trans';
  el.style.setProperty('--dur', (ms / 1000) + 's');
  const sparks = Array.from({ length: 18 }, (_, i) => `<i class="spark" style="--a:${i * 20}deg;--r:${30 + (i % 3) * 10}vmin;--d:${(i % 6) * .08}s"></i>`).join('');
  el.innerHTML = `<div class="rays"></div><div class="ring"></div>${sparks}<div class="box">
    <div class="k1">${newRound ? '新的一關開始' : '第 ' + info.round_no + ' 關' + (info.round_name ? '「' + esc(info.round_name) + '」' : '')}</div>
    <div class="k2">${newRound ? '第 ' + info.round_no + ' 關<br>' + esc(info.round_name || '') : '第 ' + info.stage + ' 題'}</div>
    <div class="k3">${newRound ? '第 1 題 · ' : '共 ' + info.stage_total + ' 題 · '}${TYPE_NAMES[type] || ''}</div>
    <div class="k4">${TYPE_HINT[type] || ''}</div></div>`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), ms + 600);
}
