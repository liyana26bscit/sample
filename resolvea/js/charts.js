/* ==========================================================================
   RESOLVEA — Responsive Interactive SVG Charts (Navy / Light Blue / White)
   ========================================================================== */
window.RSVCharts = (function () {
  function esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* Smooth Dual-Series Area / Line Chart */
  function areaChart(labels, opened, resolved, chartId) {
    const W = 680;
    const H = 250;
    const padL = 38;
    const padR = 16;
    const padT = 18;
    const padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const maxVal = Math.max(...opened, ...resolved, 10) * 1.15;
    const stepX = labels.length > 1 ? plotW / (labels.length - 1) : plotW;

    const toX = (i) => padL + i * stepX;
    const toY = (v) => padT + plotH - (v / maxVal) * plotH;

    function smoothPath(vals) {
      return vals.reduce((acc, v, i) => {
        const x = toX(i);
        const y = toY(v);
        if (i === 0) return `M ${x.toFixed(1)} ${y.toFixed(1)}`;
        const px = toX(i - 1);
        const py = toY(vals[i - 1]);
        const cx = ((px + x) / 2).toFixed(1);
        return `${acc} C ${cx} ${py.toFixed(1)}, ${cx} ${y.toFixed(1)}, ${x.toFixed(1)} ${y.toFixed(1)}`;
      }, '');
    }

    const lineResolved = smoothPath(resolved);
    const areaResolved = `${lineResolved} L ${toX(labels.length - 1).toFixed(1)} ${(padT + plotH).toFixed(1)} L ${toX(0).toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;
    const lineOpened = smoothPath(opened);

    // Y Grid Lines
    const ticks = 4;
    let gridSvg = '';
    for (let t = 0; t <= ticks; t++) {
      const y = padT + (plotH / ticks) * t;
      const val = Math.round(maxVal - (maxVal / ticks) * t);
      gridSvg += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#E3EEF8" stroke-dasharray="${t === ticks ? '0' : '4 4'}" />`;
      gridSvg += `<text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="#7F95AD" font-weight="600">${val}</text>`;
    }

    // X Labels & Hover points
    let pointsSvg = '';
    labels.forEach((lbl, i) => {
      const x = toX(i);
      const yO = toY(opened[i]);
      const yR = toY(resolved[i]);
      pointsSvg += `<text x="${x}" y="${H - 10}" text-anchor="middle" font-size="11.5" fill="#5B728D" font-weight="600">${esc(lbl)}</text>`;
      pointsSvg += `<circle class="chart-pt" cx="${x}" cy="${yO}" r="4" fill="#FFFFFF" stroke="#0A192F" stroke-width="2.2" data-tip-title="${esc(lbl)}" data-tip-body="Opened: ${opened[i]} · Resolved: ${resolved[i]}" />`;
      pointsSvg += `<circle class="chart-pt" cx="${x}" cy="${yR}" r="4.5" fill="#FFFFFF" stroke="#0EA5E9" stroke-width="2.4" data-tip-title="${esc(lbl)}" data-tip-body="Resolved: ${resolved[i]} · Opened: ${opened[i]}" />`;
    });

    return `
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Case volume trend chart">
        <defs>
          <linearGradient id="${chartId}-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.32" />
            <stop offset="100%" stop-color="#38BDF8" stop-opacity="0.02" />
          </linearGradient>
        </defs>
        ${gridSvg}
        <path d="${areaResolved}" fill="url(#${chartId}-grad)" />
        <path d="${lineOpened}" fill="none" stroke="#0A192F" stroke-width="2.2" stroke-dasharray="5 4" stroke-linecap="round" />
        <path d="${lineResolved}" fill="none" stroke="#0EA5E9" stroke-width="2.8" stroke-linecap="round" />
        ${pointsSvg}
      </svg>
    `;
  }

  /* SLA Compliance Bar Chart */
  function slaBarChart(labels, values) {
    const W = 540;
    const H = 220;
    const padL = 40;
    const padR = 14;
    const padT = 18;
    const padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const minV = 88;
    const maxV = 100;
    const slotW = plotW / labels.length;
    const barW = Math.min(38, slotW * 0.56);

    let grid = '';
    [88, 92, 96, 100].forEach((t) => {
      const y = padT + plotH - ((t - minV) / (maxV - minV)) * plotH;
      grid += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="#E3EEF8" stroke-dasharray="${t === 88 ? '0' : '4 4'}" />`;
      grid += `<text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="#7F95AD" font-weight="600">${t}%</text>`;
    });

    let bars = '';
    labels.forEach((lbl, i) => {
      const val = Math.max(minV, Math.min(maxV, values[i]));
      const h = ((val - minV) / (maxV - minV)) * plotH;
      const x = padL + i * slotW + (slotW - barW) / 2;
      const y = padT + plotH - h;
      bars += `<rect class="chart-pt" x="${x}" y="${y}" width="${barW}" height="${h}" rx="7" fill="url(#slaBarGrad)" data-tip-title="${esc(lbl)}" data-tip-body="SLA Compliance: ${values[i]}%" />`;
      bars += `<text x="${x + barW / 2}" y="${H - 10}" text-anchor="middle" font-size="11.5" fill="#5B728D" font-weight="600">${esc(lbl)}</text>`;
    });

    return `
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="SLA compliance chart">
        <defs>
          <linearGradient id="slaBarGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#38BDF8" />
            <stop offset="100%" stop-color="#0A192F" />
          </linearGradient>
        </defs>
        ${grid}
        ${bars}
      </svg>
    `;
  }

  /* Donut Breakdown Chart */
  function donutChart(items, centerValue, centerLabel) {
    const size = 188;
    const r = 70;
    const c = size / 2;
    const circ = 2 * Math.PI * r;
    const total = items.reduce((s, x) => s + x.value, 0) || 1;
    let offset = 0;

    const slices = items.map((item) => {
      const len = (item.value / total) * circ;
      const seg = `<circle class="chart-pt" cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${item.color}" stroke-width="20" stroke-dasharray="${Math.max(len - 2, 0)} ${circ}" stroke-dashoffset="${-offset}" transform="rotate(-90 ${c} ${c})" data-tip-title="${esc(item.label)}" data-tip-body="${item.value} cases (${Math.round((item.value / total) * 100)}%)" />`;
      offset += len;
      return seg;
    }).join('');

    const legend = items.map((item) => `
      <div class="donut-row">
        <span class="donut-row-label">
          <span class="legend-swatch" style="background:${item.color}"></span>
          <span>${esc(item.label)}</span>
        </span>
        <span class="donut-row-val">${item.value}</span>
      </div>
    `).join('');

    return `
      <div class="donut-wrap">
        <div class="donut-svg-box">
          <svg viewBox="0 0 ${size} ${size}" role="img" aria-label="Category breakdown donut chart">
            <circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="#EBF3FA" stroke-width="20" />
            ${slices}
          </svg>
          <div class="donut-center">
            <span class="donut-center-value">${esc(centerValue)}</span>
            <span class="donut-center-label">${esc(centerLabel)}</span>
          </div>
        </div>
        <div class="donut-list">${legend}</div>
      </div>
    `;
  }

  /* Bind Floating Hover Tooltip */
  function bindTooltips(container) {
    const tip = document.getElementById('chartTooltip');
    if (!tip || !container) return;

    container.querySelectorAll('.chart-pt').forEach((el) => {
      el.style.cursor = 'pointer';
      el.addEventListener('mouseenter', (e) => {
        tip.innerHTML = `<strong>${esc(el.dataset.tipTitle || '')}</strong><span>${esc(el.dataset.tipBody || '')}</span>`;
        tip.hidden = false;
        position(e);
      });
      el.addEventListener('mousemove', position);
      el.addEventListener('mouseleave', () => {
        tip.hidden = true;
      });
    });

    function position(e) {
      const pad = 14;
      let left = e.clientX + pad;
      let top = e.clientY - 48;
      if (left + 190 > window.innerWidth) left = e.clientX - 190;
      if (top < 10) top = e.clientY + 18;
      tip.style.left = `${left}px`;
      tip.style.top = `${top}px`;
    }
  }

  return { areaChart, slaBarChart, donutChart, bindTooltips };
})();
