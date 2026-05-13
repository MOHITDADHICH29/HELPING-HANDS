/**
 * Helping Hands — electricity hub (client-side only; persists to localStorage)
 */
(function () {
  'use strict';

  var STORAGE_KEY = 'hh_electricity_state_v1';

  function defaultState() {
    return {
      readings: [],
      slabs: [
        { upto: 100, rate: 4.5 },
        { upto: 300, rate: 7.0 },
        { upto: 999999, rate: 9.5 },
      ],
      appliances: [
        { name: 'LED tube 18W', watts: 18, hours: 6, qty: 4 },
        { name: 'Refrigerator (inverter)', watts: 120, hours: 8, qty: 1 },
        { name: 'Ceiling fan 75W', watts: 75, hours: 10, qty: 2 },
      ],
    };
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      var s = JSON.parse(raw);
      if (!s.readings || !Array.isArray(s.readings)) s.readings = [];
      if (!s.slabs || !Array.isArray(s.slabs)) s.slabs = defaultState().slabs;
      if (!s.appliances || !Array.isArray(s.appliances)) s.appliances = defaultState().appliances;
      return s;
    } catch (e) {
      return defaultState();
    }
  }

  function saveState(state) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  var state = loadState();

  function $(sel) {
    return document.querySelector(sel);
  }

  function $all(sel) {
    return Array.prototype.slice.call(document.querySelectorAll(sel));
  }

  function sortReadings() {
    state.readings.sort(function (a, b) {
      return new Date(a.date) - new Date(b.date);
    });
  }

  function daysBetween(d1, d2) {
    var ms = Math.abs(new Date(d2) - new Date(d1));
    return Math.max(1, Math.round(ms / 86400000));
  }

  function formatDisplayDate(iso) {
    try {
      var d = new Date(iso + 'T12:00:00');
      return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
    } catch (e) {
      return iso;
    }
  }

  function updateMeterShell() {
    var empty = $('#meter-empty');
    var content = $('#meter-content');
    var pill = $('#meter-count-pill');
    if (!empty || !content || !pill) return;
    var n = state.readings.length;
    pill.textContent = String(n);
    if (n === 0) {
      empty.classList.remove('hh-hidden');
      content.classList.add('hh-hidden');
    } else {
      empty.classList.add('hh-hidden');
      content.classList.remove('hh-hidden');
    }
  }

  function renderReadingsTable() {
    var tbody = document.querySelector('#readings-table tbody');
    tbody.innerHTML = '';
    sortReadings();
    state.readings.forEach(function (r, idx) {
      var prev = idx > 0 ? state.readings[idx - 1] : null;
      var units = prev ? (r.reading - prev.reading).toFixed(2) : '—';
      var days = prev ? daysBetween(prev.date, r.date) : '—';
      var tr = document.createElement('tr');
      tr.className = idx % 2 === 0 ? 'elec-tr-even' : 'elec-tr-odd';
      tr.innerHTML =
        '<td class="elec-td-date">' +
        formatDisplayDate(r.date) +
        '</td><td class="elec-td-num">' +
        Number(r.reading).toLocaleString(undefined, { maximumFractionDigits: 2 }) +
        '</td><td class="elec-td-delta">' +
        units +
        '</td><td class="elec-td-num">' +
        days +
        '</td><td class="elec-td-action"><button type="button" class="elec-btn-remove" data-del="' +
        r.id +
        '" title="Remove reading">×</button></td>';
      tbody.appendChild(tr);
    });
    tbody.querySelectorAll('[data-del]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-del');
        state.readings = state.readings.filter(function (x) {
          return String(x.id) !== id;
        });
        saveState(state);
        renderReadingsTable();
        drawChart();
        renderMeterStats();
        updateChartLegend();
      });
    });
    updateMeterShell();
  }

  function drawChart() {
    var canvas = $('#usage-chart');
    if (!canvas) return;
    var ctx = canvas.getContext('2d');
    var dpr = window.devicePixelRatio || 1;
    var rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var w = rect.width;
    var h = rect.height;
    ctx.clearRect(0, 0, w, h);

    var padL = 44;
    var padR = 16;
    var padT = 16;
    var padB = 36;
    var chartW = w - padL - padR;
    var chartH = h - padT - padB;

    sortReadings();
    var bars = [];
    for (var i = 1; i < state.readings.length; i++) {
      var u = state.readings[i].reading - state.readings[i - 1].reading;
      if (u >= 0) bars.push({ v: u, idx: i });
    }

    ctx.fillStyle = '#0f1629';
    ctx.fillRect(0, 0, w, h);

    if (bars.length === 0) {
      ctx.fillStyle = '#64748b';
      ctx.font = '500 14px DM Sans, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Add a second reading to unlock the trend chart.', w / 2, h / 2);
      ctx.textAlign = 'left';
      return;
    }

    var max = Math.max.apply(
      null,
      bars.map(function (b) {
        return b.v;
      })
    );
    var maxY = max * 1.08 || 1;

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
    ctx.lineWidth = 1;
    var gridN = 4;
    for (var g = 0; g <= gridN; g++) {
      var gy = padT + (chartH * g) / gridN;
      ctx.beginPath();
      ctx.moveTo(padL, gy);
      ctx.lineTo(padL + chartW, gy);
      ctx.stroke();
      var val = maxY * (1 - g / gridN);
      ctx.fillStyle = '#64748b';
      ctx.font = '11px DM Sans, system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(val < 10 ? val.toFixed(1) : Math.round(val), padL - 8, gy + 4);
    }
    ctx.textAlign = 'left';

    var gap = 8;
    var bw = (chartW - gap * (bars.length - 1)) / bars.length;
    bw = Math.max(12, Math.min(48, bw));

    bars.forEach(function (b, j) {
      var bh = (chartH * b.v) / maxY;
      var x = padL + j * (bw + gap);
      var y = padT + chartH - bh;
      var grd = ctx.createLinearGradient(0, y, 0, y + bh);
      grd.addColorStop(0, '#7dd3fc');
      grd.addColorStop(1, '#2dd4bf');
      ctx.fillStyle = grd;
      if (ctx.roundRect) {
        ctx.beginPath();
        ctx.roundRect(x, y, bw, bh, 6);
        ctx.fill();
      } else {
        ctx.fillRect(x, y, bw, bh);
      }
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 11px DM Sans, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(b.v < 100 ? b.v.toFixed(1) : Math.round(b.v), x + bw / 2, y - 6);
      ctx.textAlign = 'left';
    });

    ctx.fillStyle = '#64748b';
    ctx.font = '10px DM Sans, system-ui, sans-serif';
    ctx.textAlign = 'center';
    bars.forEach(function (b, j) {
      var short = 'P' + (j + 1);
      var x = padL + j * (bw + gap) + bw / 2;
      ctx.fillText(short, x, h - 12);
    });
    ctx.textAlign = 'left';
  }

  function updateChartLegend() {
    var el = $('#chart-legend');
    if (!el) return;
    sortReadings();
    var n = state.readings.length - 1;
    if (n <= 0) {
      el.textContent = '';
      return;
    }
    el.innerHTML =
      '<span class="elec-legend-dot"></span> Each bar is <strong>kWh used</strong> between two consecutive readings (P1 = first interval, left to right by time).';
  }

  function renderMeterStats() {
    var el = $('#meter-stats');
    sortReadings();
    if (state.readings.length < 2) {
      el.innerHTML =
        '<div class="elec-kpi-card elec-kpi-card--muted"><span class="elec-kpi-card__ic" aria-hidden="true">📊</span><div><div class="elec-kpi-card__label">Trend</div><div class="elec-kpi-card__val">Waiting</div><div class="elec-kpi-card__sub">Add one more reading for averages</div></div></div>';
      return;
    }
    var last = state.readings[state.readings.length - 1];
    var prev = state.readings[state.readings.length - 2];
    var units = last.reading - prev.reading;
    var days = daysBetween(prev.date, last.date);
    var perDay = units / days;
    var co2 = units * 0.82;
    el.innerHTML =
      '<div class="elec-kpi-card"><span class="elec-kpi-card__ic" aria-hidden="true">⚡</span><div><div class="elec-kpi-card__label">Last period</div><div class="elec-kpi-card__val">' +
      units.toFixed(1) +
      '</div><div class="elec-kpi-card__sub">kWh between readings</div></div></div>' +
      '<div class="elec-kpi-card"><span class="elec-kpi-card__ic" aria-hidden="true">📅</span><div><div class="elec-kpi-card__label">Daily average</div><div class="elec-kpi-card__val">' +
      perDay.toFixed(2) +
      '</div><div class="elec-kpi-card__sub">kWh / day over ' +
      days +
      ' days</div></div></div>' +
      '<div class="elec-kpi-card"><span class="elec-kpi-card__ic" aria-hidden="true">🌿</span><div><div class="elec-kpi-card__label">CO₂ (approx.)</div><div class="elec-kpi-card__val">' +
      co2.toFixed(0) +
      '</div><div class="elec-kpi-card__sub">kg · grid factor ~0.82</div></div></div>';
  }

  function showReadingError(msg) {
    var e = $('#reading-error');
    if (!msg) {
      e.classList.add('hh-hidden');
      e.textContent = '';
    } else {
      e.textContent = msg;
      e.classList.remove('hh-hidden');
    }
  }

  $('#btn-add-reading').addEventListener('click', function () {
    showReadingError('');
    var dateIn = $('#reading-date').value;
    var valIn = parseFloat($('#reading-value').value);
    if (!dateIn) {
      showReadingError('Pick a date.');
      return;
    }
    if (isNaN(valIn) || valIn < 0) {
      showReadingError('Enter a valid cumulative meter reading.');
      return;
    }
    sortReadings();
    if (state.readings.length) {
      var last = state.readings[state.readings.length - 1];
      if (valIn < last.reading) {
        showReadingError('New reading must be ≥ previous reading (or reset readings after a meter change).');
        return;
      }
    }
    state.readings.push({
      id: String(Date.now()),
      date: dateIn,
      reading: Math.round(valIn * 100) / 100,
    });
    saveState(state);
    $('#reading-value').value = '';
    renderReadingsTable();
    drawChart();
    renderMeterStats();
    updateChartLegend();
  });

  $('#btn-clear-readings').addEventListener('click', function () {
    if (confirm('Remove all meter readings from this browser?')) {
      state.readings = [];
      saveState(state);
      renderReadingsTable();
      drawChart();
      renderMeterStats();
      updateChartLegend();
    }
  });

  $('#btn-export').addEventListener('click', function () {
    var blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'helpinghands-electricity-backup.json';
    a.click();
    URL.revokeObjectURL(a.href);
  });

  $('#import-file').addEventListener('change', function (ev) {
    var f = ev.target.files[0];
    if (!f) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var o = JSON.parse(reader.result);
        if (o.readings) {
          state.readings = o.readings.map(function (r, i) {
            return {
              id: r.id || 'imp-' + i + '-' + Date.now(),
              date: r.date,
              reading: Number(r.reading),
            };
          });
        }
        if (o.slabs) state.slabs = o.slabs;
        if (o.appliances) state.appliances = o.appliances;
        saveState(state);
        renderReadingsTable();
        drawChart();
        renderMeterStats();
        updateChartLegend();
        renderSlabRows();
        renderApplianceRows();
        recalcAppliances();
      } catch (err) {
        alert('Invalid JSON file.');
      }
      ev.target.value = '';
    };
    reader.readAsText(f);
  });

  function progressiveSlabCost(units, slabs) {
    var sorted = slabs
      .map(function (s) {
        return { upto: Number(s.upto), rate: Number(s.rate) };
      })
      .filter(function (s) {
        return s.upto > 0 && s.rate >= 0;
      })
      .sort(function (a, b) {
        return a.upto - b.upto;
      });
    var remaining = units;
    var cost = 0;
    var prevCeil = 0;
    var lines = [];
    for (var i = 0; i < sorted.length && remaining > 0; i++) {
      var ceil = sorted[i].upto;
      var tierWidth = ceil - prevCeil;
      if (tierWidth <= 0) {
        prevCeil = ceil;
        continue;
      }
      var take = Math.min(remaining, tierWidth);
      var c = take * sorted[i].rate;
      cost += c;
      lines.push(
        'Tier ' +
          (prevCeil + 1) +
          '–' +
          ceil +
          ' kWh: ' +
          take.toFixed(2) +
          ' kWh × ₹' +
          sorted[i].rate +
          ' = ₹' +
          c.toFixed(2)
      );
      remaining -= take;
      prevCeil = ceil;
    }
    if (remaining > 0) {
      lines.push(
        'Warning: ' + remaining.toFixed(2) + ' kWh beyond last slab — raise the final “up to” value.'
      );
    }
    return { cost: cost, lines: lines };
  }

  function renderSlabRows() {
    var host = $('#slab-rows');
    host.innerHTML = '';
    state.slabs.forEach(function (s, i) {
      var row = document.createElement('div');
      row.className = 'elec-slab-row';
      row.innerHTML =
        '<div><label class="hh-label">Up to kWh (use 999999 for “rest”)</label><input class="hh-input slab-upto" data-i="' +
        i +
        '" type="number" min="1" step="1" value="' +
        s.upto +
        '" /></div>' +
        '<div><label class="hh-label">₹/kWh</label><input class="hh-input slab-rate" data-i="' +
        i +
        '" type="number" min="0" step="0.01" value="' +
        s.rate +
        '" /></div>' +
        '<div style="grid-column:1/-1;text-align:right"><button type="button" class="hh-btn hh-btn--ghost slab-del" data-i="' +
        i +
        '" style="padding:6px 12px">Remove</button></div>';
      host.appendChild(row);
    });
    host.querySelectorAll('.slab-upto').forEach(function (inp) {
      inp.addEventListener('change', function () {
        var i = parseInt(inp.getAttribute('data-i'), 10);
        state.slabs[i].upto = parseFloat(inp.value) || 0;
        saveState(state);
      });
    });
    host.querySelectorAll('.slab-rate').forEach(function (inp) {
      inp.addEventListener('change', function () {
        var i = parseInt(inp.getAttribute('data-i'), 10);
        state.slabs[i].rate = parseFloat(inp.value) || 0;
        saveState(state);
      });
    });
    host.querySelectorAll('.slab-del').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var i = parseInt(btn.getAttribute('data-i'), 10);
        state.slabs.splice(i, 1);
        if (!state.slabs.length) state.slabs = defaultState().slabs;
        saveState(state);
        renderSlabRows();
      });
    });
  }

  $('#btn-add-slab').addEventListener('click', function () {
    state.slabs.push({ upto: 999999, rate: 10 });
    saveState(state);
    renderSlabRows();
  });

  $('#bill-mode').addEventListener('change', function () {
    var slab = $('#bill-mode').value === 'slab';
    $('#slab-options').classList.toggle('hh-hidden', !slab);
    $('#flat-options').classList.toggle('hh-hidden', slab);
  });

  $('#btn-calc-bill').addEventListener('click', function () {
    var units = parseFloat($('#bill-units').value);
    if (isNaN(units) || units < 0) {
      alert('Enter units (kWh) to price.');
      return;
    }
    var fixed = parseFloat($('#fixed-charges').value) || 0;
    var taxPct = parseFloat($('#tax-percent').value) || 0;
    var energy = 0;
    var lines = [];
    if ($('#bill-mode').value === 'flat') {
      var rate = parseFloat($('#flat-rate').value) || 0;
      energy = units * rate;
      lines.push('Energy: ' + units.toFixed(2) + ' kWh × ₹' + rate + ' = ₹' + energy.toFixed(2));
    } else {
      var r = progressiveSlabCost(units, state.slabs);
      energy = r.cost;
      lines = lines.concat(r.lines);
    }
    var sub = energy + fixed;
    var tax = sub * (taxPct / 100);
    var total = sub + tax;
    lines.push('Fixed charges: ₹' + fixed.toFixed(2));
    lines.push('Subtotal: ₹' + sub.toFixed(2));
    lines.push('Tax (' + taxPct + '%): ₹' + tax.toFixed(2));
    $('#bill-breakdown').textContent = lines.join('\n');
    $('#bill-total').textContent = '₹' + total.toFixed(2);
    $('#bill-result').style.display = 'block';
  });

  function escAttr(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function renderApplianceRows() {
    var host = $('#appliance-rows');
    host.innerHTML = '';
    state.appliances.forEach(function (a, i) {
      var row = document.createElement('div');
      row.className = 'elec-appliance-row';
      row.innerHTML =
        '<div><label class="hh-label">Name</label><input class="hh-input ap-name" data-i="' +
        i +
        '" type="text" value="' +
        escAttr(a.name || '') +
        '" /></div>' +
        '<div><label class="hh-label">Watts</label><input class="hh-input ap-w" data-i="' +
        i +
        '" type="number" min="0" step="1" value="' +
        a.watts +
        '" /></div>' +
        '<div><label class="hh-label">Hrs/day</label><input class="hh-input ap-h" data-i="' +
        i +
        '" type="number" min="0" step="0.25" value="' +
        a.hours +
        '" /></div>' +
        '<div><label class="hh-label">Qty</label><input class="hh-input ap-q" data-i="' +
        i +
        '" type="number" min="1" step="1" value="' +
        a.qty +
        '" /></div>' +
        '<div><button type="button" class="hh-btn hh-btn--ghost ap-del" data-i="' +
        i +
        '">✕</button></div>';
      host.appendChild(row);
    });
    host.querySelectorAll('.ap-name').forEach(function (inp) {
      inp.addEventListener('change', function () {
        state.appliances[parseInt(inp.getAttribute('data-i'), 10)].name = inp.value;
        saveState(state);
      });
    });
    host.querySelectorAll('.ap-w,.ap-h,.ap-q').forEach(function (inp) {
      inp.addEventListener('change', function () {
        var i = parseInt(inp.getAttribute('data-i'), 10);
        var k = inp.classList.contains('ap-w') ? 'watts' : inp.classList.contains('ap-h') ? 'hours' : 'qty';
        state.appliances[i][k] = parseFloat(inp.value) || 0;
        saveState(state);
      });
    });
    host.querySelectorAll('.ap-del').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var i = parseInt(btn.getAttribute('data-i'), 10);
        state.appliances.splice(i, 1);
        if (!state.appliances.length) state.appliances.push({ name: 'New load', watts: 100, hours: 4, qty: 1 });
        saveState(state);
        renderApplianceRows();
        recalcAppliances();
      });
    });
  }

  $('#btn-add-appliance').addEventListener('click', function () {
    state.appliances.push({ name: 'Appliance', watts: 50, hours: 3, qty: 1 });
    saveState(state);
    renderApplianceRows();
    recalcAppliances();
  });

  $('#btn-recalc-appliances').addEventListener('click', recalcAppliances);

  function recalcAppliances() {
    var tariff = parseFloat($('#appliance-tariff').value) || 0;
    var days = 30;
    var totKwh = 0;
    var totCost = 0;
    state.appliances.forEach(function (a) {
      var w = Number(a.watts) || 0;
      var h = Number(a.hours) || 0;
      var q = Number(a.qty) || 0;
      var kwh = ((w * h * q) / 1000) * days;
      var cost = kwh * tariff;
      totKwh += kwh;
      totCost += cost;
    });
    var el = $('#appliance-totals');
    el.innerHTML =
      '<div class="elec-stat"><div class="hh-kpi-label">Modelled kWh / mo</div><div class="hh-kpi">' +
      totKwh.toFixed(1) +
      '</div></div>' +
      '<div class="elec-stat"><div class="hh-kpi-label">At ₹' +
      tariff +
      '/kWh</div><div class="hh-kpi">₹' +
      totCost.toFixed(0) +
      '</div></div>';
  }

  $all('.elec-tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      var id = tab.getAttribute('data-tab');
      $all('.elec-tab').forEach(function (t) {
        t.classList.toggle('is-active', t === tab);
        t.setAttribute('aria-selected', t === tab ? 'true' : 'false');
      });
      $all('.elec-panel').forEach(function (p) {
        var on = p.id === 'panel-' + id;
        p.classList.toggle('is-active', on);
        p.toggleAttribute('hidden', !on);
      });
      if (id === 'meter') {
        setTimeout(function () {
          drawChart();
        }, 50);
      }
    });
  });

  var today = new Date().toISOString().slice(0, 10);
  $('#reading-date').value = today;

  renderReadingsTable();
  renderSlabRows();
  $('#bill-mode').dispatchEvent(new Event('change'));
  renderApplianceRows();
  recalcAppliances();
  renderMeterStats();
  updateChartLegend();
  window.addEventListener('resize', function () {
    drawChart();
  });
  setTimeout(drawChart, 100);
})();
