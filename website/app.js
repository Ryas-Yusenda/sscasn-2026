const DATA_URL = './clean.json';

const elements = {
  list: document.querySelector('#formasi-list'),
  status: document.querySelector('#data-status'),
  empty: document.querySelector('#empty-state'),
  resultCount: document.querySelector('#result-count'),
  vacancyCount: document.querySelector('#vacancy-count'),
  search: document.querySelector('#search-input'),
  agency: document.querySelector('#agency-filter'),
  showHidden: document.querySelector('#show-hidden'),
  sort: document.querySelector('#sort-filter'),
  filters: document.querySelector('#filters'),
  agencySummaryTotal: document.querySelector('#agency-summary-total'),
  agencySummaryBody: document.querySelector('#agency-summary-body'),
  jabatanSummaryTotal: document.querySelector('#jabatan-summary-total'),
  jabatanSummaryBody: document.querySelector('#jabatan-summary-body'),
  lastUpdated: document.querySelector('#last-updated'),
  dialog: document.querySelector('#detail-dialog'),
  dialogTitle: document.querySelector('#detail-title'),
  dialogAgency: document.querySelector('#detail-description'),
  dialogContent: document.querySelector('#detail-content'),
  closeDialog: document.querySelector('#close-dialog'),
};

let formasi = [];
let allAgencies = [];
let showZeroFormasiAgencies = false;

const FIELD_LABELS = {
  event_id: 'ID Seleksi',
  nama_event: 'Nama Seleksi',
  rekrutmen_id: 'ID Rekrutmen',
  jenis_pengadaan: 'Jenis Pengadaan',
  jenis_formasi: 'Jenis Formasi',
  jabatan_kode: 'Kode Jabatan',
  nama_jabatan: 'Nama Jabatan',
  group_pendidikan: 'Kelompok Pendidikan',
  nama_pendidikan: 'Pendidikan',
  lokasi_formasi: 'Lokasi Formasi',
  usia_min: 'Rentang Usia',
  penghasilan_min: 'Estimasi Gaji',
  is_butuh_str: 'Membutuhkan STR',
  mandatory: 'Wajib',
  jenis_formasi_id: 'ID Jenis Formasi',
  jenis_formasi_nama: 'Nama Jenis Formasi',
  jabatan_id: 'ID Jabatan',
  lokasi_formasi_id: 'ID Lokasi Formasi',
};

function formatNumber(value) {
  return new Intl.NumberFormat('id-ID').format(Number(value) || 0);
}

function formatPercent(value, total) {
  const percent = total > 0 ? (value / total) * 100 : 0;
  return new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(percent);
}

function formatSalary(value) {
  if (value == null || value === '') return 'Tidak dicantumkan';
  return `Rp${formatNumber(value)}`;
}

function formatAge(value) {
  if (value == null || value === '') return 'Tidak dicantumkan';
  return `${formatNumber(value)} tahun`;
}

function normalize(value) {
  return String(value ?? '').toLocaleLowerCase('id-ID');
}

function countEducationOptions(item) {
  return String(item.nama_pendidikan ?? '')
    .split('|')
    .filter((education) => education.trim()).length;
}

function formatLabel(key) {
  return (
    FIELD_LABELS[key] ||
    key.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toLocaleUpperCase('id-ID'))
  );
}

function createValueNode(value) {
  if (value === null || value === undefined || value === '') {
    const empty = document.createElement('span');
    empty.className = 'detail-empty';
    empty.textContent = 'Tidak dicantumkan';
    return empty;
  }

  if (Array.isArray(value)) {
    if (value.length === 0) {
      const empty = document.createElement('span');
      empty.className = 'detail-empty';
      empty.textContent = 'Tidak ada data';
      return empty;
    }

    const list = document.createElement('ul');
    list.className = 'detail-list';
    for (const entry of value) {
      const listItem = document.createElement('li');
      listItem.append(
        entry !== null && typeof entry === 'object' ? createObjectDetails(entry) : createValueNode(entry),
      );
      list.append(listItem);
    }
    return list;
  }

  if (typeof value === 'object') {
    return createObjectDetails(value);
  }

  const text = document.createElement('span');
  text.textContent = typeof value === 'boolean' ? (value ? 'Ya' : 'Tidak') : String(value);
  return text;
}

function createObjectDetails(object) {
  const details = document.createElement('dl');
  details.className = 'detail-grid';
  let ageRangeRendered = false;
  let salaryRangeRendered = false;

  for (const [key, value] of Object.entries(object)) {
    if (
      key === 'id' ||
      key.endsWith('_id') ||
      key === 'is_disabilitas' ||
      key === 'is_hidden' ||
      key === 'periode'
    ) {
      continue;
    }
    if (key === 'usia_min' || key === 'usia_max') {
      if (ageRangeRendered) continue;
      ageRangeRendered = true;
      appendDetailRow(
        details,
        'Rentang Usia',
        `${formatAge(object.usia_min)} – ${formatAge(object.usia_max)}`,
        true,
      );
      continue;
    }
    if (key === 'penghasilan_min' || key === 'penghasilan_max') {
      if (salaryRangeRendered) continue;
      salaryRangeRendered = true;
      appendDetailRow(
        details,
        'Estimasi Gaji',
        `${formatSalary(object.penghasilan_min)} – ${formatSalary(object.penghasilan_max)}`,
        true,
      );
      continue;
    }

    const content =
      key === 'persyaratan' && Array.isArray(value)
        ? createRequirementList(value)
        : key === 'nama_pendidikan' && typeof value === 'string' && /S-1\s+INFORMATIKA/i.test(value)
          ? createEducationValue(value)
          : createValueNode(value);
    appendDetailRow(details, formatLabel(key), content, key === 'instansi' || key === 'nama_jabatan');
  }

  return details;
}

function createEducationValue(value) {
  const content = document.createElement('span');

  for (const part of value.split(/(S-1\s+INFORMATIKA)/gi)) {
    if (/^S-1\s+INFORMATIKA$/i.test(part)) {
      const highlighted = document.createElement('strong');
      highlighted.className = 'education-highlight';
      highlighted.textContent = part;
      content.append(highlighted);
    } else {
      content.append(document.createTextNode(part));
    }
  }

  return content;
}

function appendDetailRow(details, labelText, value, highlight = false) {
  const row = document.createElement('div');
  row.className = highlight ? 'detail-row detail-row-highlight' : 'detail-row';

  const label = document.createElement('dt');
  label.textContent = labelText;
  const content = document.createElement('dd');
  if (value instanceof Node) {
    content.append(value);
  } else {
    content.textContent = value;
  }

  row.append(label, content);
  details.append(row);
}

function createRequirementList(requirements) {
  const list = document.createElement('ol');
  list.className = 'requirement-list';

  for (const [index, entry] of requirements.entries()) {
    const requirement = entry && typeof entry === 'object' ? entry : { nama: entry };
    const card = document.createElement('li');
    card.className = 'requirement-card';

    const heading = document.createElement('div');
    heading.className = 'requirement-heading';

    const number = document.createElement('span');
    number.className = 'requirement-number';
    number.textContent = String(index + 1).padStart(2, '0');
    heading.append(number);

    const title = document.createElement('h4');
    title.className = 'requirement-title';
    title.textContent = requirement.nama || `Persyaratan ${index + 1}`;
    heading.append(title);

    if (requirement.mandatory === 1 || requirement.mandatory === '1') {
      const status = document.createElement('span');
      status.className = 'requirement-status';
      status.textContent = 'Wajib';
      heading.append(status);
    } else if (requirement.mandatory === 0 || requirement.mandatory === '0') {
      const status = document.createElement('span');
      status.className = 'requirement-status requirement-status-optional';
      status.textContent = 'Opsional';
      heading.append(status);
    }

    card.append(heading);

    const additionalDetails = Object.fromEntries(
      Object.entries(requirement).filter(
        ([key, value]) =>
          key !== 'nama' &&
          key !== 'mandatory' &&
          key !== 'id' &&
          !key.endsWith('_id') &&
          value !== null &&
          value !== '',
      ),
    );
    if (Object.keys(additionalDetails).length > 0) {
      const extra = document.createElement('div');
      extra.className = 'requirement-extra';
      extra.append(createObjectDetails(additionalDetails));
      card.append(extra);
    }

    list.append(card);
  }

  return list;
}

function openDetails(item) {
  elements.dialogTitle.textContent = item.nama_jabatan || 'Detail formasi';
  elements.dialogAgency.textContent = item.instansi || 'Instansi tidak dicantumkan';
  elements.dialogContent.replaceChildren(createObjectDetails(item));
  elements.dialogContent.scrollTop = 0;
  elements.dialog.showModal();
}

function createIcon(path, secondPath) {
  const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('aria-hidden', 'true');

  const first = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  first.setAttribute('d', path);
  icon.append(first);

  if (secondPath) {
    const second = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    second.setAttribute('d', secondPath);
    icon.append(second);
  }

  return icon;
}

function createDetail(path, value, secondPath) {
  const detail = document.createElement('p');
  detail.className = 'card-detail';
  detail.append(createIcon(path, secondPath));

  const text = document.createElement('span');
  text.textContent = value || 'Tidak dicantumkan';
  detail.append(text);
  return detail;
}

function createCard(item) {
  const card = document.createElement('article');
  card.className = 'formasi-card';
  card.tabIndex = 0;
  card.setAttribute('role', 'button');
  card.setAttribute('aria-haspopup', 'dialog');
  card.setAttribute(
    'aria-label',
    `Lihat detail ${item.nama_jabatan || 'formasi'} - ${item.instansi || 'instansi'}`,
  );
  card.addEventListener('click', () => openDetails(item));
  card.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openDetails(item);
    }
  });

  const top = document.createElement('div');
  top.className = 'card-topline';

  const title = document.createElement('h3');
  title.textContent = item.nama_jabatan || 'Jabatan tidak dicantumkan';
  top.append(title);

  const badge = document.createElement('span');
  badge.className = 'vacancy-badge';
  badge.textContent = `${formatNumber(item.jumlah)} kebutuhan`;
  top.append(badge);
  card.append(top);

  const agency = document.createElement('p');
  agency.className = 'agency-name';
  agency.textContent = item.instansi || 'Instansi tidak dicantumkan';
  card.append(agency);

  if (item.is_hidden_reason?.[0]) {
    const reason = document.createElement('span');
    reason.className = 'hidden-reason-badge';
    reason.textContent = `Alasan disembunyikan: ${item.is_hidden_reason[0]}`;
    card.append(reason);
  }

  card.append(
    createDetail(
      'M12 21s7-5.3 7-12a7 7 0 1 0-14 0c0 6.7 7 12 7 12Z',
      item.lokasi_formasi,
      'M12 9a2.5 2.5 0 1 0 0 .01Z',
    ),
  );
  card.append(
    createDetail(
      'M12 8v4l2.5 1.5M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
      `Usia ${item.usia_min ?? '—'}–${item.usia_max ?? '—'} tahun`,
    ),
  );

  const meta = document.createElement('div');
  meta.className = 'card-meta';
  const salary = document.createElement('span');
  salary.append('Gaji ');
  const salaryValue = document.createElement('strong');
  salaryValue.textContent = `${formatSalary(item.penghasilan_min)} – ${formatSalary(item.penghasilan_max)}`;
  salary.append(salaryValue);
  meta.append(salary);

  const type = document.createElement('span');
  type.append('Jenis ');
  const typeValue = document.createElement('strong');
  typeValue.textContent = item.jenis_formasi || '—';
  type.append(typeValue);
  meta.append(type);
  card.append(meta);

  return card;
}

function updateResults() {
  const displayedFormasi = getDisplayedFormasi();
  const query = normalize(elements.search.value.trim());
  const agency = elements.agency.value;
  const matches = displayedFormasi.filter((item) => {
    const searchable = [item.nama_jabatan, item.instansi, item.lokasi_formasi, item.jobdesc]
      .map(normalize)
      .join(' ');

    return (!query || searchable.includes(query)) && (!agency || item.instansi === agency);
  });
  populateAgencySummary(displayedFormasi);

  const sortBy = elements.sort.value;
  matches.sort((a, b) => {
    if (a.is_hidden !== b.is_hidden) return a.is_hidden === true ? 1 : -1;
    if (sortBy === 'education') {
      return (
        countEducationOptions(a) - countEducationOptions(b) ||
        String(a.nama_jabatan || '').localeCompare(String(b.nama_jabatan || ''), 'id')
      );
    }
    if (sortBy === 'vacancies') return (Number(b.jumlah) || 0) - (Number(a.jumlah) || 0);
    if (sortBy === 'salary') return (Number(b.penghasilan_max) || 0) - (Number(a.penghasilan_max) || 0);
    return String(a.nama_jabatan || '').localeCompare(String(b.nama_jabatan || ''), 'id');
  });

  elements.list.replaceChildren(...matches.map(createCard));
  elements.resultCount.textContent = formatNumber(matches.length);
  elements.vacancyCount.textContent = formatNumber(
    matches.reduce((total, item) => total + (Number(item.jumlah) || 0), 0),
  );
  elements.status.textContent = `${formatNumber(matches.length)} formasi ditemukan.`;
  elements.empty.hidden = matches.length > 0;
}

function getDisplayedFormasi() {
  return formasi.filter((item) => elements.showHidden.checked || item.is_hidden !== true);
}

function populateAgencies(displayedFormasi) {
  const selectedAgency = elements.agency.value;
  const agencies = [...new Set(displayedFormasi.map((item) => item.instansi).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, 'id'),
  );
  elements.agency.replaceChildren(new Option('Semua instansi', ''));

  for (const name of agencies) {
    const option = document.createElement('option');
    option.value = name;
    option.textContent = name;
    elements.agency.append(option);
  }

  elements.agency.value = agencies.includes(selectedAgency) ? selectedAgency : '';
}

function populateAgencySummary(displayedFormasi) {
  const query = normalize(elements.search.value.trim());
  const selectedAgency = elements.agency.value;
  const totals = new Map(
    allAgencies
      .slice()
      .sort((a, b) => a.localeCompare(b, 'id'))
      .map((agency) => [agency, { formasi: 0, dibuka: 0 }]),
  );

  for (const item of displayedFormasi) {
    const searchable = [item.nama_jabatan, item.instansi, item.lokasi_formasi, item.jobdesc]
      .map(normalize)
      .join(' ');
    if (query && !searchable.includes(query)) continue;
    if (selectedAgency && item.instansi !== selectedAgency) continue;

    const agency = item.instansi || 'Instansi tidak dicantumkan';
    const total = totals.get(agency) || { formasi: 0, dibuka: 0 };
    total.formasi += 1;
    total.dibuka += Number(item.jumlah) || 0;
    totals.set(agency, total);
  }

  const totalOpenings = [...totals.values()].reduce((total, value) => total + value.dibuka, 0);
  elements.agencySummaryTotal.textContent = formatNumber(totalOpenings);

  const rows = [...totals.entries()].sort(
    ([agencyA, valueA], [agencyB, valueB]) =>
      valueB.dibuka - valueA.dibuka || agencyA.localeCompare(agencyB, 'id'),
  );
  elements.agencySummaryBody.replaceChildren();

  if (rows.length === 0) {
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.colSpan = 4;
    cell.textContent = 'Tidak ada data instansi.';
    row.append(cell);
    elements.agencySummaryBody.append(row);
    return;
  }

  const rowsWithFormasi = [];
  const rowsWithoutFormasi = [];
  for (const [index, [agency, value]] of rows.entries()) {
    const row = document.createElement('tr');
    const numberCell = document.createElement('td');
    numberCell.className = 'number-column';
    numberCell.textContent = formatNumber(index + 1);

    const agencyCell = document.createElement('td');
    const agencyText = document.createElement('span');
    agencyText.className = 'agency-table-text';
    agencyText.textContent = agency.toLocaleUpperCase('id-ID');
    agencyCell.append(agencyText);

    const formasiCell = document.createElement('td');
    formasiCell.className = 'agency-formasi-cell';
    formasiCell.textContent = formatNumber(value.formasi);

    const openingCell = document.createElement('td');
    openingCell.className = 'agency-opening-cell';
    openingCell.textContent = `${formatNumber(value.dibuka)} (${formatPercent(value.dibuka, totalOpenings)}%)`;

    row.append(numberCell, agencyCell, formasiCell, openingCell);
    (value.formasi === 0 ? rowsWithoutFormasi : rowsWithFormasi).push(row);
  }

  elements.agencySummaryBody.append(...rowsWithFormasi);

  if (rowsWithoutFormasi.length > 0) {
    const toggleRow = document.createElement('tr');
    const toggleCell = document.createElement('td');
    toggleCell.colSpan = 4;

    const toggleButton = document.createElement('button');
    toggleButton.className = 'zero-formasi-toggle';
    toggleButton.type = 'button';
    toggleButton.setAttribute('aria-expanded', String(showZeroFormasiAgencies));

    const chevron = document.createElement('span');
    chevron.className = 'zero-formasi-chevron';
    chevron.setAttribute('aria-hidden', 'true');

    const label = document.createElement('span');
    label.textContent = `${showZeroFormasiAgencies ? 'Sembunyikan' : 'Tampilkan'} ${formatNumber(rowsWithoutFormasi.length)} instansi tanpa formasi`;

    toggleButton.append(chevron, label);
    toggleButton.addEventListener('click', () => {
      showZeroFormasiAgencies = !showZeroFormasiAgencies;
      updateResults();
    });
    toggleCell.append(toggleButton);
    toggleRow.append(toggleCell);
    elements.agencySummaryBody.append(toggleRow);

    if (showZeroFormasiAgencies) {
      elements.agencySummaryBody.append(...rowsWithoutFormasi);
    }
  }
}

function populateJabatanSummary(displayedFormasi) {
  const totals = new Map();
  for (const item of displayedFormasi) {
    const jabatan = item.nama_jabatan || 'Jabatan tidak dicantumkan';
    const total = totals.get(jabatan) || { formasi: 0, kebutuhan: 0, instansi: new Set(), salaryMidpoints: [] };
    total.formasi += 1;
    total.kebutuhan += Number(item.jumlah) || 0;
    total.instansi.add(item.instansi || null);
    const minimum = Number(item.penghasilan_min);
    const maximum = Number(item.penghasilan_max);
    if (Number.isFinite(minimum) && minimum > 0 && Number.isFinite(maximum) && maximum > 0) {
      total.salaryMidpoints.push((minimum + maximum) / 2);
    }
    totals.set(jabatan, total);
  }

  const totalOpenings = [...totals.values()].reduce((total, value) => total + value.kebutuhan, 0);
  elements.jabatanSummaryTotal.textContent = formatNumber(totalOpenings);

  const rows = [...totals.entries()].sort(
    ([jabatanA, valueA], [jabatanB, valueB]) =>
      valueB.kebutuhan - valueA.kebutuhan || jabatanA.localeCompare(jabatanB, 'id'),
  );
  elements.jabatanSummaryBody.replaceChildren();

  if (rows.length === 0) {
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.colSpan = 6;
    cell.textContent = 'Tidak ada data jabatan.';
    row.append(cell);
    elements.jabatanSummaryBody.append(row);
    return;
  }

  for (const [index, [jabatan, value]] of rows.entries()) {
    const row = document.createElement('tr');
    const numberCell = document.createElement('td');
    numberCell.className = 'number-column';
    numberCell.textContent = formatNumber(index + 1);

    const jabatanCell = document.createElement('td');
    const jabatanText = document.createElement('span');
    jabatanText.className = 'agency-table-text';
    jabatanText.textContent = jabatan.toLocaleUpperCase('id-ID');
    jabatanCell.append(jabatanText);

    const instansiCell = document.createElement('td');
    const instansiList = document.createElement('div');
    instansiList.className = 'agency-pill-list';
    const agencies = [...value.instansi].sort((agencyA, agencyB) =>
      (agencyA || 'Instansi tidak dicantumkan').localeCompare(
        agencyB || 'Instansi tidak dicantumkan',
        'id',
      ),
    );
    for (const agency of agencies) {
      const label = agency || 'Instansi tidak dicantumkan';
      if (!agency) {
        const pill = document.createElement('span');
        pill.className = 'agency-pill';
        const pillText = document.createElement('span');
        pillText.className = 'agency-pill-text';
        pillText.textContent = label;
        pill.append(pillText);
        instansiList.append(pill);
        continue;
      }

      const pill = document.createElement('button');
      pill.className = 'agency-pill';
      pill.type = 'button';
      const pillText = document.createElement('span');
      pillText.className = 'agency-pill-text';
      pillText.textContent = label;
      pill.append(pillText);
      pill.setAttribute('aria-label', `Tampilkan formasi dari ${label}`);
      pill.addEventListener('click', () => {
        elements.agency.value = agency;
        updateResults();
      });
      instansiList.append(pill);
    }
    instansiCell.append(instansiList);

    const formasiCell = document.createElement('td');
    formasiCell.className = 'agency-formasi-cell';
    formasiCell.textContent = formatNumber(value.formasi);

    const salaryCell = document.createElement('td');
    salaryCell.className = 'agency-salary-cell';
    if (value.salaryMidpoints.length === 0) {
      salaryCell.textContent = 'Tidak dicantumkan';
    } else {
      const averageSalary =
        value.salaryMidpoints.reduce((total, salary) => total + salary, 0) /
        value.salaryMidpoints.length;
      salaryCell.textContent = formatSalary(Math.round(averageSalary));
    }

    const openingCell = document.createElement('td');
    openingCell.className = 'agency-opening-cell';
    openingCell.textContent = formatNumber(value.kebutuhan);

    row.append(numberCell, jabatanCell, instansiCell, formasiCell, salaryCell, openingCell);
    elements.jabatanSummaryBody.append(row);
  }
}

function refreshDisplayedFormasi() {
  const displayedFormasi = getDisplayedFormasi();
  populateAgencies(displayedFormasi);
  populateAgencySummary(displayedFormasi);
  populateJabatanSummary(displayedFormasi);
  updateResults();
}

async function loadFormasi() {
  try {
    const response = await fetch(DATA_URL);
    if (!response.ok) {
      throw new Error(`Permintaan data gagal (HTTP ${response.status}).`);
    }

    const data = await response.json();
    if (Array.isArray(data)) {
      formasi = data;
      allAgencies = [...new Set(data.map((item) => item.instansi).filter(Boolean))];
    } else if (data && Array.isArray(data.formasi) && Array.isArray(data.all_agencies)) {
      formasi = data.formasi;
      allAgencies = data.all_agencies;
    } else {
      throw new Error('Format clean.json tidak sesuai.');
    }
    refreshDisplayedFormasi();
  } catch (error) {
    elements.status.textContent = `Gagal memuat data: ${error.message}`;
    elements.status.dataset.error = 'true';
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.colSpan = 4;
    cell.textContent = 'Ringkasan instansi tidak dapat dimuat.';
    row.append(cell);
    elements.agencySummaryBody.replaceChildren(row);
    elements.resultCount.textContent = '0';
    elements.vacancyCount.textContent = '0';
    elements.empty.hidden = false;
  }
}

async function loadLastUpdated() {
  try {
    const response = await fetch('./last-updated.json');
    if (!response.ok) {
      throw new Error(`Permintaan waktu pembaruan gagal (HTTP ${response.status}).`);
    }

    const data = await response.json();
    const updatedAt = new Date(data.updated_at);
    if (!data.updated_at || Number.isNaN(updatedAt.getTime())) {
      throw new Error('Format waktu pembaruan tidak valid.');
    }

    elements.lastUpdated.dateTime = data.updated_at;
    elements.lastUpdated.textContent = new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Jakarta',
      timeZoneName: 'short',
    }).format(updatedAt);
  } catch (error) {
    elements.lastUpdated.textContent = 'Tidak tersedia';
    console.error('Failed to load update time:', error);
  }
}

elements.search.addEventListener('input', updateResults);
elements.agency.addEventListener('change', updateResults);
elements.showHidden.addEventListener('change', refreshDisplayedFormasi);
elements.sort.addEventListener('change', updateResults);
elements.filters.addEventListener('reset', () => {
  requestAnimationFrame(refreshDisplayedFormasi);
});
elements.closeDialog.addEventListener('click', () => elements.dialog.close());
elements.dialog.addEventListener('click', (event) => {
  if (event.target === elements.dialog) elements.dialog.close();
});

loadFormasi();
loadLastUpdated();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register('./service-worker.js');
      console.log('Service Worker registered:', registration.scope);
    } catch (error) {
      console.error('Service Worker registration failed:', error);
    }
  });
}
