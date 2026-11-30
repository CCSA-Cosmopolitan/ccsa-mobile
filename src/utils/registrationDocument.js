export function escapeDocument(value) { return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]); }
export function certificateReference(farmer) {
  const reference = farmer?.certificateId || farmer?.certificate?.certificateId;
  return typeof reference === 'string' && reference.trim() ? reference.trim() : null;
}
export function certificateVerificationUrl(farmer, origin) {
  const reference = certificateReference(farmer);
  if (!reference) return null;
  const url = new URL(origin);
  if (!['https:', 'http:'].includes(url.protocol)) return null;
  return `${url.origin}/verify-certificate/${encodeURIComponent(reference)}`;
}
export function registrationDocument(farmer, origin, boundary = '') {
  const reference = certificateReference(farmer);
  const url = certificateVerificationUrl(farmer, origin);
  const row = (label, value) => `<div class="field"><dt>${escapeDocument(label)}</dt><dd>${escapeDocument(value || 'Not recorded')}</dd></div>`;
  const fullName = [farmer.firstName, farmer.middleName, farmer.lastName].filter(Boolean).join(' ') || farmer.fullName;
  return `<!doctype html><html><head><meta charset="utf-8"><title>CCSA farmer registration record</title><style>
  @page{size:A4 portrait;margin:16mm}*{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#142e3d;font-size:11px;line-height:1.6;margin:0}header{border-bottom:3px solid #0f766e;padding-bottom:18px}header strong{font-size:24px;letter-spacing:1px}header p{margin:2px 0;color:#516774}h1{font-size:25px;line-height:1.25;margin:24px 0 8px}h2{font-size:14px;margin:22px 0 12px;color:#0f766e}h3{font-size:21px;margin:16px 0}dl{display:flex;flex-wrap:wrap;margin:0;gap:12px}.field{width:calc(50% - 6px);padding-bottom:9px;border-bottom:1px solid #d8e3e9;break-inside:avoid}dt{color:#516774;font-size:10px}dd{margin:3px 0 0;font-weight:600;overflow-wrap:anywhere}.notice{background:#edf3f6;padding:12px;border-radius:6px;margin:18px 0}.boundary{break-before:page}.boundary svg{width:100%;max-height:380px}footer{margin-top:28px;border-top:1px solid #d8e3e9;padding-top:12px;font-size:10px;color:#516774}a{color:#0f766e;overflow-wrap:anywhere}
  </style></head><body><header><strong>CCSA FIMS</strong><p>Centre for Climate-Smart Agriculture</p><p>Cosmopolitan University Abuja</p></header><h1>Farmer registration record</h1><div class="notice">${reference ? 'Certificate reference supplied by the registry. Check its current status using the public verification page.' : 'Registration preview · This device-generated record does not establish certificate issuance or identity verification.'}</div><h3>${escapeDocument(fullName || 'Name not recorded')}</h3>
  <h2>Registration details</h2><dl>${row('Farmer reference', farmer.id)}${row('Certificate reference', reference || 'Not supplied by registry')}${row('NIN', farmer.nin)}${row('Registration status', farmer.status)}${row('Phone', farmer.phone)}${row('Email', farmer.email)}${row('Gender', farmer.gender)}${row('Date of birth', farmer.dateOfBirth)}</dl>
  <h2>Location and assignment</h2><dl>${row('Captured address', farmer.address || farmer.residentialAddress)}${row('State', farmer.state)}${row('Local government area', farmer.lga || farmer.localGovernment)}${row('Ward', farmer.ward)}${row('Polling unit', farmer.pollingUnit)}${row('Cluster', farmer.cluster?.title || farmer.cluster?.name || farmer.clusterTitle)}</dl>
  ${url ? `<h2>Public verification</h2><a href="${escapeDocument(url)}">${escapeDocument(url)}</a>` : ''}<footer>Generated on this device: ${escapeDocument(new Date().toLocaleString())}. Missing fields are shown explicitly. Registration and certificate issuance do not establish intervention eligibility or payment approval.</footer>${boundary ? `<section class="boundary"><h2>Recorded farm boundary preview</h2><p>Preview of captured geometry; not a cadastral survey.</p>${boundary}</section>` : ''}</body></html>`;
}
