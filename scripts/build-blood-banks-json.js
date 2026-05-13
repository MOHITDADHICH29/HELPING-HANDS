/**
 * One-shot: data/blood-banks.csv → public/data/blood-banks.json
 * Run: npm run build:data
 */
const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse/sync');

const root = path.join(__dirname, '..');
const src = path.join(root, 'data', 'blood-banks.csv');
const outDir = path.join(root, 'public', 'data');
const outFile = path.join(outDir, 'blood-banks.json');

function clean(s) {
  if (s == null) return '';
  return String(s).replace(/\r/g, '').trim();
}

function digitsOnly(s) {
  const m = clean(s).replace(/\D/g, '');
  return m.length >= 10 ? m.slice(0, 10) : clean(s).replace(/\s+/g, ' ').trim() || '';
}

const raw = fs.readFileSync(src, 'utf8');
const rows = parse(raw, {
  columns: true,
  skip_empty_lines: true,
  relax_column_count: true,
  relax_quotes: true,
  trim: true,
});

function normRow(row) {
  const o = {};
  Object.keys(row).forEach((k) => {
    o[k.trim()] = row[k];
  });
  return o;
}

const list = rows.map(normRow).map((row, i) => {
  const name = clean(row['Blood Bank Name'] || row['Blood bank name']);
  const mobileRaw = clean(row.Mobile || row['Mobile Nodal Officer'] || row['Contact Nodal Officer']);
  const mobile = digitsOnly(mobileRaw) || null;
  return {
    id: i + 1,
    name,
    state: clean(row.State),
    district: clean(row.District),
    city: clean(row.City),
    address: clean(row.Address),
    pincode: clean(row.Pincode),
    phone: clean(row['Contact No'] || row['Contact no']),
    mobile: mobile || clean(row.Mobile),
    email: clean(row.Email),
    category: clean(row.Category),
    bloodComponents: clean(row['Blood Component Available']),
    serviceTime: clean(row['Service Time']),
    website: clean(row.Website),
  };
}).filter((r) => r.name);

if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(list, null, 0), 'utf8');
console.log(`Wrote ${list.length} records → ${path.relative(root, outFile)}`);
