const view = { data: null, streetId: 'maple' };

async function api(path, options) {
  const response = await fetch(path, options);
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || 'Request failed');
  return body;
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
    '<h2>' + ward.name + '</h2>' +
    '<p>Demo today: ' + ward.today + ' · ' + ward.helpline + '</p>' +
    '<p class="muted">' + ward.holidayNote + '</p>';
}

function renderStreets() {
  document.getElementById('street-panel').innerHTML =
    '<h2>Streets</h2>' +
    view.data.streets.map((street) => {
      const active = street.id === view.streetId ? ' active' : '';
      const next = street.nextPickup ? street.nextPickup.type + ' · ' + street.nextPickup.day : 'No pickup listed';
      return '<button class="street-btn' + active + '" data-id="' + street.id + '"><strong>' + street.name + '</strong><div class="muted">' + next + '</div></button>';
    }).join('');
}

function renderSchedule() {
  const street = selectedStreet();
  view.streetId = street.id;
  const next = street.nextPickup;
  const nextHtml = next
    ? '<div class="next"><strong>Next pickup:</strong> ' + next.type + ' on ' + next.day + ' ' + next.date + ', ' + next.window + '</div>'
    : '<div class="next">No upcoming pickup in the seed week.</div>';
  const rows = street.upcoming.map((pickup) => {
    return '<tr><td>' + pickup.day + '</td><td>' + pickup.date + '</td><td>' + pickup.type + '</td><td>' + pickup.window + '</td></tr>';
  }).join('');
  document.getElementById('schedule-panel').innerHTML =
    '<h2>' + street.name + '</h2>' +
    '<p class="muted">' + street.homes + ' homes on this street</p>' +
    nextHtml +
    '<table><thead><tr><th>Day</th><th>Date</th><th>Type</th><th>Window</th></tr></thead><tbody>' + rows + '</tbody></table>';
}

function renderReports() {
  const reports = view.data.reports.map((report) => {
    return '<div class="report"><strong>' + streetName(report.streetId) + '</strong> · ' + report.type + ' · ' + report.status + '<div class="muted">' + report.date + ' — ' + report.note + '</div></div>';
  }).join('');
  document.getElementById('report-panel').innerHTML =
    '<h2>Missed pickup reports</h2>' +
    '<form id="report-form">' +
    '<select name="type"><option>General waste</option><option>Organic</option><option>Recycling</option><option>Bulky items</option></select>' +
    '<textarea name="note" rows="3" placeholder="What was missed, and where?" required></textarea>' +
    '<button type="submit">Log missed pickup for this street</button>' +
    '</form>' +
    reports;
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
