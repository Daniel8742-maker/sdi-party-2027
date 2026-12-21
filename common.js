// 恆達尾牙有獎徵答 — 共用設定與工具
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

const RAM_SVG = `<svg viewBox="0 0 200 200" fill="none" stroke="currentColor" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">
<circle cx="100" cy="104" r="92" stroke-width="1.5" stroke-dasharray="2 6" opacity=".7"/>
<circle cx="100" cy="104" r="74" stroke-width="1.5" opacity=".45"/>
<path d="M100 14v34M83 31h34M88 19l24 24M112 19l-24 24" stroke-width="2"/>
<circle cx="100" cy="31" r="6" fill="currentColor" stroke="none"/>
<path d="M78 72c-4-26-30-36-46-24-18 14-12 44 10 52"/>
<path d="M66 86c-4-12-16-16-24-10-8 6-4 20 8 24"/>
<path d="M122 72c4-26 30-36 46-24 18 14 12 44-10 52"/>
<path d="M134 86c4-12 16-16 24-10 8 6 4 20-8 24"/>
<path d="M78 72h44l14 12 30-6-30 26-12 50-24 16-24-16-12-50-30-26 30 6z"/>
<path d="M80 108l12 7M120 108l-12 7M92 146l8 5 8-5M100 151v8"/>
</svg>`;

function stageLabel(info) {
  if (!info) return '';
  return `第 ${info.round_no} 回合${info.round_name ? '「' + info.round_name + '」' : ''} · 第 ${info.stage} 關／共 ${info.stage_total} 關`;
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
    <div class="k1">${newRound ? '新回合開始' : '第 ' + info.round_no + ' 回合' + (info.round_name ? '「' + esc(info.round_name) + '」' : '')}</div>
    <div class="k2">${newRound ? '第 ' + info.round_no + ' 回合<br>' + esc(info.round_name || '') : '第 ' + info.stage + ' 關'}</div>
    <div class="k3">${newRound ? '第 1 關 · ' : '共 ' + info.stage_total + ' 關 · '}${TYPE_NAMES[type] || ''}</div>
    <div class="k4">${TYPE_HINT[type] || ''}</div></div>`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), ms + 600);
}
