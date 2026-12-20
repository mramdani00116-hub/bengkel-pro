/* BengkelPro Red Edition — Zero-dependency interactive charts */
(() => {
  'use strict';

  const fmtNum = (n) => new Intl.NumberFormat('id-ID').format(Number(n || 0));
  const fmtRp = (n) => 'Rp ' + fmtNum(Math.round(Number(n || 0)));

  let tooltip = null;
  function getTooltip() {
    if (!tooltip) {
      tooltip = document.createElement('div');
      tooltip.className = 'bp-chart-tooltip';
      tooltip.setAttribute('role', 'status');
      document.body.appendChild(tooltip);
    }
    return tooltip;
  }

  function showTip(e, html) {
    const tip = getTooltip();
    tip.innerHTML = html;
    tip.classList.add('visible');
    const pad = 12;
    const x = Math.min(window.innerWidth - tip.offsetWidth - pad, e.clientX + 14);
    const y = Math.max(pad, e.clientY - tip.offsetHeight - 12);
    tip.style.left = x + 'px';
    tip.style.top = y + 'px';
  }

  function hideTip() {
    if (tooltip) tooltip.classList.remove('visible');
  }

  function esc(str) {
    return String(str ?? '').replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function renderBarGroup(el, cfg) {
    const labels = cfg.labels || [];
    const series = cfg.series || [];
    if (!labels.length || !series.length) return;

    const maxVal = Math.max(
      1,
      ...series.flatMap((s) => (s.values || []).map((v) => Number(v || 0)))
    );
    const niceMax = Math.ceil(maxVal / Math.max(1, Math.pow(10, Math.floor(Math.log10(maxVal))) / 2)) *
      Math.max(1, Math.pow(10, Math.floor(Math.log10(maxVal))) / 2);
    const topMax = Math.max(maxVal, niceMax || maxVal);

    const W = 640, H = 250;
    const padL = 44, padR = 16, padT = 18, padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const ticks = 4;

    let svg = `<svg viewBox="0 0 ${W} ${H}" class="bp-svg-chart" role="img" aria-label="${esc(cfg.title || 'Grafik')}">`;
    svg += `<defs>
      <linearGradient id="bpGradRed" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#e72a46"/><stop offset="100%" stop-color="#b40b27"/></linearGradient>
      <linearGradient id="bpGradGreen" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#2eb886"/><stop offset="100%" stop-color="#18815d"/></linearGradient>
      <linearGradient id="bpGradBlue" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#4e8ce0"/><stop offset="100%" stop-color="#2d63b0"/></linearGradient>
    </defs>`;

    for (let i = 0; i <= ticks; i++) {
      const y = padT + (plotH * i) / ticks;
      const val = Math.round(topMax * (1 - i / ticks));
      svg += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" class="bp-grid-line"/>`;
      svg += `<text x="${padL - 8}" y="${y + 4}" text-anchor="end" class="bp-axis-text">${fmtNum(val)}</text>`;
    }

    const groupW = plotW / labels.length;
    const barGap = 6;
    const maxBarW = 30;
    const totalBarsW = Math.min(groupW * 0.7, series.length * maxBarW + (series.length - 1) * barGap);
    const barW = Math.max(8, (totalBarsW - (series.length - 1) * barGap) / series.length);

    labels.forEach((lbl, idx) => {
      const cx = padL + groupW * idx + groupW / 2;
      const startX = cx - (series.length * barW + (series.length - 1) * barGap) / 2;
      series.forEach((s, sIdx) => {
        const val = Number((s.values || [])[idx] || 0);
        const h = (val / topMax) * plotH;
        const x = startX + sIdx * (barW + barGap);
        const y = padT + plotH - h;
        const fill = s.fill || (sIdx === 0 ? 'url(#bpGradRed)' : 'url(#bpGradGreen)');
        const extra = s.extra && s.extra[idx] ? s.extra[idx] : '';
        svg += `<rect class="bp-bar" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(0, h).toFixed(1)}" rx="5" fill="${fill}" data-tip-title="${esc(lbl)}" data-tip-label="${esc(s.name)}" data-tip-val="${fmtNum(val)} ${esc(cfg.unit || '')}" data-tip-extra="${esc(extra)}"/>`;
      });
      svg += `<text x="${cx.toFixed(1)}" y="${H - 10}" text-anchor="middle" class="bp-axis-label">${esc(lbl)}</text>`;
    });

    svg += '</svg>';

    let legend = '<div class="bp-legend">';
    series.forEach((s) => {
      legend += `<span><i style="background:${esc(s.color || '#d41935')}"></i>${esc(s.name)}</span>`;
    });
    legend += '</div>';

    el.innerHTML = svg + legend;
    el.querySelectorAll('.bp-bar').forEach((bar) => {
      bar.addEventListener('mousemove', (e) => {
        const extra = bar.dataset.tipExtra ? `<div class="bp-tip-sub">${esc(bar.dataset.tipExtra)}</div>` : '';
        showTip(e, `<strong>${esc(bar.dataset.tipTitle)}</strong><div>${esc(bar.dataset.tipLabel)}: <b>${esc(bar.dataset.tipVal)}</b></div>${extra}`);
      });
      bar.addEventListener('mouseleave', hideTip);
    });
  }

  function renderHBar(el, cfg) {
    const items = cfg.items || [];
    if (!items.length) return;
    const maxVal = Math.max(1, ...items.map((it) => Number(it.value || 0)));

    const wrap = document.createElement('div');
    wrap.className = 'bp-hbar-list';

    items.forEach((it, idx) => {
      const val = Number(it.value || 0);
      const pct = Math.max(4, Math.round((val / maxVal) * 100));
      const row = document.createElement('div');
      row.className = 'bp-hbar-row';
      row.innerHTML = `
        <div class="bp-hbar-head">
          <div class="bp-hbar-title">
            <span class="bp-rank">#${idx + 1}</span>
            <div>
              <strong>${esc(it.label)}</strong>
              ${it.sub ? `<small>${esc(it.sub)}</small>` : ''}
            </div>
          </div>
          <div class="bp-hbar-val">${fmtNum(val)} <span>${esc(cfg.unit || 'unit')}</span></div>
        </div>
        <div class="bp-hbar-track">
          <div class="bp-hbar-fill ${it.tone ? 'tone-' + esc(it.tone) : ''}" style="width:${pct}%"></div>
        </div>
      `;
      row.addEventListener('mousemove', (e) => {
        const money = it.revenue !== undefined ? `<div class="bp-tip-sub">Nilai: ${fmtRp(it.revenue)}</div>` : '';
        const extra = it.extra ? `<div class="bp-tip-sub">${esc(it.extra)}</div>` : '';
        showTip(e, `<strong>${esc(it.label)}</strong><div>Keluar: <b>${fmtNum(val)} ${esc(cfg.unit || 'unit')}</b></div>${money}${extra}`);
      });
      row.addEventListener('mouseleave', hideTip);
      wrap.appendChild(row);
    });

    el.replaceChildren(wrap);
  }

  function renderDonut(el, cfg) {
    const items = cfg.items || [];
    if (!items.length) return;
    const total = items.reduce((acc, it) => acc + Number(it.value || 0), 0) || 1;
    const palette = {
      'Baru': '#3974c4',
      'Dikonfirmasi': '#b67b20',
      'Diproses': '#d41935',
      'Selesai': '#18815d',
      'Dibatalkan': '#828594'
    };

    const size = 180, cx = 90, cy = 90, r = 64, stroke = 22;
    const circ = 2 * Math.PI * r;
    let offset = 0;

    let svg = `<svg viewBox="0 0 ${size} ${size}" class="bp-donut-svg" role="img" aria-label="${esc(cfg.title || 'Distribusi')}">`;
    items.forEach((it, idx) => {
      const val = Number(it.value || 0);
      const frac = val / total;
      const dash = frac * circ;
      const color = it.color || palette[it.label] || ['#d41935', '#3974c4', '#18815d', '#b67b20', '#828594'][idx % 5];
      svg += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-dasharray="${dash.toFixed(2)} ${circ.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})" class="bp-donut-seg" data-tip-label="${esc(it.label)}" data-tip-val="${fmtNum(val)} (${Math.round(frac * 100)}%)"/>`;
      offset += dash;
    });
    svg += `<text x="${cx}" y="${cy - 2}" text-anchor="middle" class="bp-donut-total">${fmtNum(total)}</text>`;
    svg += `<text x="${cx}" y="${cy + 16}" text-anchor="middle" class="bp-donut-sub">${esc(cfg.centerLabel || 'Total')}</text>`;
    svg += '</svg>';

    let legend = '<div class="bp-donut-legend">';
    items.forEach((it, idx) => {
      const val = Number(it.value || 0);
      const color = it.color || palette[it.label] || ['#d41935', '#3974c4', '#18815d', '#b67b20', '#828594'][idx % 5];
      legend += `<div class="bp-donut-item"><span class="bp-dot" style="background:${color}"></span><span class="bp-dl-name">${esc(it.label)}</span><strong>${fmtNum(val)}</strong></div>`;
    });
    legend += '</div>';

    el.innerHTML = `<div class="bp-donut-wrap">${svg}${legend}</div>`;
    el.querySelectorAll('.bp-donut-seg').forEach((seg) => {
      seg.addEventListener('mousemove', (e) => {
        showTip(e, `<strong>${esc(seg.dataset.tipLabel)}</strong><div>Jumlah: <b>${esc(seg.dataset.tipVal)}</b></div>`);
      });
      seg.addEventListener('mouseleave', hideTip);
    });
  }

  function init() {
    document.querySelectorAll('[data-chart]').forEach((el) => {
      let cfg = {};
      try {
        cfg = JSON.parse(el.dataset.chart || '{}');
      } catch {
        return;
      }
      if (cfg.type === 'bar-group') renderBarGroup(el, cfg);
      else if (cfg.type === 'hbar') renderHBar(el, cfg);
      else if (cfg.type === 'donut') renderDonut(el, cfg);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
