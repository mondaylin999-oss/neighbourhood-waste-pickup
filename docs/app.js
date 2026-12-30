const view = { data: null, streetId: 'maple' };

async function api(path, options) {
  const response = await fetch(path, options);
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || 'Request failed');
  return body;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function typeClass(type) {
  const key = String(type || '').toLowerCase();
  if (key.includes('organic')) return 'type-organic';
  if (key.includes('recycl')) return 'type-recycling';
  if (key.includes('bulky')) return 'type-bulky';
  return 'type-general';
}

function typePill(type) {
  return '<span class="type-pill ' + typeClass(type) + '">' + escapeHtml(type) + '</span>';
}

function streetName(id) {
  const street = view.data.streets.find((entry) => entry.id === id);
  return street ? street.name : id;
}

function selectedStreet() {
  return view.data.streets.find((street) => street.id === view.streetId) || view.data.streets[0];
}

function renderWard() {
  const ward = view.data.ward;
  document.getElementById('ward-panel').innerHTML =
    '<div class="ward-head">' +
      '<div>' +
        '<p class="kicker">Ward desk</p>' +
        '<h2>' + escapeHtml(ward.name) + '</h2>' +
      '</div>' +
      '<div class="ward-meta">' +
        '<span class="chip">Demo today: ' + escapeHtml(ward.today) + '</span>' +
        '<span class="chip">' + escapeHtml(ward.helpline) + '</span>' +
      '</div>' +
    '</div>' +
    '<p class="holiday-note">' + escapeHtml(ward.holidayNote) + '</p>';
}

function renderStreets() {
  document.getElementById('street-panel').innerHTML =
    '<p class="kicker">Choose a lane</p>' +
    '<h2>Streets</h2>' +
    '<p class="muted">Each street keeps its own next truck and week.</p>' +
    '<div class="street-list">' +
    view.data.streets.map((street) => {
      const active = street.id === view.streetId ? ' active' : '';
      const next = street.nextPickup
        ? typePill(street.nextPickup.type) + '<span class="street-next">' + escapeHtml(street.nextPickup.day) + '</span>'
        : '<span class="street-next">No pickup listed</span>';
      return '<button class="street-btn' + active + '" data-id="' + escapeHtml(street.id) + '"><span class="street-name">' + escapeHtml(street.name) + '</span>' + next + '</button>';
    }).join('') +
    '</div>';
}

function renderSchedule() {
  const street = selectedStreet();
  view.streetId = street.id;
  const next = street.nextPickup;
  const nextHtml = next
    ? '<div class="next ' + typeClass(next.type) + '"><p class="next-label">Next pickup</p><p class="next-type">' + escapeHtml(next.type) + '</p><p class="next-when">' + escapeHtml(next.day) + ' ' + escapeHtml(next.date) + ' · ' + escapeHtml(next.window) + '</p></div>'
    : '<div class="next"><p class="next-label">Next pickup</p><p class="next-type">No upcoming pickup</p><p class="next-when">Nothing listed in the seed week.</p></div>';
  const cards = street.upcoming.map((pickup) => {
    return '<article class="pickup-card"><p class="pickup-day">' + escapeHtml(pickup.day) + '</p><p class="pickup-date">' + escapeHtml(pickup.date) + '</p>' + typePill(pickup.type) + '<p class="pickup-window">' + escapeHtml(pickup.window) + '</p></article>';
  }).join('');
  document.getElementById('schedule-panel').innerHTML =
    '<div class="schedule-head">' +
      '<div>' +
        '<p class="kicker">Selected street</p>' +
        '<h2>' + escapeHtml(street.name) + '</h2>' +
      '</div>' +
      '<p class="homes-chip">' + escapeHtml(street.homes) + ' homes on this street</p>' +
    '</div>' +
    nextHtml +
    '<h3>This week</h3>' +
    '<div class="week-grid">' + cards + '</div>';
}

function renderReports() {
  const reports = view.data.reports.map((report) => {
    return '<article class="report"><div class="report-top"><strong>' + escapeHtml(streetName(report.streetId)) + '</strong>' + typePill(report.type) + '<span class="status-pill">' + escapeHtml(report.status) + '</span></div><div class="muted">' + escapeHtml(report.date) + ' — ' + escapeHtml(report.note) + '</div></article>';
  }).join('');
  document.getElementById('report-panel').innerHTML =
    '<p class="kicker">Ward list</p>' +
    '<h2>Missed pickup reports</h2>' +
    '<p class="muted">Log a skip for the street currently selected above.</p>' +
    '<div class="report-layout">' +
      '<form id="report-form">' +
        '<label>Waste type<select name="type"><option>General waste</option><option>Organic</option><option>Recycling</option><option>Bulky items</option></select></label>' +
        '<label>What was missed<textarea name="note" rows="3" placeholder="What was missed, and where?" required></textarea></label>' +
        '<button type="submit">Log missed pickup for this street</button>' +
      '</form>' +
      '<div class="report-list">' + (reports || '<p class="empty-reports">No missed-pickup reports yet.</p>') + '</div>' +
    '</div>';
}

function render() {
  renderWard();
  renderStreets();
  renderSchedule();
  renderReports();
}

async function load() {
  view.data = await api('/api/state');
  render();
}

document.addEventListener('click', (event) => {
  const button = event.target.closest('.street-btn');
  if (!button) return;
  view.streetId = button.dataset.id;
  render();
});

document.addEventListener('submit', async (event) => {
  if (event.target.id !== 'report-form') return;
  event.preventDefault();
  const form = event.target;
  view.data = await api('/api/reports', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      streetId: view.streetId,
      type: form.type.value,
      note: form.note.value,
    }),
  });
  render();
});

document.getElementById('reset-btn').addEventListener('click', async () => {
  view.data = await api('/api/reset', { method: 'POST' });
  view.streetId = 'maple';
  render();
});

load().catch((err) => {
  document.getElementById('schedule-panel').textContent = err.message;
});
