(function () {
  'use strict';

  var DATA_URL = '/data/blood-banks.json';
  var MAX_SHOW = 80;
  var all = [];
  var stateSel = document.getElementById('bb-state');
  var distSel = document.getElementById('bb-district');
  var citySel = document.getElementById('bb-city');
  var qEl = document.getElementById('bb-q');
  var meta = document.getElementById('bb-meta');
  var results = document.getElementById('bb-results');

  function uniq(arr) {
    var o = {};
    arr.forEach(function (x) {
      if (x) o[x] = true;
    });
    return Object.keys(o).sort(function (a, b) {
      return a.localeCompare(b);
    });
  }

  function fillSelect(sel, items, placeholder, disabled) {
    var v = sel.value;
    sel.innerHTML = '';
    sel.disabled = !!disabled;
    var ph = document.createElement('option');
    ph.value = '';
    ph.textContent = placeholder;
    sel.appendChild(ph);
    items.forEach(function (t) {
      var o = document.createElement('option');
      o.value = t;
      o.textContent = t;
      sel.appendChild(o);
    });
    if (v && items.indexOf(v) !== -1) sel.value = v;
    else sel.value = '';
  }

  function districtsForState(st) {
    return uniq(
      all
        .filter(function (r) {
          return r.state === st;
        })
        .map(function (r) {
          return r.district;
        })
    );
  }

  function citiesFor(st, dist) {
    return uniq(
      all
        .filter(function (r) {
          return r.state === st && r.district === dist;
        })
        .map(function (r) {
          return r.city;
        })
    );
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function matchesQuery(r, q) {
    if (!q) return true;
    var hay = (r.name + ' ' + r.address + ' ' + r.city + ' ' + r.district + ' ' + r.state).toLowerCase();
    return hay.indexOf(q.toLowerCase()) !== -1;
  }

  function runFilter() {
    var st = stateSel.value;
    var dist = distSel.value;
    var city = citySel.value;
    var q = (qEl.value || '').trim();
    var rows = all.filter(function (r) {
      if (st && r.state !== st) return false;
      if (st && dist && r.district !== dist) return false;
      if (st && dist && city && r.city !== city) return false;
      return matchesQuery(r, q);
    });
    var n = rows.length;
    var slice = rows.slice(0, MAX_SHOW);
    meta.textContent =
      n === 0
        ? 'No blood banks match these filters.'
        : 'Showing ' + slice.length + ' of ' + n + ' match' + (n === 1 ? '' : 'es') + (n > MAX_SHOW ? ' (narrow search to see more)' : '') + '.';

    results.innerHTML = '';
    if (!slice.length) {
      results.innerHTML = '<div class="bb-empty">Try another state, clear search text, or widen filters.</div>';
      return;
    }
    slice.forEach(function (r) {
      var el = document.createElement('article');
      el.className = 'bb-card';
      var loc = [r.city, r.district, r.state].filter(Boolean).join(' · ');
      el.innerHTML =
        '<p class="bb-card__loc">' +
        esc(loc) +
        '</p><h2>' +
        esc(r.name) +
        '</h2>' +
        (r.address
          ? '<p class="bb-card__row"><strong>Address</strong><br />' + esc(r.address).replace(/\n/g, '<br />') + '</p>'
          : '') +
        '<p class="bb-card__row"><strong>Pin</strong> ' +
        esc(r.pincode) +
        '</p>' +
        (r.phone ? '<p class="bb-card__row"><strong>Phone</strong> ' + esc(r.phone) + '</p>' : '') +
        (r.mobile ? '<p class="bb-card__row"><strong>Mobile</strong> ' + esc(r.mobile) + '</p>' : '') +
        (r.email ? '<p class="bb-card__row"><strong>Email</strong> ' + esc(r.email) + '</p>' : '') +
        (r.category ? '<span class="bb-pill">' + esc(r.category) + '</span>' : '') +
        (r.bloodComponents ? '<span class="bb-pill">' + esc(r.bloodComponents) + ' components</span>' : '') +
        (r.serviceTime ? '<span class="bb-pill">' + esc(r.serviceTime) + '</span>' : '');
      results.appendChild(el);
    });
  }

  function syncCascade() {
    var st = stateSel.value;
    if (!st) {
      fillSelect(distSel, [], 'Choose state first', true);
      fillSelect(citySel, [], 'Choose district first', true);
    } else {
      fillSelect(distSel, districtsForState(st), 'All districts', false);
      var dist = distSel.value;
      if (!dist) {
        fillSelect(citySel, [], 'Choose district first', true);
      } else {
        fillSelect(citySel, citiesFor(st, dist), 'All cities', false);
      }
    }
  }

  stateSel.addEventListener('change', function () {
    syncCascade();
    runFilter();
  });
  distSel.addEventListener('change', function () {
    var st = stateSel.value;
    if (!st) return;
    var dist = distSel.value;
    if (!dist) fillSelect(citySel, [], 'Choose district first', true);
    else fillSelect(citySel, citiesFor(st, dist), 'All cities', false);
    runFilter();
  });
  citySel.addEventListener('change', runFilter);
  qEl.addEventListener('input', function () {
    clearTimeout(qEl._t);
    qEl._t = setTimeout(runFilter, 200);
  });

  fetch(DATA_URL)
    .then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    })
    .then(function (data) {
      all = data;
      fillSelect(stateSel, uniq(all.map(function (x) { return x.state; })), 'All states', false);
      syncCascade();
      meta.textContent = all.length + ' blood banks loaded. Pick a state to filter by district and city.';
      runFilter();
    })
    .catch(function () {
      meta.textContent =
        'Could not load /data/blood-banks.json. Run npm run build:data after adding data/blood-banks.csv, then restart the server.';
    });
})();
