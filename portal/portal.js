import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { renderInvoice, INVOICE_CSS } from '../crm/invoice.js';

const SB_URL = 'https://vnztvasfojliizflrnix.supabase.co';
const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZuenR2YXNmb2psaWl6Zmxybml4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODEzNDQ4NjAsImV4cCI6MjA5NjkyMDg2MH0.ec2qhBYO58i9Zcmuk9tmZ4faf8epc0UebP8GKnENuGM';
const sb = window.__CRM_CLIENT__ || createClient(SB_URL, SB_KEY, { auth: { storageKey: 'buhat-portal-auth' } });
document.head.append(Object.assign(document.createElement('style'), { textContent: INVOICE_CSS }));

/* ---------- helpers ---------- */
const app = document.getElementById('app');
function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v;
    else if (k === 'value') e.value = v; else if (k === 'checked') e.checked = !!v;
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, ''); else e.setAttribute(k, v);
  }
  for (const k of kids.flat(Infinity)) if (k != null && k !== false) e.append(k instanceof Node ? k : String(k));
  return e;
}
let toastT;
function toast(msg, kind) {
  document.querySelectorAll('.toast').forEach((t) => t.remove());
  const t = h('div', { class: 'toast' + (kind ? ' ' + kind : ''), role: 'status' }, msg);
  document.body.append(t); clearTimeout(toastT); toastT = setTimeout(() => t.remove(), 4000);
}
async function rpc(name, args) {
  const { data, error } = await sb.rpc(name, args || {});
  if (error) { toast(error.message || 'Something went wrong', 'err'); throw error; }
  return data;
}
function modal(title, body, actions) {
  return new Promise((resolve) => {
    const close = (v) => { scrim.remove(); resolve(v); };
    const foot = h('div', { class: 'mf' });
    const scrim = h('div', { class: 'scrim', onmousedown: (e) => { if (e.target === scrim) close(null); } },
      h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
        h('div', { class: 'mh' }, h('h2', {}, title), h('button', { class: 'icon-btn', 'aria-label': 'Close', onclick: () => close(null) }, '✕')),
        h('div', { class: 'mb' }, body), foot));
    for (const a of actions) foot.append(h('button', { class: 'btn ' + (a.cls || ''), type: 'button', onclick: async (e) => {
      if (!a.run) return close(a.value ?? null);
      const b = e.currentTarget; b.disabled = true;
      try { const v = await a.run(); if (v !== false) close(v ?? true); } catch (err) { console.error(err); } finally { b.disabled = false; }
    } }, a.label));
    document.body.append(scrim);
    setTimeout(() => scrim.querySelector('input,select,textarea')?.focus(), 30);
  });
}
const fmtDate = (d) => (d ? new Date(d.length === 10 ? d + 'T00:00' : d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '');
const money = (v, c) => (v == null ? '' : new Intl.NumberFormat(undefined, { style: 'currency', currency: c || 'USD' }).format(v));
const hrs = (m) => { m = Number(m) || 0; const hh = Math.floor(m / 60), mm = m % 60; return !hh ? mm + 'm' : hh + 'h' + (mm ? ' ' + String(mm).padStart(2, '0') + 'm' : ''); };
const label = (t, el, full) => h('label', { class: 'f' + (full ? ' full' : '') }, h('span', {}, t), el);
const input = (v, attrs = {}) => h('input', { type: 'text', ...attrs, value: v ?? '' });
const select = (opts, v) => { const s = h('select', {}, opts.map((o) => h('option', { value: Array.isArray(o) ? o[0] : o }, Array.isArray(o) ? o[1] : o))); if (v != null) s.value = v; return s; };
const textarea = (v, attrs = {}) => { const t = h('textarea', attrs); t.value = v ?? ''; return t; };
const iso = (d) => { const z = new Date(d); z.setMinutes(z.getMinutes() - z.getTimezoneOffset()); return z.toISOString().slice(0, 10); };
const chip = (txt, cls = '') => h('span', { class: 'chip ' + cls }, txt);
const STATUS = { draft: ['Not submitted', 'grey'], submitted: ['Waiting for approval', 'peach'], approved: ['Approved', ''], queried: ['Queried', 'peach'],
  sent: ['Unpaid', 'peach'], paid: ['Paid', ''], void: ['Void', 'grey'], submitted_doc: ['Under review', 'peach'], rejected: ['Needs a new upload', 'peach'] };
const st = (k) => { const s = STATUS[k] || [k, 'grey']; return chip(s[0], s[1]); };
function logo(n) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 64 64'); s.setAttribute('width', n); s.setAttribute('height', n);
  s.innerHTML = '<path d="M9 38a23 23 0 0 0 46 0" fill="none" stroke="#ffb48f" stroke-width="9" stroke-linecap="round"/><circle cx="32" cy="30" r="10" fill="#1a8079" stroke="#fff" stroke-width="3"/>';
  return s;
}
const ROLES = ['Virtual assistant', 'Executive assistant', 'Sales development rep', 'Appointment setter', 'Customer service agent', 'Technical support', 'Other remote role'];
const DOC_KINDS = [['cv', 'CV'], ['id', 'Government ID'], ['nbi', 'NBI clearance'], ['internet', 'Proof of internet speed'], ['certificate', 'Certificate'], ['other', 'Other']];

/* ---------- state + shell ---------- */
let ME = null, MODE = null, mainEl;
const redirect = location.href.split('#')[0];

function shell() {
  const talentNav = [['overview', 'Overview'], ['profile', 'Profile'], ['documents', 'Documents'], ['time', 'Time'], ['invoices', 'Invoices']];
  const clientNav = [['candidates', 'Candidates'], ['team', 'Your team'], ['timesheets', 'Timesheets'], ['invoices', 'Invoices'], ['roles', 'Roles']];
  const nav = MODE === 'talent' ? talentNav : clientNav;
  mainEl = h('main', { class: 'pmain' });
  app.replaceChildren(
    h('header', { class: 'ptop' },
      h('a', { class: 'pbrand', href: '#/' }, logo(26), 'buhat', h('small', {}, MODE === 'talent' ? 'Talent' : 'Clients')),
      h('nav', { class: 'pnav' }, nav.map(([r, l]) => h('a', { href: '#/' + r, 'data-r': r }, l))),
      h('div', { class: 'pme' },
        ME.talent && ME.client ? h('button', { class: 'btn sm', onclick: () => { MODE = MODE === 'talent' ? 'client' : 'talent'; location.hash = ''; shell(); route(); } }, MODE === 'talent' ? 'Client view' : 'Talent view') : null,
        h('span', { class: 'dim' }, ME.email),
        h('button', { class: 'linkbtn', onclick: async () => { await sb.auth.signOut(); location.hash = ''; boot(); } }, 'Sign out'))),
    mainEl);
}
let seq = 0;
async function route() {
  const s = ++seq;
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const top = parts[0] || (MODE === 'talent' ? 'overview' : 'candidates');
  document.querySelectorAll('.pnav a').forEach((a) => a.classList.toggle('on', a.dataset.r === top));
  mainEl.replaceChildren(h('div', { class: 'empty' }, 'Loading…'));
  try {
    let v;
    if (top === 'invoice') v = await viewInvoice(parts[1]);
    else if (MODE === 'talent') v = await ({ overview: tOverview, profile: tProfile, documents: tDocuments, time: tTime, invoices: tInvoices }[top] || tOverview)();
    else v = await ({ candidates: cCandidates, team: cTeam, timesheets: cTimesheets, invoices: cInvoices, roles: cRoles }[top] || cCandidates)();
    if (s === seq) { mainEl.replaceChildren(v); window.scrollTo(0, 0); }
  } catch (e) { console.error(e); if (s === seq) mainEl.replaceChildren(h('div', { class: 'empty' }, 'Could not load this page. ' + (e.message || ''))); }
}
window.addEventListener('hashchange', () => { if (ME) route(); });
const page = (title, sub, ...kids) => h('div', {}, h('div', { class: 'top' }, h('div', {}, h('h1', {}, title), sub ? h('p', { class: 'dim', style: 'margin:4px 0 0' }, sub) : null)), ...kids);
const card = (title, ...kids) => h('div', { class: 'card' }, title ? h('div', { class: 'hd' }, h('h3', {}, title)) : null, h('div', { class: 'bd' }, ...kids));

/* ---------- invoice (both) ---------- */
async function viewInvoice(id) {
  const d = await rpc('portal_invoice', { p_id: id });
  return h('div', {}, h('div', { class: 'top noprint' }, h('a', { href: '#/invoices', class: 'btn ghost' }, '← Invoices'), h('span', { style: 'flex:1' }),
    h('button', { class: 'btn pri', onclick: () => window.print() }, 'Download PDF / Print')), renderInvoice(h, d));
}
const invoiceList = (rows, empty) => rows.length
  ? h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' }, h('thead', {}, h('tr', {}, ['Invoice', 'Issued', 'Due', 'Amount', 'Status'].map((x) => h('th', {}, x)))),
    h('tbody', {}, rows.map((i) => h('tr', { class: 'rw', onclick: () => (location.hash = '#/invoice/' + i.id) },
      h('td', { class: 't' }, i.number), h('td', {}, fmtDate(i.issue_date)), h('td', {}, fmtDate(i.due_date)), h('td', {}, money(i.total, i.currency)), h('td', {}, st(i.status)))))))
  : h('div', { class: 'card empty' }, empty);

/* ---------- talent ---------- */
async function tOverview() {
  const t = ME.talent; const d = await rpc('portal_talent_data');
  const p = t.props || {};
  const steps = [
    ['Complete your profile', !!(t.headline && t.summary && p.skills), '#/profile'],
    ['Add your intro video link', !!t.video_url, '#/profile'],
    ['Upload your CV', !!t.cv_path || d.documents.some((x) => x.kind === 'cv'), '#/documents'],
    ['Upload a government ID', d.documents.some((x) => x.kind === 'id'), '#/documents'],
    ['Add your payout details', !!(t.payout && t.payout.details), '#/profile'],
  ];
  return page('Hi ' + t.first_name, null,
    h('div', { class: 'stats' },
      h('div', { class: 'card stat' }, h('b', { style: 'font-size:20px' }, t.stage || 'Applied'), h('span', {}, 'Application status')),
      h('div', { class: 'card stat' }, h('b', {}, d.placements.length), h('span', {}, 'Active placements')),
      h('div', { class: 'card stat' }, h('b', {}, d.timesheets.filter((x) => x.status === 'draft' || x.status === 'queried').length), h('span', {}, 'Timesheets to submit'))),
    h('div', { class: 'grid2', style: 'grid-template-columns:1fr 1fr' },
      card('Get client-ready', h('p', { class: 'dim', style: 'margin-top:0' }, 'Clients only see shortlisted talent, so a complete profile and a short video help you get picked.'),
        steps.map(([l, done, href]) => h('a', { href, class: 'task', style: 'text-decoration:none;color:inherit' }, h('span', { class: 'tick' + (done ? ' on' : '') }, done ? '✓' : ''), h('div', { class: 'tt' }, l)))),
      card('Your placements', d.placements.length ? d.placements.map((x) => h('div', { class: 'task' }, h('div', {}, h('div', { class: 'tt' }, x.job + (x.company ? ' · ' + x.company : '')),
        h('div', { class: 'tm' }, (x.start_date ? 'Started ' + fmtDate(x.start_date) + ' · ' : '') + (x.rate ? money(x.rate, x.currency) + ' per hour' : '')))))
        : h('span', { class: 'dim' }, 'Once you are placed with a client, you can track your time here.'))));
}

async function tProfile() {
  const t = ME.talent, p = t.props || {}, pay = t.payout || {};
  const f = {
    first_name: input(t.first_name, { autocomplete: 'given-name' }), last_name: input(t.last_name, { autocomplete: 'family-name' }),
    phone: input(t.phone, { type: 'tel' }), role: select(ROLES.includes(t.role) || !t.role ? ROLES : [t.role, ...ROLES], t.role || ROLES[0]),
    country: input(t.country || 'Philippines'), headline: input(t.headline, { placeholder: 'e.g. Executive assistant for busy founders, 5 years' }),
    summary: textarea(t.summary, { placeholder: 'A few sentences clients will read: what you do best, tools you know, the kind of work you enjoy.' }),
    skills: textarea(p.skills, { placeholder: 'e.g. Google Workspace, HubSpot, cold calling, Canva', style: 'min-height:60px' }),
    years_experience: input(p.years_experience, { type: 'number', min: 0, max: 50, step: 0.5 }),
    availability: select(['Immediately', 'Within 2 weeks', 'Within a month', 'Later'], p.availability || 'Immediately'),
    hours: select(['Full-time', 'Part-time', 'Either'], p.hours || 'Full-time'),
    expected_rate: input(p.expected_rate, { placeholder: 'e.g. USD 6 per hour' }), linkedin: input(p.linkedin, { type: 'url', placeholder: 'https://linkedin.com/in/…' }),
    video_url: input(t.video_url, { type: 'url', placeholder: 'https://youtu.be/… or a Loom / Google Drive link' }),
  };
  const pm = select(['Wise', 'Bank transfer', 'GCash', 'PayPal', 'Other'], pay.method || 'Wise');
  const pn = input(pay.account_name), pd = textarea(pay.details, { placeholder: 'Wise email, or bank name, account number and branch', style: 'min-height:60px' });
  const save = h('button', { class: 'btn pri', onclick: async () => {
    if (!f.first_name.value.trim()) return toast('Add your first name', 'err');
    const v = f.video_url.value.trim(); if (v && !/^https?:\/\//i.test(v)) return toast('The video link should start with https://', 'err');
    const body = Object.fromEntries(Object.entries(f).map(([k, el]) => [k, el.value.trim()]));
    body.payout = { method: pm.value, account_name: pn.value.trim(), details: pd.value.trim() };
    save.disabled = true;
    try { await rpc('portal_talent_save', { p: body }); ME = await rpc('portal_me'); toast('Profile saved'); } finally { save.disabled = false; }
  } }, 'Save profile');
  return page('Your profile', 'Your name is shown to clients as first name and last initial until you are hired. Your email, phone and CV are never shown to clients.',
    h('div', { class: 'stack' },
      card('About you', h('div', { class: 'formgrid' }, label('First name', f.first_name), label('Last name', f.last_name), label('Mobile or WhatsApp', f.phone),
        label('Country', f.country), label('Role you want', f.role), label('Years of relevant experience', f.years_experience),
        label('When can you start?', f.availability), label('Hours', f.hours), label('Expected rate', f.expected_rate), label('LinkedIn', f.linkedin))),
      card('What clients see', h('div', { class: 'formgrid' }, label('Headline', f.headline, 1), label('Summary', f.summary, 1), label('Skills and tools', f.skills, 1),
        label('Intro video link', f.video_url, 1),
        h('p', { class: 'dim full', style: 'margin:0;font-size:12.5px' }, 'Record 1 to 2 minutes introducing yourself in English. Upload it to YouTube as "Unlisted", to Loom, or to Google Drive shared as "Anyone with the link", then paste the link here.'))),
      card('How we pay you', h('p', { class: 'dim', style: 'margin-top:0' }, 'Only buhat sees this. We pay you after the client pays for your approved hours.'),
        h('div', { class: 'formgrid' }, label('Method', pm), label('Account name', pn), label('Account details', pd, 1))),
      h('div', {}, save)));
}

async function tDocuments() {
  const d = await rpc('portal_talent_data');
  const kind = select(DOC_KINDS, 'cv');
  const file = h('input', { type: 'file', accept: '.pdf,.doc,.docx,.jpg,.jpeg,.png,.webp,.heic' });
  const btn = h('button', { class: 'btn pri', onclick: async () => {
    const f = file.files[0]; if (!f) return toast('Choose a file first', 'err');
    if (f.size > 10 * 1024 * 1024) return toast('Files must be 10 MB or smaller', 'err');
    btn.disabled = true; btn.textContent = 'Uploading…';
    try {
      const path = `talent/${ME.talent.id}/${crypto.randomUUID()}-${f.name.replace(/[^\w.-]+/g, '_').slice(-100)}`;
      const { error } = await sb.storage.from('crm-cvs').upload(path, f, { contentType: f.type || undefined });
      if (error) { toast(error.message, 'err'); return; }
      await rpc('portal_doc_add', { p_kind: kind.value, p_name: f.name, p_path: path });
      toast('Uploaded'); route();
    } finally { btn.disabled = false; btn.textContent = 'Upload'; }
  } }, 'Upload');
  const kl = Object.fromEntries(DOC_KINDS);
  return page('Documents', 'Upload your CV and the documents we need to place you. Only the buhat team can see them.',
    h('div', { class: 'stack' },
      card('Upload a document', h('div', { style: 'display:flex;gap:10px;flex-wrap:wrap;align-items:end' }, label('Type', kind), label('File (PDF, Word or photo, up to 10 MB)', file), btn)),
      card('Your documents', d.documents.length ? d.documents.map((x) => h('div', { class: 'task', style: 'align-items:center' },
        h('div', { style: 'flex:1;min-width:0' }, h('div', { class: 'tt' }, kl[x.kind] || x.kind), h('div', { class: 'tm' }, x.name + ' · ' + fmtDate(x.created_at)), x.note ? h('div', { class: 'tm' }, 'Note: ' + x.note) : null),
        st(x.status === 'submitted' ? 'submitted_doc' : x.status),
        h('button', { class: 'btn sm', onclick: async () => { const { data, error } = await sb.storage.from('crm-cvs').createSignedUrl(x.path, 300); if (error) return toast(error.message, 'err'); window.open(data.signedUrl, '_blank'); } }, 'View'),
        x.status !== 'approved' ? h('button', { class: 'btn sm danger', onclick: async () => { await rpc('portal_doc_delete', { p_id: x.id }); route(); } }, 'Remove') : null))
        : h('span', { class: 'dim' }, 'Nothing uploaded yet.'))));
}

async function tTime() {
  const d = await rpc('portal_talent_data');
  if (!d.placements.length) return page('Time', null, h('div', { class: 'card empty' }, 'Time tracking opens once you are placed with a client.'));
  let pid = localStorage.getItem('portal.pl'); if (!d.placements.some((x) => x.id === pid)) pid = d.placements[0].id;
  const plSel = select(d.placements.map((x) => [x.id, x.job + (x.company ? ' · ' + x.company : '')]), pid);
  plSel.addEventListener('change', () => { localStorage.setItem('portal.pl', plSel.value); route(); });
  // timer
  const key = 'portal.timer.' + pid;
  const started = Number(localStorage.getItem(key)) || 0;
  const clock = h('div', { class: 'clock' }, '0:00:00');
  const note = input(localStorage.getItem(key + '.note') || '', { placeholder: 'What are you working on?' });
  note.addEventListener('input', () => localStorage.setItem(key + '.note', note.value));
  const tick = () => { if (!document.body.contains(clock)) return clearInterval(iv); const s = started ? Math.floor((Date.now() - started) / 1000) : 0; clock.textContent = `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
  const iv = setInterval(tick, 1000); tick();
  const timerBtn = h('button', { class: 'btn pri big', onclick: async () => {
    if (!started) { localStorage.setItem(key, String(Date.now())); return route(); }
    const mins = Math.max(1, Math.round((Date.now() - started) / 60000));
    timerBtn.disabled = true;
    try {
      // split across midnight is rare; log against the start date
      await rpc('portal_time_add', { p_placement: pid, p_date: iso(started), p_minutes: Math.min(mins, 1440), p_note: note.value.trim() || null });
      localStorage.removeItem(key); localStorage.removeItem(key + '.note'); toast('Logged ' + hrs(mins)); route();
    } finally { timerBtn.disabled = false; }
  } }, started ? 'Stop and log time' : 'Start timer');
  // manual entry
  const md = input(iso(new Date()), { type: 'date', max: iso(new Date()) }), mh = input('', { type: 'number', min: 0, max: 24, placeholder: '0' }), mm = input('', { type: 'number', min: 0, max: 59, placeholder: '0' }), mn = input('', { placeholder: 'Note (optional)' });
  const addBtn = h('button', { class: 'btn', onclick: async () => {
    const mins = (Number(mh.value) || 0) * 60 + (Number(mm.value) || 0);
    if (!mins) return toast('Enter hours or minutes', 'err');
    await rpc('portal_time_add', { p_placement: pid, p_date: md.value, p_minutes: mins, p_note: mn.value.trim() || null }); toast('Added'); route();
  } }, 'Add time');
  const sheets = d.timesheets.filter((t) => t.placement_id === pid);
  return page('Time', 'Log your hours each day. Submit each week\'s timesheet so the client can approve it.',
    h('div', { class: 'stack' },
      d.placements.length > 1 ? label('Placement', plSel) : null,
      h('div', { class: 'card timer' }, h('div', { class: 'bd', style: 'display:flex;gap:16px;align-items:center;flex-wrap:wrap' }, clock, h('div', { style: 'flex:1;min-width:200px' }, note), timerBtn)),
      card('Add time manually', h('div', { style: 'display:flex;gap:10px;flex-wrap:wrap;align-items:end' }, label('Date', md), h('div', { style: 'width:80px' }, label('Hours', mh)), h('div', { style: 'width:80px' }, label('Minutes', mm)), h('div', { style: 'flex:1;min-width:180px' }, label('Note', mn)), addBtn)),
      sheets.length ? sheets.map((t) => {
        const total = t.entries.reduce((a, e) => a + e.minutes, 0); const editable = t.status === 'draft' || t.status === 'queried';
        return h('div', { class: 'card' }, h('div', { class: 'hd' }, h('h3', {}, 'Week of ' + fmtDate(t.week_start)), st(t.status), h('b', {}, hrs(total)),
          editable ? h('button', { class: 'btn sm pri', onclick: async () => { await rpc('portal_timesheet_submit', { p_id: t.id }); toast('Submitted for approval'); route(); } }, t.status === 'queried' ? 'Resubmit' : 'Submit week') : null),
          h('div', { class: 'bd' }, t.client_note ? h('p', { class: 'note' }, 'Client note: ' + t.client_note) : null,
            t.entries.map((e) => h('div', { class: 'task', style: 'align-items:center' }, h('div', { style: 'width:110px' }, new Date(e.work_date + 'T00:00').toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })),
              h('b', { style: 'width:80px' }, hrs(e.minutes)), h('div', { class: 'dim', style: 'flex:1' }, e.note || ''),
              editable ? h('button', { class: 'icon-btn', 'aria-label': 'Delete entry', onclick: async () => { await rpc('portal_time_delete', { p_id: e.id }); route(); } }, '✕') : null))));
      }) : h('div', { class: 'card empty' }, 'No time logged yet.')));
}

async function tInvoices() {
  const d = await rpc('portal_talent_data');
  return page('Invoices', 'Your invoices to buhat are created automatically from approved timesheets once the client has paid. We then pay you using your payout details.',
    invoiceList(d.invoices, 'No invoices yet.'));
}

/* ---------- client ---------- */
let CD = null;
const loadClient = async () => (CD = await rpc('portal_client_data'));
const CSTAT = { interview_requested: 'Interview requested', hire_requested: 'Hire requested', passed: 'Passed' };

function videoBlock(url) {
  if (!url) return null;
  let embed = null;
  const yt = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([\w-]{11})/);
  const loom = url.match(/loom\.com\/share\/([\w]+)/);
  if (yt) embed = 'https://www.youtube-nocookie.com/embed/' + yt[1];
  else if (loom) embed = 'https://www.loom.com/embed/' + loom[1];
  return embed ? h('div', { class: 'vid' }, h('iframe', { src: embed, allow: 'fullscreen; picture-in-picture', allowfullscreen: true, loading: 'lazy', title: 'Intro video' }))
    : h('a', { class: 'btn', href: url, target: '_blank', rel: 'noopener' }, '▶ Watch intro video');
}
async function cAction(c, action) {
  const titles = { interview: 'Request an interview with ' + c.name, hire: 'Hire ' + c.name, pass: 'Pass on ' + c.name };
  const hint = { interview: 'Suggest a few times that work for you (with your time zone).', hire: 'When would you like them to start? Anything we should know?', pass: 'What wasn\'t the right fit? It helps us find better matches.' };
  const t = textarea('', { placeholder: hint[action] });
  const ok = await modal(titles[action], [h('p', { class: 'dim full', style: 'margin:0' }, hint[action]), h('div', { class: 'full' }, t)],
    [{ label: 'Cancel' }, { label: action === 'pass' ? 'Pass' : 'Send', cls: 'pri', run: async () => { await rpc('portal_client_action', { p_placement: c.placement_id, p_action: action, p_note: t.value.trim() || null }); } }]);
  if (ok) { toast(action === 'pass' ? 'Thanks for the feedback' : 'Sent. We will be in touch shortly.'); route(); }
}
async function cCandidates() {
  await loadClient();
  const list = CD.candidates.filter((c) => c.stage_kind !== 'won');
  return page('Candidates', 'People we have shortlisted for your roles.',
    list.length ? h('div', { class: 'cands' }, list.map((c) => h('div', { class: 'card cand' },
      videoBlock(c.video_url),
      h('div', { class: 'bd' },
        h('div', { style: 'display:flex;gap:8px;align-items:flex-start' }, h('div', { style: 'flex:1' }, h('h2', {}, c.name), h('div', { class: 'dim' }, [c.headline || c.role, c.country].filter(Boolean).join(' · '))),
          c.client_status ? chip(CSTAT[c.client_status] || c.client_status, c.client_status === 'passed' ? 'grey' : 'peach') : null),
        h('div', { class: 'facts' }, h('span', {}, 'For: ' + c.job), c.years_experience != null ? h('span', {}, c.years_experience + ' yrs experience') : null,
          c.availability ? h('span', {}, c.availability) : null, c.hours ? h('span', {}, c.hours) : null, c.rate ? h('span', {}, h('b', {}, money(c.rate, c.currency) + '/hr')) : null),
        c.summary ? h('p', { style: 'white-space:pre-wrap' }, c.summary) : null,
        c.skills ? h('p', { class: 'dim', style: 'font-size:13px' }, h('b', {}, 'Skills: '), c.skills) : null,
        c.client_status !== 'passed' ? h('div', { class: 'acts' },
          h('button', { class: 'btn', onclick: () => cAction(c, 'interview') }, 'Request interview'),
          h('button', { class: 'btn pri', onclick: () => cAction(c, 'hire') }, 'Hire'),
          h('button', { class: 'btn ghost', onclick: () => cAction(c, 'pass') }, 'Pass')) : null))))
      : h('div', { class: 'card empty' }, 'No candidates to review right now. We\'ll email you when we shortlist someone.'));
}
async function cTeam() {
  await loadClient();
  const team = CD.candidates.filter((c) => c.stage_kind === 'won');
  return page('Your team', null, team.length ? h('div', { class: 'card' }, h('div', { class: 'bd' }, team.map((c) => h('div', { class: 'task' },
    h('div', { style: 'flex:1' }, h('div', { class: 'tt' }, c.name), h('div', { class: 'tm' }, c.job + (c.start_date ? ' · since ' + fmtDate(c.start_date) : ''))),
    c.rate ? h('b', {}, money(c.rate, c.currency) + '/hr') : null))))
    : h('div', { class: 'card empty' }, 'Nobody placed yet.'));
}
async function cTimesheets() {
  await loadClient();
  const rows = CD.timesheets;
  return page('Timesheets', `Approve each week's hours. Timesheets you don't respond to are approved automatically after ${ME.settings?.auto_approve_days ?? 2} days.`,
    rows.length ? rows.map((t) => h('div', { class: 'card', style: 'margin-bottom:12px' },
      h('div', { class: 'hd' }, h('h3', { style: 'text-transform:none;letter-spacing:0;color:var(--ink);font-size:15px' }, t.name + ' · week of ' + fmtDate(t.week_start)), st(t.status), h('b', {}, hrs(t.minutes))),
      h('div', { class: 'bd' },
        h('details', {}, h('summary', { class: 'dim', style: 'cursor:pointer' }, 'Daily breakdown'), t.entries.map((e) => h('div', { class: 'task' },
          h('div', { style: 'width:110px' }, new Date(e.work_date + 'T00:00').toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })), h('b', { style: 'width:80px' }, hrs(e.minutes)), h('div', { class: 'dim' }, e.note || '')))),
        t.client_note ? h('p', { class: 'note' }, 'Your note: ' + t.client_note) : null,
        t.approved_by ? h('p', { class: 'dim', style: 'font-size:12.5px' }, 'Approved by ' + t.approved_by) : null,
        t.status === 'submitted' ? h('div', { class: 'acts' },
          h('button', { class: 'btn pri', onclick: async () => { await rpc('portal_client_timesheet', { p_id: t.id, p_action: 'approve', p_note: null }); toast('Approved'); route(); } }, 'Approve'),
          h('button', { class: 'btn', onclick: async () => {
            const n = textarea('', { placeholder: 'Which day or entry looks wrong?' });
            if (await modal('Query this timesheet', [h('div', { class: 'full' }, n)], [{ label: 'Cancel' }, { label: 'Send query', cls: 'pri', run: async () => { if (!n.value.trim()) { toast('Add a short note', 'err'); return false; } await rpc('portal_client_timesheet', { p_id: t.id, p_action: 'query', p_note: n.value.trim() }); } }])) { toast('Query sent'); route(); }
          } }, 'Query')) : null)))
      : h('div', { class: 'card empty' }, 'No timesheets yet.'));
}
async function cInvoices() {
  await loadClient();
  return page('Invoices', null, invoiceList(CD.invoices, 'No invoices yet.'));
}
async function cRoles() {
  await loadClient();
  const STAT = { requested: 'Requested', open: 'Open', on_hold: 'On hold', filled: 'Filled', closed: 'Closed' };
  const t = input('', { placeholder: 'e.g. Customer service agent' }), o = input('1', { type: 'number', min: 1, max: 50 }), hr = select(['Full-time', 'Part-time']), tz = input('', { placeholder: 'e.g. 9am to 5pm UK time' }), ds = textarea('', { placeholder: 'Main tasks, tools, must-haves' });
  return page('Roles', null, h('div', { class: 'stack' },
    card('Your roles', CD.jobs.length ? CD.jobs.map((j) => h('div', { class: 'task' }, h('div', { style: 'flex:1' }, h('div', { class: 'tt' }, j.title), h('div', { class: 'tm' }, j.openings + ' opening' + (j.openings === 1 ? '' : 's') + ' · added ' + fmtDate(j.created_at))), chip(STAT[j.status] || j.status, j.status === 'requested' ? 'peach' : ''))) : h('span', { class: 'dim' }, 'No roles yet.')),
    card('Request a new role', h('div', { class: 'formgrid' }, label('Job title', t, 1), label('How many people', o), label('Hours', hr), label('Working hours / time zone', tz, 1), label('Details', ds, 1),
      h('div', { class: 'full' }, h('button', { class: 'btn pri', onclick: async () => {
        if (!t.value.trim()) return toast('Add a job title', 'err');
        await rpc('portal_client_request_role', { p: { title: t.value.trim(), openings: o.value, hours: hr.value, timezone: tz.value.trim(), description: ds.value.trim() } });
        toast('Sent. We will start shortlisting.'); route();
      } }, 'Send request'))))));
}

/* ---------- sign in ---------- */
function viewLogin(msg) {
  const email = h('input', { type: 'email', placeholder: 'you@example.com', autocomplete: 'email' });
  const pw = h('input', { type: 'password', placeholder: 'Password', autocomplete: 'current-password' });
  const out = h('p', { class: 'msg', role: 'status' }, msg || '');
  let usePw = false;
  const pwRow = h('div', { class: 'hide' }, h('label', { class: 'f' }, h('span', {}, 'Password'), pw));
  const go = h('button', { class: 'btn pri', type: 'submit', style: 'justify-content:center' }, 'Email me a sign-in link');
  const toggle = h('button', { type: 'button', class: 'linkbtn', onclick: () => { usePw = !usePw; pwRow.classList.toggle('hide', !usePw); go.textContent = usePw ? 'Sign in' : 'Email me a sign-in link'; toggle.textContent = usePw ? 'Use an email link instead' : 'Use a password instead'; } }, 'Use a password instead');
  app.replaceChildren(h('div', { class: 'login' }, h('div', { class: 'card box' },
    h('div', { class: 'brand' }, logo(30), 'buhat'),
    h('h2', { style: 'margin:0 0 4px' }, 'Talent and client portal'),
    h('p', { class: 'dim', style: 'margin:0 0 16px' }, 'Sign in with the email you applied with, or the email we invited.'),
    h('form', { onsubmit: async (e) => {
      e.preventDefault(); const em = email.value.trim(); if (!/^\S+@\S+\.\S+$/.test(em)) { out.textContent = 'Enter a valid email.'; return; }
      go.disabled = true;
      try {
        if (usePw) { const { error } = await sb.auth.signInWithPassword({ email: em, password: pw.value }); if (error) out.textContent = error.message; else boot(); }
        else { const { error } = await sb.auth.signInWithOtp({ email: em, options: { emailRedirectTo: redirect } }); out.textContent = error ? error.message : 'Check your inbox for a sign-in link. It can take a minute.'; }
      } finally { go.disabled = false; }
    } }, h('label', { class: 'f' }, h('span', {}, 'Email'), email), pwRow, go,
      h('div', { style: 'display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap' }, toggle,
        h('button', { type: 'button', class: 'linkbtn', onclick: async () => {
          if (!email.value.trim()) { out.textContent = 'Type your email first.'; return; }
          const { error } = await sb.auth.resetPasswordForEmail(email.value.trim(), { redirectTo: redirect });
          out.textContent = error ? error.message : 'Check your inbox for a link to set a password.';
        } }, 'Set or reset password')), out))));
}
function viewSetPassword() {
  const pw = h('input', { type: 'password', placeholder: 'New password (8+ characters)', autocomplete: 'new-password' }); const out = h('p', { class: 'msg' });
  app.replaceChildren(h('div', { class: 'login' }, h('div', { class: 'card box' }, h('div', { class: 'brand' }, logo(30), 'Set a password'),
    h('form', { onsubmit: async (e) => { e.preventDefault(); if (pw.value.length < 8) { out.textContent = 'Use at least 8 characters.'; return; }
      const { error } = await sb.auth.updateUser({ password: pw.value }); if (error) out.textContent = error.message; else { recovering = false; toast('Password saved'); boot(); } } },
    pw, h('button', { class: 'btn pri', type: 'submit' }, 'Save password'), out))));
}
function viewApply() {
  const f = { first_name: input(''), last_name: input(''), phone: input('', { type: 'tel' }), role: select(ROLES), country: input('Philippines') };
  app.replaceChildren(h('div', { class: 'login' }, h('div', { class: 'card box', style: 'width:min(460px,100%)' },
    h('div', { class: 'brand' }, logo(30), 'buhat'),
    h('h2', { style: 'margin:0 0 4px' }, 'Create your talent profile'),
    h('p', { class: 'dim', style: 'margin:0 0 14px' }, `Signed in as ${ME.email}. Are you a client? Ask your buhat contact to give this email portal access.`),
    h('div', { class: 'formgrid' }, label('First name', f.first_name), label('Last name', f.last_name), label('Mobile or WhatsApp', f.phone), label('Country', f.country), label('Role you want', f.role, 1),
      h('div', { class: 'full', style: 'display:flex;gap:10px;justify-content:space-between;align-items:center' },
        h('button', { class: 'linkbtn', onclick: async () => { await sb.auth.signOut(); boot(); } }, 'Sign out'),
        h('button', { class: 'btn pri', onclick: async () => {
          if (!f.first_name.value.trim()) return toast('Add your first name', 'err');
          await rpc('portal_talent_apply', { p: Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v.value.trim()])) });
          toast('Welcome to buhat!'); location.hash = '#/profile'; boot();
        } }, 'Continue'))))));
}

/* ---------- boot ---------- */
let recovering = false;
sb.auth.onAuthStateChange((ev) => { if (ev === 'PASSWORD_RECOVERY') { recovering = true; viewSetPassword(); } });
async function boot() {
  if (recovering) return;
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return viewLogin();
  try { ME = await rpc('portal_me'); } catch { return viewLogin('Could not load your account. Please try again.'); }
  if (!ME.email) { await sb.auth.signOut(); return viewLogin('Please confirm your email address first, then sign in with an email link.'); }
  if (!ME.talent && !ME.client) return viewApply();
  MODE = MODE && ME[MODE] ? MODE : ME.client && !ME.talent ? 'client' : ME.talent ? 'talent' : 'client';
  if (ME.client && ME.talent && localStorage.getItem('portal.mode')) MODE = localStorage.getItem('portal.mode');
  shell(); route();
}
boot();
