(function () {
  'use strict';

  var DATA_URL = '/donor/public/donors.json';
  var donorsCache = null;

  var districtEl = document.getElementById('district');
  var bloodEl = document.getElementById('blood-type');
  var btn = document.getElementById('search-btn');
  var resultsEl = document.getElementById('results');
  var emptyEl = document.getElementById('no-results');
  var metaEl = document.getElementById('dataset-meta');

  function uniqueCities(list) {
    var set = {};
    list.forEach(function (d) {
      var c = (d.City || '').trim();
      if (c) set[c] = true;
    });
    return Object.keys(set).sort(function (a, b) {
      return a.localeCompare(b);
    });
  }

  function populateCities(list) {
    var cities = uniqueCities(list);
    districtEl.innerHTML = '<option value="">All cities in dataset</option>';
    cities.forEach(function (c) {
      var opt = document.createElement('option');
      opt.value = c;
      opt.textContent = c;
      districtEl.appendChild(opt);
    });
  }

  function loadData() {
    return fetch(DATA_URL)
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (data) {
        donorsCache = data;
        populateCities(data);
        metaEl.textContent = data.length + ' donor records loaded.';
        return data;
      })
      .catch(function (err) {
        metaEl.textContent = 'Could not load the donor list. Refresh the page or try again later.';
        console.error(err);
      });
  }

  function displayResults(results) {
    resultsEl.innerHTML = '';
    emptyEl.classList.add('hh-hidden');

    if (!results.length) {
      emptyEl.classList.remove('hh-hidden');
      return;
    }

    results.forEach(function (donor) {
      var card = document.createElement('article');
      card.className = 'hh-donor-card';
      var bg = donor['Blood Group'] || '—';
      card.innerHTML =
        '<span class="blood-pill">' +
        bg +
        '</span>' +
        '<h3>' +
        (donor.Name || 'Name withheld') +
        '</h3>' +
        '<p><strong>City:</strong> ' +
        (donor.City || '—') +
        '</p>' +
        '<p><strong>District:</strong> ' +
        (donor.District || '—') +
        '</p>' +
        '<p><strong>State:</strong> ' +
        (donor.State || '—') +
        '</p>' +
        (donor.dob ? '<p><strong>DOB:</strong> ' + (donor.dob || '—') + '</p>' : '') +
        '<p><strong>Mobile:</strong> ' +
        (donor['Mobile Number'] != null ? donor['Mobile Number'] : '—') +
        '</p>';
      resultsEl.appendChild(card);
    });
  }

  function runSearch() {
    if (!donorsCache) {
      loadData().then(function () {
        if (donorsCache) runSearch();
      });
      return;
    }
    var blood = bloodEl.value;
    var city = districtEl.value;
    var filtered = donorsCache.filter(function (d) {
      var okBlood = !blood || d['Blood Group'] === blood;
      var okCity = !city || (d.City || '').trim() === city;
      return okBlood && okCity;
    });
    filtered.sort(function (a, b) {
      return (a.Name || '').localeCompare(b.Name || '');
    });
    displayResults(filtered);
  }

  btn.addEventListener('click', runSearch);
  loadData().then(function () {
    runSearch();
  });
})();
