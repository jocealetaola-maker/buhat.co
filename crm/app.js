import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
import { renderInvoice, INVOICE_CSS } from './invoice.js';

const SB_URL = 'https://vnztvasfojliizflrnix.supabase.co';
const SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZuenR2YXNmb2psaWl6Zmxybml4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODEzNDQ4NjAsImV4cCI6MjA5NjkyMDg2MH0.ec2qhBYO58i9Zcmuk9tmZ4faf8epc0UebP8GKnENuGM';
const sb = window.__CRM_CLIENT__ || createClient(SB_URL, SB_KEY, { auth: { storageKey: 'buhat-crm-auth' } });
document.head.append(Object.assign(document.createElement('style'), { textContent: INVOICE_CSS }));

/* ---------------- tiny DOM helpers ---------------- */
const app = document.getElementById('app');
function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'style') e.style.cssText = v;
    else if (k === 'value') e.value = v;
    else if (k === 'checked') e.checked = !!v;
    else if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
    else if (v === true) e.setAttribute(k, '');
    else e.setAttribute(k, v);
  }
  for (const k of kids.flat(Infinity)) if (k != null && k !== false) e.append(k instanceof Node ? k : String(k));
  return e;
}
const svg = (d) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '2'); s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.innerHTML = d; return s; };
const I = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  lead: '<path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/>',
  applicant: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  placement: '<path d="M8 12l3 3 5-6"/><rect x="3" y="3" width="18" height="18" rx="4"/>',
  job: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  contact: '<rect x="4" y="3" width="16" height="18" rx="2"/><circle cx="12" cy="10" r="3"/><path d="M8 17c.8-2 2.2-3 4-3s3.2 1 4 3"/>',
  company: '<path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"/><path d="M16 9h3a1 1 0 0 1 1 1v11"/><path d="M8 7h4M8 11h4M8 15h4M2 21h20"/>',
  task: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 12l3 3 5-5"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  note: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  form: '<path d="M4 4h16v12H5l-1 4z"/>',
  stage: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  sequence: '<path d="M4 6h10M4 12h16M4 18h7"/>',
  workflow: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  billing: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>',
  up: '<path d="M6 15l6-6 6 6"/>', down: '<path d="M6 9l6 6 6-6"/>',
};
const ico = (n) => svg(I[n] || I.note);

let toastT;
function toast(msg, kind) {
  document.querySelectorAll('.toast').forEach((t) => t.remove());
  const t = h('div', { class: 'toast' + (kind ? ' ' + kind : ''), role: 'status' }, msg);
  document.body.append(t); clearTimeout(toastT); toastT = setTimeout(() => t.remove(), 3500);
}
async function q(p) {
  const { data, error, count } = await p;
  if (error) { toast(error.message || 'Something went wrong', 'err'); throw error; }
  return count != null && data == null ? count : data;
}
function modal(title, body, actions, opts = {}) {
  return new Promise((resolve) => {
    const close = (v) => { scrim.remove(); document.removeEventListener('keydown', onKey); resolve(v); };
    const onKey = (e) => { if (e.key === 'Escape') close(null); };
    const foot = h('div', { class: 'mf' });
    const scrim = h('div', { class: 'scrim', onmousedown: (e) => { if (e.target === scrim) close(null); } },
      h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true', 'aria-label': title, style: opts.wide ? 'width:min(720px,100%)' : '' },
        h('div', { class: 'mh' }, h('h2', {}, title), h('button', { class: 'icon-btn', 'aria-label': 'Close', onclick: () => close(null) }, ico('x'))),
        h('div', { class: 'mb' }, body), foot));
    for (const a of actions || []) {
      foot.append(h('button', { class: 'btn ' + (a.cls || ''), type: 'button', onclick: async (e) => {
        if (!a.run) return close(a.value ?? null);
        e.currentTarget.disabled = true;
        try { const v = await a.run(); if (v !== false) close(v ?? true); } catch (err) { console.error(err); }
        finally { e.currentTarget && (e.currentTarget.disabled = false); }
      } }, a.label));
    }
    document.addEventListener('keydown', onKey);
    document.body.append(scrim);
    setTimeout(() => scrim.querySelector('input,select,textarea')?.focus(), 30);
  });
}
const confirmBox = (title, text, label = 'Delete') =>
  modal(title, h('p', { class: 'full', style: 'margin:0' }, text), [{ label: 'Cancel', value: false }, { label, cls: 'pri', value: true }]);

/* ---------------- formatting ---------------- */
const personName = (r) => (r ? [r.first_name, r.last_name].filter(Boolean).join(' ') : '');
const initials = (s) => (s || '?').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
const fmtDate = (d) => (d ? new Date(d.length === 10 ? d + 'T00:00' : d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '');
const fmtDT = (d) => (d ? new Date(d).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '');
function ago(d) {
  const s = (Date.now() - new Date(d)) / 1000;
  if (s < 60) return 'just now'; if (s < 3600) return Math.floor(s / 60) + 'm ago';
  if (s < 86400) return Math.floor(s / 3600) + 'h ago'; if (s < 86400 * 30) return Math.floor(s / 86400) + 'd ago';
  return fmtDate(d);
}
const money = (v, cur = 'USD') => (v == null || v === '' ? '' : new Intl.NumberFormat(undefined, { style: 'currency', currency: cur || 'USD', maximumFractionDigits: 0 }).format(v));
const slug = (s) => (s || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40) || 'field';
const optList = (o) => (o || []).map((x) => (Array.isArray(x) ? { v: x[0], l: x[1] } : { v: x, l: x }));

/* ---------------- state + object model ---------------- */
const S = { me: null, members: [], pipelines: [], stages: [], fields: [], openTasks: 0 };
const CUR = ['USD', 'GBP', 'AUD', 'CAD', 'EUR', 'PHP'];
const JOB_STATUS = [['requested', 'Requested by client'], ['open', 'Open'], ['on_hold', 'On hold'], ['filled', 'Filled'], ['closed', 'Closed']];
const owner = { key: 'owner_id', label: 'Owner', type: 'owner' };
const OBJ = {
  lead: { t: 'crm_leads', one: 'Lead', many: 'Leads', route: 'leads', board: true,
    sel: '*,company:crm_companies(id,name),contact:crm_contacts(id,first_name,last_name,email,phone)',
    title: (r) => r.name, sub: (r) => [r.company?.name, personName(r.contact)].filter(Boolean).join(' · '),
    search: (r) => [r.name, r.company?.name, personName(r.contact), r.contact?.email, r.source].join(' '),
    core: [{ key: 'name', label: 'Lead name', type: 'text', required: 1, full: 1 }, { key: 'company_id', label: 'Company', type: 'ref', ref: 'company' },
      { key: 'contact_id', label: 'Contact', type: 'ref', ref: 'contact' }, { key: 'value', label: 'Deal value (per month)', type: 'number' },
      { key: 'currency', label: 'Currency', type: 'select', options: CUR, dflt: 'USD' }, { key: 'close_date', label: 'Expected close', type: 'date' },
      { key: 'source', label: 'Source', type: 'text' }, owner] },
  applicant: { t: 'crm_applicants', one: 'Applicant', many: 'Applicants', route: 'applicants', board: true, sel: '*',
    title: (r) => personName(r) || r.email || 'Applicant', sub: (r) => [r.role, r.country].filter(Boolean).join(' · '),
    search: (r) => [personName(r), r.email, r.phone, r.role, r.country, r.source].join(' '),
    core: [{ key: 'first_name', label: 'First name', type: 'text', required: 1 }, { key: 'last_name', label: 'Last name', type: 'text' },
      { key: 'email', label: 'Email', type: 'email' }, { key: 'phone', label: 'Phone', type: 'phone' }, { key: 'role', label: 'Role applied for', type: 'text' },
      { key: 'country', label: 'Country', type: 'text', dflt: 'Philippines' }, { key: 'source', label: 'Source', type: 'text' }, owner,
      { key: 'headline', label: 'Headline (clients see this)', type: 'text', full: 1 }, { key: 'summary', label: 'Summary (clients see this)', type: 'textarea' },
      { key: 'video_url', label: 'Intro video link', type: 'url', full: 1 }] },
  placement: { t: 'crm_placements', one: 'Placement', many: 'Placements', route: 'placements', board: true,
    sel: '*,applicant:crm_applicants(id,first_name,last_name,role),job:crm_jobs(id,title,company:crm_companies(id,name))',
    title: (r) => personName(r.applicant) || 'Applicant', sub: (r) => [r.job?.title, r.job?.company?.name].filter(Boolean).join(' · '),
    search: (r) => [personName(r.applicant), r.job?.title, r.job?.company?.name].join(' '),
    core: [{ key: 'applicant_id', label: 'Applicant', type: 'ref', ref: 'applicant', required: 1 }, { key: 'job_id', label: 'Job', type: 'ref', ref: 'job', required: 1 },
      { key: 'start_date', label: 'Start date', type: 'date' }, owner,
      { key: 'client_rate', label: 'Client rate per hour (client currency)', type: 'number' }, { key: 'talent_rate', label: 'Talent pay per hour', type: 'number' },
      { key: 'talent_currency', label: 'Talent pay currency', type: 'select', options: CUR, dflt: 'USD', nullable: 0 },
      { key: 'shared_with_client', label: 'Show to client in their portal', type: 'checkbox' }] },
  job: { t: 'crm_jobs', one: 'Job', many: 'Jobs', route: 'jobs', sel: '*,company:crm_companies(id,name)',
    title: (r) => r.title, sub: (r) => [r.company?.name, optList(JOB_STATUS).find((o) => o.v === r.status)?.l].filter(Boolean).join(' · '),
    search: (r) => [r.title, r.company?.name, r.status].join(' '),
    core: [{ key: 'title', label: 'Job title', type: 'text', required: 1, full: 1 }, { key: 'company_id', label: 'Client company', type: 'ref', ref: 'company' },
      { key: 'lead_id', label: 'From lead', type: 'ref', ref: 'lead' }, { key: 'status', label: 'Status', type: 'select', options: JOB_STATUS, dflt: 'open', nullable: 0 },
      { key: 'openings', label: 'Openings', type: 'number', dflt: 1 }, owner] },
  contact: { t: 'crm_contacts', one: 'Contact', many: 'Contacts', route: 'contacts', sel: '*,company:crm_companies(id,name)',
    title: (r) => personName(r) || r.email || 'Contact', sub: (r) => [r.job_title, r.company?.name].filter(Boolean).join(' · '),
    search: (r) => [personName(r), r.email, r.phone, r.company?.name, r.job_title].join(' '),
    core: [{ key: 'first_name', label: 'First name', type: 'text', required: 1 }, { key: 'last_name', label: 'Last name', type: 'text' },
      { key: 'email', label: 'Email', type: 'email' }, { key: 'phone', label: 'Phone', type: 'phone' }, { key: 'job_title', label: 'Job title', type: 'text' },
      { key: 'company_id', label: 'Company', type: 'ref', ref: 'company' }, owner,
      { key: 'portal_access', label: 'Client portal access', type: 'checkbox' }] },
  company: { t: 'crm_companies', one: 'Company', many: 'Companies', route: 'companies', sel: '*',
    title: (r) => r.name, sub: (r) => [r.country, r.website].filter(Boolean).join(' · '),
    search: (r) => [r.name, r.country, r.website].join(' '),
    core: [{ key: 'name', label: 'Company name', type: 'text', required: 1, full: 1 }, { key: 'website', label: 'Website', type: 'url' },
      { key: 'country', label: 'Country', type: 'text' }, { key: 'phone', label: 'Phone', type: 'phone' }, owner,
      { key: 'currency', label: 'Billing currency', type: 'select', options: CUR, dflt: 'USD', nullable: 0 }, { key: 'billing_email', label: 'Billing email', type: 'email' }] },
};
const ROUTE2OBJ = Object.fromEntries(Object.entries(OBJ).map(([k, o]) => [o.route, k]));
const customFields = (obj) => S.fields.filter((f) => f.object === obj).sort((a, b) => a.position - b.position);
const pipelinesOf = (obj) => S.pipelines.filter((p) => p.object === obj).sort((a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at));
const stagesOf = (pid) => S.stages.filter((s) => s.pipeline_id === pid).sort((a, b) => a.position - b.position);
const stageById = (id) => S.stages.find((s) => s.id === id);
const memberName = (id) => S.members.find((m) => m.id === id)?.name || S.members.find((m) => m.id === id)?.email || '';
const isAdmin = () => ['owner', 'admin'].includes(S.me?.role);
const recUrl = (obj, id) => `#/r/${obj}/${id}`;

async function loadSettings() {
  const [m, p, s, f] = await Promise.all([
    q(sb.from('crm_members').select('*').order('created_at')),
    q(sb.from('crm_pipelines').select('*')),
    q(sb.from('crm_stages').select('*')),
    q(sb.from('crm_fields').select('*')),
  ]);
  Object.assign(S, { members: m, pipelines: p, stages: s, fields: f });
}
async function refreshTaskBadge() {
  const now = new Date(); now.setHours(23, 59, 59, 999);
  S.openTasks = await q(sb.from('crm_tasks').select('id', { count: 'exact', head: true }).eq('done', false).eq('assignee_id', S.me.id).lte('due_at', now.toISOString()));
  const b = document.getElementById('taskBadge'); if (b) { b.textContent = S.openTasks; b.classList.toggle('hide', !S.openTasks); }
}

/* ---------------- field inputs + display ---------------- */
function refTitle(obj, r) { return OBJ[obj].title(r); }
async function refSearch(obj, term) {
  const o = OBJ[obj]; let qb = sb.from(o.t).select(o.sel).limit(12);
  const t = term.replace(/[%,()]/g, ' ').trim();
  if (t) {
    const cols = { lead: ['name'], applicant: ['first_name', 'last_name', 'email'], placement: [], job: ['title'], contact: ['first_name', 'last_name', 'email'], company: ['name'] }[obj];
    if (cols.length) qb = qb.or(cols.map((c) => `${c}.ilike.%${t}%`).join(','));
  }
  return q(qb.order('created_at', { ascending: false }));
}
const titleCache = new Map();
async function fetchTitle(obj, id) {
  const k = obj + id; if (titleCache.has(k)) return titleCache.get(k);
  const r = await q(sb.from(OBJ[obj].t).select(OBJ[obj].sel).eq('id', id).maybeSingle());
  const t = r ? refTitle(obj, r) : '(deleted)'; titleCache.set(k, t); return t;
}

function picker(def, value, label) {
  let cur = value || null;
  const span = h('span', {}, label || '');
  const menu = h('div', { class: 'menu hide' });
  const input = h('input', { type: 'text', placeholder: `Search ${OBJ[def.ref].many.toLowerCase()}…`, class: 'hide' });
  const clear = h('button', { type: 'button', class: 'icon-btn', 'aria-label': 'Clear', onclick: () => { cur = null; span.textContent = ''; clear.classList.add('hide'); } }, ico('x'));
  if (!cur) clear.classList.add('hide');
  const wrap = h('div', { class: 'picker' });
  const boxEl = h('div', { class: 'cur', tabindex: '0', onclick: open, onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } } }, span, clear);
  let timer;
  function open(e) { if (e && e.target.closest('.icon-btn')) return; boxEl.classList.add('hide'); input.classList.remove('hide'); input.value = ''; input.focus(); run(); }
  function done() { setTimeout(() => { menu.classList.add('hide'); input.classList.add('hide'); boxEl.classList.remove('hide'); }, 150); }
  async function run() {
    const rows = await refSearch(def.ref, input.value);
    menu.replaceChildren(...rows.map((r) => h('button', { type: 'button', onmousedown: (e) => { e.preventDefault(); pick(r.id, refTitle(def.ref, r)); } },
      refTitle(def.ref, r), h('small', {}, OBJ[def.ref].sub(r)))));
    if (['company', 'contact'].includes(def.ref) && input.value.trim()) {
      menu.append(h('button', { type: 'button', class: 'new', onmousedown: async (e) => {
        e.preventDefault(); const v = input.value.trim();
        const row = def.ref === 'company' ? { name: v } : { first_name: v.split(' ')[0], last_name: v.split(' ').slice(1).join(' ') };
        const r = await q(sb.from(OBJ[def.ref].t).insert({ ...row, owner_id: S.me.id }).select(OBJ[def.ref].sel).single());
        pick(r.id, refTitle(def.ref, r)); toast(`${OBJ[def.ref].one} created`);
      } }, `+ Create ${OBJ[def.ref].one.toLowerCase()} "${input.value.trim()}"`));
    }
    if (!menu.children.length) menu.append(h('div', { class: 'empty', style: 'padding:10px' }, 'No matches'));
    menu.classList.remove('hide');
  }
  function pick(id, t) { cur = id; span.textContent = t; clear.classList.remove('hide'); input.blur(); done(); }
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 200); });
  input.addEventListener('blur', done);
  input.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); input.blur(); } });
  wrap.append(boxEl, input, menu);
  return { el: wrap, get: () => cur };
}

function fieldInput(def, value, label) {
  const t = def.type;
  if (t === 'ref') return picker(def, value, label);
  if (t === 'owner') {
    const s = h('select', {}, h('option', { value: '' }, '— No owner —'), S.members.filter((m) => m.active || m.id === value).map((m) => h('option', { value: m.id }, m.name || m.email)));
    s.value = value || ''; return { el: s, get: () => s.value || null };
  }
  if (t === 'select') {
    const s = h('select', {}, def.nullable === 0 ? null : h('option', { value: '' }, '—'), optList(def.options).map((o) => h('option', { value: o.v }, o.l)));
    s.value = value ?? ''; return { el: s, get: () => s.value || null };
  }
  if (t === 'multiselect') {
    const vals = new Set(Array.isArray(value) ? value : value ? [value] : []);
    const boxes = optList(def.options).map((o) => h('label', {}, h('input', { type: 'checkbox', value: o.v, checked: vals.has(o.v) }), o.l));
    const extra = [...vals].filter((v) => !optList(def.options).some((o) => o.v === v));
    extra.forEach((v) => boxes.push(h('label', {}, h('input', { type: 'checkbox', value: v, checked: true }), v)));
    const el = h('div', { class: 'checks' }, boxes);
    return { el, get: () => { const a = [...el.querySelectorAll('input:checked')].map((i) => i.value); return a.length ? a : null; } };
  }
  if (t === 'checkbox') { const c = h('input', { type: 'checkbox', checked: !!value, style: 'width:auto' }); return { el: c, get: () => c.checked }; }
  if (t === 'textarea') { const a = h('textarea', {}); a.value = value ?? ''; return { el: a, get: () => a.value.trim() || null }; }
  const type = { number: 'number', currency: 'number', date: 'date', email: 'email', phone: 'tel', url: 'url' }[t] || 'text';
  const i = h('input', { type, step: type === 'number' ? 'any' : null, value: value ?? '' });
  return { el: i, get: () => { const v = i.value.trim(); if (!v) return null; return type === 'number' ? Number(v) : v; } };
}

function fieldDisplay(def, v, row) {
  if (v == null || v === '' || (Array.isArray(v) && !v.length)) return null;
  switch (def.type) {
    case 'currency': return money(v, row?.currency || 'USD');
    case 'number': return def.key === 'value' ? money(v, row?.currency) : String(v);
    case 'date': return fmtDate(v);
    case 'multiselect': return h('span', { class: 'checks' }, (Array.isArray(v) ? v : [v]).map((x) => h('span', { class: 'chip' }, x)));
    case 'checkbox': return v ? 'Yes' : 'No';
    case 'url': { const href = /^https?:\/\//i.test(v) ? v : 'https://' + v; return h('a', { href, target: '_blank', rel: 'noopener' }, v); }
    case 'email': return h('a', { href: 'mailto:' + v }, v);
    case 'phone': return h('a', { href: 'tel:' + v.replace(/\s/g, '') }, v);
    case 'owner': return memberName(v) || null;
    case 'select': return optList(def.options).find((o) => o.v === v)?.l || v;
    case 'ref': {
      const a = h('a', { href: recUrl(def.ref, v) }, '…');
      const emb = { company_id: row?.company, contact_id: row?.contact, applicant_id: row?.applicant, job_id: row?.job }[def.key];
      if (emb) a.textContent = refTitle(def.ref, emb); else fetchTitle(def.ref, v).then((t) => (a.textContent = t));
      return a;
    }
    default: return String(v);
  }
}

/* ---------------- record editor (create + edit) ---------------- */
async function editRecord(obj, row, presets = {}) {
  const o = OBJ[obj]; const isNew = !row; row = row || {};
  const inputs = [];
  const body = [];
  let pipeSel, stageSel;
  if (o.board) {
    const pls = pipelinesOf(obj);
    const curP = row.pipeline_id || presets.pipeline_id || pls[0]?.id;
    pipeSel = h('select', {}, pls.map((p) => h('option', { value: p.id }, p.name)));
    pipeSel.value = curP;
    stageSel = h('select', {});
    const fillStages = () => { stageSel.replaceChildren(...stagesOf(pipeSel.value).map((s) => h('option', { value: s.id }, s.name))); };
    fillStages(); stageSel.value = row.stage_id || presets.stage_id || stageSel.value;
    pipeSel.addEventListener('change', fillStages);
    if (pls.length > 1) body.push(h('label', { class: 'f' }, h('span', {}, 'Pipeline'), pipeSel));
    body.push(h('label', { class: 'f' + (pls.length > 1 ? '' : ' full') }, h('span', {}, 'Stage'), stageSel));
  }
  const labelFor = (d) => {
    const v = row[d.key] ?? presets[d.key];
    if (d.type !== 'ref' || !v) return '';
    const emb = { company_id: row.company, contact_id: row.contact, applicant_id: row.applicant, job_id: row.job }[d.key];
    return emb ? refTitle(d.ref, emb) : presets['_' + d.key] || '';
  };
  for (const d of o.core) {
    let v = row[d.key] ?? presets[d.key] ?? (isNew ? (d.key === 'owner_id' ? S.me.id : d.dflt) : null);
    const inp = fieldInput(d, v, labelFor(d));
    if (d.type === 'ref' && v && !labelFor(d)) fetchTitle(d.ref, v).then((t) => { const sp = inp.el.querySelector('.cur span'); if (sp && !sp.textContent) sp.textContent = t; });
    inputs.push({ d, inp, core: true });
    body.push(h('label', { class: 'f' + (d.full || ['textarea', 'multiselect'].includes(d.type) ? ' full' : '') }, h('span', {}, d.label, d.required ? h('span', { class: 'req' }, ' *') : ''), inp.el));
  }
  for (const d of customFields(obj)) {
    const inp = fieldInput(d, (row.props || {})[d.key] ?? presets.props?.[d.key]);
    inputs.push({ d, inp, core: false });
    body.push(h('label', { class: 'f' + (['textarea', 'multiselect'].includes(d.type) ? ' full' : '') }, h('span', {}, d.label, d.required ? h('span', { class: 'req' }, ' *') : ''), inp.el));
  }
  return modal(isNew ? `New ${o.one.toLowerCase()}` : `Edit ${o.one.toLowerCase()}`, body, [
    { label: 'Cancel', value: null },
    { label: isNew ? 'Create' : 'Save', cls: 'pri', run: async () => {
      const rec = {}; const props = { ...(row.props || {}) };
      for (const { d, inp, core } of inputs) {
        const v = inp.get();
        if (d.required && (v == null || v === '')) { toast(`${d.label} is required`, 'err'); return false; }
        if (core) rec[d.key] = v; else if (v == null) delete props[d.key]; else props[d.key] = v;
      }
      rec.props = props;
      if (o.board) {
        rec.pipeline_id = pipeSel.value; rec.stage_id = stageSel.value;
        if (!rec.stage_id) { toast('Add a stage to this pipeline in Settings first', 'err'); return false; }
      }
      if (obj === 'lead' && !rec.currency) rec.currency = 'USD';
      if (obj === 'job' && !rec.openings) rec.openings = 1;
      if (isNew) {
        if (o.board) rec.position = -Date.now() / 1000;
        try { return await q(sb.from(o.t).insert(rec).select(o.sel).single()); }
        catch (e) { if (e.code === '23505') toast('That applicant is already on this job', 'err'); return false; }
      }
      titleCache.delete(obj + row.id);
      return q(sb.from(o.t).update(rec).eq('id', row.id).select(o.sel).single());
    } },
  ]);
}

/* ---------------- shell + routing ---------------- */
let mainEl;
function shell() {
  const nav = [['home', 'Home', 'home'], ['leads', 'Leads', 'lead'], ['applicants', 'Applicants', 'applicant'], ['placements', 'Placements', 'placement'],
    ['jobs', 'Jobs', 'job'], ['contacts', 'Contacts', 'contact'], ['companies', 'Companies', 'company'], ['inbox', 'Inbox', 'mail'], ['tasks', 'Tasks', 'task'], ['automation', 'Automation', 'bolt'], ['billing', 'Billing', 'billing']];
  mainEl = h('main', { class: 'main', id: 'main' });
  app.replaceChildren(h('div', { class: 'shell' },
    h('aside', { class: 'side' },
      h('a', { class: 'brand', href: '#/home' }, logo(28), 'buhat', h('small', {}, 'CRM')),
      h('nav', { class: 'nav' },
        nav.map(([r, l, i]) => h('a', { href: '#/' + r, 'data-r': r }, ico(i), h('span', { class: 'lbl' }, l), r === 'tasks' ? h('span', { class: 'badge hide', id: 'taskBadge' }) : r === 'inbox' ? h('span', { class: 'badge hide', id: 'mailBadge' }) : null)),
        isAdmin() ? [h('div', { class: 'sep' }), h('a', { href: '#/settings', 'data-r': 'settings' }, ico('settings'), h('span', { class: 'lbl' }, 'Settings'))] : null),
      h('div', { class: 'me' }, h('b', {}, S.me.name || S.me.email), S.me.email, h('br'),
        h('button', { onclick: async () => { await sb.auth.signOut(); location.hash = ''; boot(); } }, 'Sign out'))),
    mainEl));
  refreshTaskBadge(); loadMailStatus();
}
function logo(n) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 64 64'); s.setAttribute('width', n); s.setAttribute('height', n);
  s.innerHTML = '<path d="M9 38a23 23 0 0 0 46 0" fill="none" stroke="#ffb48f" stroke-width="9" stroke-linecap="round"/><circle cx="32" cy="30" r="10" fill="#1a8079" stroke="#fff" stroke-width="3"/>';
  return s;
}
let routeSeq = 0;
async function route() {
  if (!S.me) return;
  const seq = ++routeSeq;
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  const top = parts[0] || 'home';
  document.querySelectorAll('.nav a').forEach((a) => a.classList.toggle('on', a.dataset.r === top || (top === 'r' && OBJ[parts[1]]?.route === a.dataset.r)));
  mainEl.replaceChildren(h('div', { class: 'empty' }, 'Loading…'));
  const stale = () => seq !== routeSeq;
  try {
    let view;
    if (top === 'home') view = await viewHome();
    else if (ROUTE2OBJ[top]) view = await viewCollection(ROUTE2OBJ[top], parts[1]);
    else if (top === 'r' && OBJ[parts[1]] && parts[2]) view = await viewRecord(parts[1], parts[2]);
    else if (top === 'tasks') view = await viewTasks();
    else if (top === 'inbox') view = await viewInbox(parts[1], parts[2]);
    else if (top === 'automation') { await loadSettingsCache(); view = await viewAutomation(parts[1], parts[2]); }
    else if (top === 'billing') view = await viewBilling(parts[1] || 'timesheets');
    else if (top === 'invoice' && parts[1]) view = await viewInvoice(parts[1]);
    else if (top === 'settings' && isAdmin()) view = await viewSettings(parts[1] || 'pipelines', parts[2]);
    else view = h('div', { class: 'empty' }, 'Page not found. ', h('a', { href: '#/home' }, 'Go home'));
    if (!stale()) { mainEl.replaceChildren(view); window.scrollTo(0, 0); }
  } catch (e) {
    console.error(e);
    if (!stale()) mainEl.replaceChildren(h('div', { class: 'empty' }, 'Could not load this page. ', e.message || ''));
  }
}
window.addEventListener('hashchange', route);

/* ---------------- home ---------------- */
async function viewHome() {
  const week = new Date(Date.now() - 7 * 864e5).toISOString();
  const endToday = new Date(); endToday.setHours(23, 59, 59, 999);
  const cnt = (t, f) => q(f(sb.from(t).select('id', { count: 'exact', head: true })));
  const [nl, na, ot, op, leads, apps, acts] = await Promise.all([
    cnt('crm_leads', (x) => x.gte('created_at', week)),
    cnt('crm_applicants', (x) => x.gte('created_at', week)),
    cnt('crm_tasks', (x) => x.eq('done', false).eq('assignee_id', S.me.id).lte('due_at', endToday.toISOString())),
    cnt('crm_jobs', (x) => x.eq('status', 'open')),
    q(sb.from('crm_leads').select('stage_id,value,currency').limit(5000)),
    q(sb.from('crm_applicants').select('stage_id').limit(5000)),
    q(sb.from('crm_activities').select('*').in('type', ['form', 'stage']).order('created_at', { ascending: false }).limit(12)),
  ]);
  const stat = (n, l, href) => h('a', { class: 'card stat', href, style: 'text-decoration:none;color:inherit' }, h('b', {}, n), h('span', {}, l));
  const funnel = (obj, rows) => {
    const pl = pipelinesOf(obj)[0]; if (!pl) return null;
    const st = stagesOf(pl.id); const max = Math.max(1, ...st.map((s) => rows.filter((r) => r.stage_id === s.id).length));
    return h('div', { class: 'card' }, h('div', { class: 'hd' }, h('h3', {}, OBJ[obj].many + ' by stage'), h('a', { href: '#/' + OBJ[obj].route, class: 'btn sm ghost' }, 'Open board')),
      h('div', { class: 'bd', style: 'display:flex;flex-direction:column;gap:8px' }, st.map((s) => {
        const n = rows.filter((r) => r.stage_id === s.id).length;
        return h('div', { style: 'display:grid;grid-template-columns:110px 1fr 34px;gap:8px;align-items:center' },
          h('span', { style: 'font-size:12.5px' }, s.name),
          h('div', { style: 'background:var(--panel2);border-radius:6px;height:14px;overflow:hidden' }, h('div', { style: `width:${(n / max) * 100}%;background:${s.color};height:100%` })),
          h('b', { style: 'text-align:right' }, n));
      })));
  };
  const titles = {};
  await Promise.all(acts.map(async (a) => { titles[a.id] = await fetchTitle(a.entity_type, a.entity_id); }));
  const hr = new Date().getHours();
  return h('div', {},
    h('div', { class: 'top' }, h('h1', {}, (hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening') + ', ' + (S.me.name || '').split(' ')[0])),
    h('div', { class: 'stats' }, stat(nl, 'New leads this week', '#/leads'), stat(na, 'New applicants this week', '#/applicants'),
      stat(ot, 'Your tasks due today or overdue', '#/tasks'), stat(op, 'Open jobs', '#/jobs')),
    h('div', { class: 'grid2', style: 'grid-template-columns:1fr 1fr' },
      h('div', { class: 'stack' }, funnel('lead', leads), funnel('applicant', apps)),
      h('div', { class: 'card' }, h('div', { class: 'hd' }, h('h3', {}, 'Recent activity')),
        h('div', { class: 'bd' }, acts.length ? h('ul', { class: 'tl', style: 'margin:0' }, acts.map((a) => h('li', {},
          h('span', { class: 'ic ' + a.type }, ico(a.type)),
          h('div', {}, h('div', {}, h('a', { href: recUrl(a.entity_type, a.entity_id), style: 'font-weight:600;text-decoration:none' }, titles[a.id]), ' ',
            h('span', { class: 'dim' }, a.type === 'form' ? `sent the ${(a.meta.form || 'website form').toLowerCase()} form` : a.body.replace(/^Moved/, 'moved'))),
          h('div', { class: 'meta' }, ago(a.created_at))))))
          : h('div', { class: 'empty' }, 'Nothing yet. New website enquiries and applications will show up here.')))));
}

/* ---------------- collections: board + list ---------------- */
const prefs = { get: (k, d) => { try { return localStorage.getItem('crm.' + k) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('crm.' + k, v); } catch {} } };

async function viewCollection(obj, mode) {
  const o = OBJ[obj];
  const pls = o.board ? pipelinesOf(obj) : [];
  let pid = prefs.get('pipe.' + obj, pls[0]?.id); if (o.board && !pls.some((p) => p.id === pid)) pid = pls[0]?.id;
  mode = o.board ? (mode || prefs.get('mode.' + obj, 'board')) : 'list';
  if (o.board) prefs.set('mode.' + obj, mode);
  let qb = sb.from(o.t).select(o.sel).limit(3000);
  if (o.board && mode === 'board') qb = qb.eq('pipeline_id', pid).order('position');
  else qb = qb.order('created_at', { ascending: false });
  const rows = await q(qb);
  const byId = Object.fromEntries(rows.map((r) => [r.id, r]));
  let term = '', ownerF = '';
  const holder = h('div');
  const search = h('input', { type: 'search', class: 'search', placeholder: 'Search…', oninput: (e) => { term = e.target.value.toLowerCase(); draw(); } });
  const ownerSel = h('select', { style: 'width:auto', onchange: (e) => { ownerF = e.target.value; draw(); } },
    h('option', { value: '' }, 'All owners'), h('option', { value: S.me.id }, 'Mine'), S.members.filter((m) => m.id !== S.me.id).map((m) => h('option', { value: m.id }, m.name || m.email)));
  const filtered = () => rows.filter((r) => (!term || o.search(r).toLowerCase().includes(term)) && (!ownerF || r.owner_id === ownerF));
  const cardFields = customFields(obj).filter((f) => f.show_on_card);

  const canEnrol = ['lead', 'applicant', 'contact'].includes(obj) && mode === 'list';
  const picked = new Set();
  const enrolBtn = canEnrol ? h('button', { class: 'btn', onclick: async () => {
    if (!picked.size) return toast('Tick the people to enrol first');
    const items = [...picked].map((id) => byId[id]).filter(Boolean).map((r) => ({ type: obj, id: r.id, email: (obj === 'lead' ? r.contact?.email : r.email) || null }));
    if (await enrolModal(items)) { picked.clear(); draw(); updPick(); }
  } }, 'Enrol in sequence') : null;
  function updPick() { if (enrolBtn) enrolBtn.textContent = picked.size ? `Enrol ${picked.size} in sequence` : 'Enrol in sequence'; }
  function draw() { holder.replaceChildren(mode === 'board' ? board() : list()); }
  function board() {
    const st = stagesOf(pid);
    if (!st.length) return h('div', { class: 'empty' }, 'This pipeline has no stages yet. ', isAdmin() ? h('a', { href: '#/settings/pipelines/' + obj }, 'Add stages') : '');
    const vis = filtered();
    return h('div', { class: 'board' }, st.map((s) => {
      const items = vis.filter((r) => r.stage_id === s.id);
      const sum = obj === 'lead' ? items.reduce((a, r) => a + (Number(r.value) || 0), 0) : 0;
      const cb = h('div', { class: 'cb', 'data-stage': s.id }, items.map(card));
      cb.addEventListener('dragover', (e) => {
        e.preventDefault(); cb.classList.add('over');
        const d = document.querySelector('.kc.dragging'); if (!d) return;
        const after = [...cb.querySelectorAll('.kc:not(.dragging)')].find((c) => { const b = c.getBoundingClientRect(); return e.clientY < b.top + b.height / 2; });
        if (after) cb.insertBefore(d, after); else cb.append(d);
      });
      cb.addEventListener('dragleave', (e) => { if (!cb.contains(e.relatedTarget)) cb.classList.remove('over'); });
      cb.addEventListener('drop', async (e) => {
        e.preventDefault(); cb.classList.remove('over');
        const d = document.querySelector('.kc.dragging'); if (!d) return;
        const r = byId[d.dataset.id]; const cards = [...cb.querySelectorAll('.kc')]; const i = cards.indexOf(d);
        const prev = byId[cards[i - 1]?.dataset.id], next = byId[cards[i + 1]?.dataset.id];
        const pos = prev && next ? (prev.position + next.position) / 2 : prev ? prev.position + 1 : next ? next.position - 1 : 0;
        const patch = { position: pos }; if (r.stage_id !== s.id) patch.stage_id = s.id;
        const old = { position: r.position, stage_id: r.stage_id };
        Object.assign(r, patch); dropped = true; draw();
        try { await q(sb.from(o.t).update(patch).eq('id', r.id)); if (patch.stage_id) toast(`Moved to ${s.name}`); }
        catch { Object.assign(r, old); draw(); }
      });
      return h('div', { class: 'col' },
        h('div', { class: 'ch' }, h('span', { class: 'dot', style: 'background:' + s.color }), s.name, h('span', { class: 'n' }, items.length),
          sum ? h('span', { class: 'sum' }, money(sum, items.find((r) => r.value)?.currency)) : null),
        cb);
    }));
  }
  let dropped = false;
  function card(r) {
    const days = Math.floor((Date.now() - new Date(r.stage_changed_at)) / 864e5);
    const el = h('div', { class: 'kc', draggable: 'true', 'data-id': r.id, tabindex: '0',
      onclick: () => (location.hash = recUrl(obj, r.id)), onkeydown: (e) => { if (e.key === 'Enter') location.hash = recUrl(obj, r.id); } },
      h('div', { class: 't' }, o.title(r)), o.sub(r) ? h('div', { class: 's' }, o.sub(r)) : null,
      (() => { const chips = cardFields.map((f) => { const v = (r.props || {})[f.key]; const d = fieldDisplay(f, v, r); if (!d) return null;
        return f.type === 'multiselect' ? v.map((x) => h('span', { class: 'chip' }, x)) : h('span', { class: 'chip peach', title: f.label }, typeof d === 'string' ? `${f.label}: ${d}` : d); }).flat().filter(Boolean);
        if (obj === 'lead' && r.value) chips.unshift(h('span', { class: 'chip grey' }, money(r.value, r.currency) + '/mo'));
        return chips.length ? h('div', { class: 'pr' }, chips) : null; })(),
      h('div', { class: 'ft' }, days > 0 ? `${days}d in stage` : 'Today', r.owner_id ? h('span', { class: 'av', title: memberName(r.owner_id) }, initials(memberName(r.owner_id))) : null));
    el.addEventListener('dragstart', (e) => { dropped = false; el.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', r.id); });
    el.addEventListener('dragend', () => { el.classList.remove('dragging'); document.querySelectorAll('.cb.over').forEach((c) => c.classList.remove('over')); if (!dropped) draw(); });
    return el;
  }
  const cols = [
    { l: o.one, v: (r) => o.title(r), s: (r) => o.title(r) },
    ...(obj === 'lead' ? [{ l: 'Company', v: (r) => r.company?.name || '' }, { l: 'Value', v: (r) => money(r.value, r.currency), s: (r) => Number(r.value) || 0 }] : []),
    ...(obj === 'applicant' ? [{ l: 'Role', v: (r) => r.role || '' }, { l: 'Email', v: (r) => r.email || '' }] : []),
    ...(obj === 'placement' ? [{ l: 'Job', v: (r) => o.sub(r) }] : []),
    ...(obj === 'contact' ? [{ l: 'Email', v: (r) => r.email || '' }, { l: 'Company', v: (r) => r.company?.name || '' }] : []),
    ...(obj === 'company' ? [{ l: 'Country', v: (r) => r.country || '' }, { l: 'Website', v: (r) => r.website || '' }] : []),
    ...(obj === 'job' ? [{ l: 'Company', v: (r) => r.company?.name || '' }, { l: 'Status', v: (r) => optList(JOB_STATUS).find((x) => x.v === r.status)?.l }, { l: 'Openings', v: (r) => r.openings, s: (r) => r.openings }] : []),
    ...(o.board ? [{ l: 'Stage', v: (r) => stageById(r.stage_id)?.name || '', s: (r) => { const s = stageById(r.stage_id); return (pipelinesOf(obj).findIndex((p) => p.id === s?.pipeline_id)) * 100 + (s?.position || 0); } }] : []),
    ...customFields(obj).filter((f) => f.show_on_card).map((f) => ({ l: f.label, v: (r) => { const d = fieldDisplay(f, (r.props || {})[f.key], r); return d == null ? '' : typeof d === 'string' ? d : d.textContent; }, s: (r) => (r.props || {})[f.key] ?? '' })),
    { l: 'Owner', v: (r) => memberName(r.owner_id) },
    { l: 'Created', v: (r) => fmtDate(r.created_at), s: (r) => r.created_at },
  ];
  let sortI = cols.length - 1, sortDir = -1;
  function list() {
    const vis = filtered();
    if (!vis.length) return h('div', { class: 'card empty' }, rows.length ? 'No matches.' : `No ${o.many.toLowerCase()} yet.`);
    const c = cols[sortI]; const key = c.s || c.v;
    vis.sort((a, b) => { const x = key(a), y = key(b); return (x > y ? 1 : x < y ? -1 : 0) * sortDir; });
    return h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' },
      h('thead', {}, h('tr', {}, canEnrol ? h('th', { style: 'width:34px;cursor:default' }, h('input', { type: 'checkbox', 'aria-label': 'Select all', checked: vis.length && vis.every((r) => picked.has(r.id)), onclick: (e) => { vis.forEach((r) => (e.target.checked ? picked.add(r.id) : picked.delete(r.id))); draw(); updPick(); } })) : null,
        cols.map((c, i) => h('th', { onclick: () => { if (sortI === i) sortDir *= -1; else { sortI = i; sortDir = 1; } draw(); } }, c.l, sortI === i ? (sortDir > 0 ? ' ↑' : ' ↓') : '')))),
      h('tbody', {}, vis.map((r) => h('tr', { class: 'rw', onclick: () => (location.hash = recUrl(obj, r.id)) },
        canEnrol ? h('td', { onclick: (e) => e.stopPropagation() }, h('input', { type: 'checkbox', 'aria-label': 'Select', checked: picked.has(r.id), onchange: (e) => { e.target.checked ? picked.add(r.id) : picked.delete(r.id); updPick(); } })) : null,
        cols.map((c, i) => h('td', { class: i === 0 ? 't' : '' }, c.v(r) ?? '')))))));
  }
  function exportCsv() {
    const allCols = [...o.core.map((d) => ({ l: d.label, v: (r) => { const x = fieldDisplay(d, r[d.key], r); return x == null ? '' : typeof x === 'string' ? x : x.textContent; } })),
      ...(o.board ? [{ l: 'Stage', v: (r) => stageById(r.stage_id)?.name || '' }] : []),
      ...customFields(obj).map((f) => ({ l: f.label, v: (r) => { const v = (r.props || {})[f.key]; return Array.isArray(v) ? v.join('; ') : v ?? ''; } })),
      { l: 'Created', v: (r) => r.created_at }];
    const esc = (s) => { s = String(s ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const csv = [allCols.map((c) => esc(c.l)).join(','), ...filtered().map((r) => allCols.map((c) => esc(c.v(r))).join(','))].join('\n');
    const a = h('a', { href: URL.createObjectURL(new Blob([csv], { type: 'text/csv' })), download: `buhat-${o.route}-${new Date().toISOString().slice(0, 10)}.csv` });
    document.body.append(a); a.click(); a.remove();
  }
  const pipeSel = pls.length > 1 && mode === 'board' ? h('select', { style: 'width:auto', onchange: (e) => { prefs.set('pipe.' + obj, e.target.value); route(); } }, pls.map((p) => h('option', { value: p.id }, p.name))) : null;
  if (pipeSel) pipeSel.value = pid;
  draw();
  return h('div', {},
    h('div', { class: 'top' }, h('h1', {}, o.many), pipeSel,
      o.board ? h('div', { class: 'seg' }, h('button', { class: mode === 'board' ? 'on' : '', onclick: () => (location.hash = `#/${o.route}/board`) }, 'Board'),
        h('button', { class: mode === 'list' ? 'on' : '', onclick: () => (location.hash = `#/${o.route}/list`) }, 'List')) : null,
      search, ownerSel, enrolBtn, h('button', { class: 'btn', onclick: exportCsv, title: 'Download as a spreadsheet' }, 'Export'),
      h('button', { class: 'btn pri', onclick: async () => { const r = await editRecord(obj, null, o.board && mode === 'board' ? { pipeline_id: pid } : {}); if (r) location.hash = recUrl(obj, r.id); } }, '+ New ' + o.one.toLowerCase())),
    holder);
}

/* ---------------- record page ---------------- */
async function viewRecord(obj, id) {
  const o = OBJ[obj];
  const r = await q(sb.from(o.t).select(o.sel).eq('id', id).maybeSingle());
  if (!r) return h('div', { class: 'empty' }, 'This record was deleted or does not exist. ', h('a', { href: '#/' + o.route }, 'Back to ' + o.many.toLowerCase()));
  titleCache.set(obj + id, o.title(r));
  const reload = () => route();

  // header
  const hd = h('div', { class: 'rec-hd' },
    h('div', { class: 'ttl' }, h('h1', {}, o.title(r)), o.sub(r) ? h('p', {}, o.sub(r)) : null),
    h('button', { class: 'btn', onclick: async () => { if (await editRecord(obj, r)) reload(); } }, 'Edit'),
    h('button', { class: 'btn danger', onclick: async () => {
      if (!(await confirmBox(`Delete this ${o.one.toLowerCase()}?`, `"${o.title(r)}" and its notes and tasks will be deleted. This can't be undone.`))) return;
      await q(sb.from(o.t).delete().eq('id', id)); toast('Deleted'); location.hash = '#/' + o.route;
    } }, 'Delete'));

  // stage bar
  let stageBar = null;
  if (o.board) {
    const pls = pipelinesOf(obj); const st = stagesOf(r.stage_id ? stageById(r.stage_id)?.pipeline_id : r.pipeline_id);
    const curIdx = st.findIndex((s) => s.id === r.stage_id);
    const moveTo = async (patch, label) => { await q(sb.from(o.t).update(patch).eq('id', id)); toast('Moved to ' + label); reload(); };
    stageBar = h('div', { class: 'stagebar' },
      pls.length > 1 ? h('select', { onchange: (e) => { const first = stagesOf(e.target.value)[0]; if (first) moveTo({ pipeline_id: e.target.value, stage_id: first.id }, first.name); } },
        pls.map((p) => h('option', { value: p.id, selected: p.id === r.pipeline_id }, p.name))) : null,
      st.map((s, i) => h('button', { class: (s.id === r.stage_id ? 'on ' : i < curIdx && s.kind === 'open' ? 'done ' : '') + s.kind, onclick: () => s.id !== r.stage_id && moveTo({ stage_id: s.id }, s.name) }, s.name)));
  }

  // properties
  const fieldsList = [...o.core.filter((d) => !(obj === 'lead' && d.key === 'currency')), ...customFields(obj)];
  const about = h('div', { class: 'card' }, h('div', { class: 'hd' }, h('h3', {}, 'About')),
    h('div', { class: 'bd' }, h('dl', { class: 'props' }, fieldsList.map((d) => {
      const v = o.core.includes(d) ? r[d.key] : (r.props || {})[d.key];
      const disp = fieldDisplay(d, v, r);
      return h('div', {}, h('dt', {}, d.label), h('dd', { class: disp == null ? 'none' : '' }, disp ?? '—'));
    }), h('div', {}, h('dt', {}, 'Created'), h('dd', {}, fmtDT(r.created_at))))));

  const left = h('div', { class: 'stack' }, about);
  if (obj === 'applicant') left.append(cvCard(r, reload), await docsCard(r), payoutCard(r));
  if (obj === 'placement') left.append(await placementBilling(r, reload));
  if (obj === 'contact') left.append(portalCard(r));
  left.append(...(await associations(obj, r, reload)));

  const right = h('div', { class: 'stack' }, await tasksCard(obj, id), await sequencesCard(obj, r), await emailsCard(obj, r), await timeline(obj, id));
  return h('div', {}, h('div', { class: 'crumbs' }, h('a', { href: '#/' + o.route }, '← ' + o.many)), hd, stageBar, h('div', { class: 'grid2' }, left, right));
}

function cvCard(r, reload) {
  const file = h('input', { type: 'file', accept: '.pdf,.doc,.docx', class: 'hide', onchange: async (e) => {
    const f = e.target.files[0]; if (!f) return;
    if (f.size > 5 * 1024 * 1024) return toast('CVs must be 5 MB or smaller', 'err');
    const path = `applications/${crypto.randomUUID()}/${f.name.replace(/[^\w.-]+/g, '_')}`;
    const { error } = await sb.storage.from('crm-cvs').upload(path, f, { contentType: f.type });
    if (error) return toast(error.message, 'err');
    await q(sb.from('crm_applicants').update({ cv_path: path }).eq('id', r.id)); toast('CV uploaded'); reload();
  } });
  const name = r.cv_path ? r.cv_path.split('/').pop() : null;
  return h('div', { class: 'card' }, h('div', { class: 'hd' }, h('h3', {}, 'CV'), h('button', { class: 'btn sm', onclick: () => file.click() }, r.cv_path ? 'Replace' : 'Upload')), file,
    h('div', { class: 'bd' }, name ? h('button', { class: 'linkbtn', onclick: async () => {
      const w = window.open('', '_blank');
      const { data, error } = await sb.storage.from('crm-cvs').createSignedUrl(r.cv_path, 300);
      if (error) { w?.close(); return toast(error.message, 'err'); }
      if (w) w.location = data.signedUrl; else location.href = data.signedUrl;
    } }, '📄 ' + name) : h('span', { class: 'dim' }, 'No CV yet')));
}

function assocCard(title, items, action) {
  return h('div', { class: 'card' }, h('div', { class: 'hd' }, h('h3', {}, title), action),
    h('div', { class: 'bd' }, items.length ? h('div', { class: 'assoc' }, items) : h('span', { class: 'dim' }, 'None yet')));
}
const assocItem = (obj, row, extra) => h('a', { class: 'it', href: recUrl(obj, row.id) }, h('span', {}, OBJ[obj].title(row)), h('span', { class: 's' }, extra ?? OBJ[obj].sub(row)));
const stageChip = (row) => { const s = stageById(row.stage_id); return s ? h('span', { class: 'chip', style: `background:${s.color}33` }, s.name) : ''; };

async function associations(obj, r, reload) {
  const out = [];
  const newBtn = (label, target, presets) => h('button', { class: 'btn sm', onclick: async () => { if (await editRecord(target, null, presets)) reload(); } }, label);
  if (obj === 'company') {
    const [cs, ls, js] = await Promise.all([
      q(sb.from('crm_contacts').select(OBJ.contact.sel).eq('company_id', r.id)),
      q(sb.from('crm_leads').select(OBJ.lead.sel).eq('company_id', r.id)),
      q(sb.from('crm_jobs').select(OBJ.job.sel).eq('company_id', r.id))]);
    const pre = { company_id: r.id, _company_id: r.name };
    out.push(assocCard('Contacts', cs.map((c) => assocItem('contact', c, c.email || '')), newBtn('+ Add', 'contact', pre)),
      assocCard('Leads', ls.map((l) => assocItem('lead', l, stageChip(l))), newBtn('+ Add', 'lead', { ...pre, name: r.name })),
      assocCard('Jobs', js.map((j) => assocItem('job', j)), newBtn('+ Add', 'job', pre)));
  }
  if (obj === 'contact') {
    const ls = await q(sb.from('crm_leads').select(OBJ.lead.sel).eq('contact_id', r.id));
    out.push(assocCard('Leads', ls.map((l) => assocItem('lead', l, stageChip(l))),
      newBtn('+ Add', 'lead', { contact_id: r.id, _contact_id: personName(r), company_id: r.company_id, _company_id: r.company?.name, name: r.company?.name || personName(r) })));
  }
  if (obj === 'lead') {
    const js = await q(sb.from('crm_jobs').select(OBJ.job.sel).eq('lead_id', r.id));
    out.push(assocCard('Jobs to fill', js.map((j) => assocItem('job', j)),
      newBtn('+ Add job', 'job', { lead_id: r.id, _lead_id: r.name, company_id: r.company_id, _company_id: r.company?.name, title: (r.props?.roles_needed || [])[0] || '' })));
  }
  if (obj === 'job') {
    const ps = await q(sb.from('crm_placements').select(OBJ.placement.sel).eq('job_id', r.id).order('position'));
    out.push(assocCard('Candidates', ps.map((p) => assocItem('placement', p, stageChip(p))),
      newBtn('+ Add candidate', 'placement', { job_id: r.id, _job_id: r.title })));
  }
  if (obj === 'applicant') {
    const ps = await q(sb.from('crm_placements').select(OBJ.placement.sel).eq('applicant_id', r.id));
    out.push(assocCard('Submitted to jobs', ps.map((p) => h('a', { class: 'it', href: recUrl('placement', p.id) }, h('span', {}, p.job?.title || 'Job'), h('span', { class: 's' }, stageChip(p)))),
      newBtn('+ Submit to a job', 'placement', { applicant_id: r.id, _applicant_id: personName(r) })));
  }
  if (obj === 'placement') {
    out.push(assocCard('Linked', [r.applicant && assocItem('applicant', r.applicant, 'Applicant'), r.job && assocItem('job', r.job, 'Job')].filter(Boolean)));
  }
  return out;
}

/* ---------------- tasks ---------------- */
function dueLabel(t) {
  if (!t.due_at) return 'No due date';
  const d = new Date(t.due_at); const today = new Date(); today.setHours(0, 0, 0, 0);
  const late = !t.done && d < new Date();
  const day = Math.round((new Date(d).setHours(0, 0, 0, 0) - today) / 864e5);
  const time = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  const txt = day === 0 ? 'Today ' + time : day === 1 ? 'Tomorrow ' + time : day === -1 ? 'Yesterday ' + time : fmtDT(t.due_at);
  return late ? h('span', { class: 'late' }, 'Overdue · ' + txt) : txt;
}
function taskRow(t, onChange, showLink) {
  const link = showLink && t.entity_type ? h('a', { href: recUrl(t.entity_type, t.entity_id) }, '…') : null;
  if (link) fetchTitle(t.entity_type, t.entity_id).then((x) => (link.textContent = x));
  return h('div', { class: 'task' + (t.done ? ' done' : '') },
    h('input', { type: 'checkbox', checked: t.done, 'aria-label': 'Done', onchange: async (e) => {
      await q(sb.from('crm_tasks').update({ done: e.target.checked, done_at: e.target.checked ? new Date().toISOString() : null }).eq('id', t.id));
      if (e.target.checked && t.entity_type) await q(sb.from('crm_activities').insert({ entity_type: t.entity_type, entity_id: t.entity_id, type: 'task', body: 'Completed task: ' + t.title, created_by: S.me.id }));
      refreshTaskBadge(); onChange();
    } }),
    h('div', { style: 'flex:1;min-width:0' }, h('div', { class: 'tt' }, t.title), t.notes ? h('div', { class: 'dim', style: 'white-space:pre-wrap;font-size:12.5px' }, t.notes) : null,
      h('div', { class: 'tm' }, dueLabel(t), t.assignee_id ? ' · ' + memberName(t.assignee_id) : '', link ? [' · ', link] : null)),
    h('button', { class: 'icon-btn', 'aria-label': 'Edit task', title: 'Edit', onclick: async () => { if (await taskModal(t)) onChange(); } }, ico('note')));
}
async function taskModal(t, entity) {
  const isNew = !t?.id; t = t || {};
  const title = h('input', { type: 'text', value: t.title || '' });
  const pad = (n) => String(n).padStart(2, '0');
  const toLocal = (d) => { d = new Date(d); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const dflt = new Date(); dflt.setDate(dflt.getDate() + 1); dflt.setHours(9, 0, 0, 0);
  const due = h('input', { type: 'datetime-local', value: t.due_at ? toLocal(t.due_at) : isNew ? toLocal(dflt) : '' });
  const who = fieldInput({ type: 'owner' }, isNew ? S.me.id : t.assignee_id);
  const notes = h('textarea', {}); notes.value = t.notes || '';
  const actions = [{ label: 'Cancel', value: null }];
  if (!isNew) actions.unshift({ label: 'Delete', cls: 'danger', run: async () => { await q(sb.from('crm_tasks').delete().eq('id', t.id)); refreshTaskBadge(); return true; } });
  actions.push({ label: isNew ? 'Add task' : 'Save', cls: 'pri', run: async () => {
    if (!title.value.trim()) { toast('Give the task a title', 'err'); return false; }
    const rec = { title: title.value.trim(), due_at: due.value ? new Date(due.value).toISOString() : null, assignee_id: who.get(), notes: notes.value.trim() || null };
    if (isNew) { Object.assign(rec, entity || {}, { created_by: S.me.id }); await q(sb.from('crm_tasks').insert(rec)); }
    else await q(sb.from('crm_tasks').update(rec).eq('id', t.id));
    refreshTaskBadge(); return true;
  } });
  return modal(isNew ? 'New task' : 'Edit task', [
    h('label', { class: 'f full' }, h('span', {}, 'Task'), title), h('label', { class: 'f' }, h('span', {}, 'Due'), due),
    h('label', { class: 'f' }, h('span', {}, 'Assigned to'), who.el), h('label', { class: 'f full' }, h('span', {}, 'Notes'), notes)], actions);
}
async function tasksCard(obj, id) {
  const wrap = h('div', { class: 'card' });
  async function draw() {
    const ts = await q(sb.from('crm_tasks').select('*').eq('entity_type', obj).eq('entity_id', id).order('done').order('due_at', { nullsFirst: false }));
    const open = ts.filter((t) => !t.done), done = ts.filter((t) => t.done);
    wrap.replaceChildren(h('div', { class: 'hd' }, h('h3', {}, 'Tasks'), h('button', { class: 'btn sm', onclick: async () => { if (await taskModal(null, { entity_type: obj, entity_id: id })) draw(); } }, '+ Task')),
      h('div', { class: 'bd' }, open.length ? open.map((t) => taskRow(t, draw)) : h('span', { class: 'dim' }, done.length ? 'All done.' : 'No tasks. Add a follow-up so nothing slips.'),
        done.length ? h('details', { style: 'margin-top:8px' }, h('summary', { class: 'dim', style: 'cursor:pointer;font-size:12.5px' }, `${done.length} completed`), done.map((t) => taskRow(t, draw))) : null));
  }
  await draw(); return wrap;
}
async function viewTasks() {
  const scope = prefs.get('tasks.scope', 'mine');
  let qb = sb.from('crm_tasks').select('*').eq('done', false).order('due_at', { nullsFirst: false }).limit(1000);
  if (scope === 'mine') qb = qb.eq('assignee_id', S.me.id);
  const ts = await q(qb);
  const now = new Date(), eod = new Date(); eod.setHours(23, 59, 59, 999); const week = new Date(eod.getTime() + 6 * 864e5);
  const groups = [['Overdue', (t) => t.due_at && new Date(t.due_at) < now], ['Today', (t) => t.due_at && new Date(t.due_at) >= now && new Date(t.due_at) <= eod],
    ['Next 7 days', (t) => t.due_at && new Date(t.due_at) > eod && new Date(t.due_at) <= week], ['Later', (t) => t.due_at && new Date(t.due_at) > week], ['No due date', (t) => !t.due_at]];
  return h('div', {},
    h('div', { class: 'top' }, h('h1', {}, 'Tasks'),
      h('div', { class: 'seg' }, ['mine', 'all'].map((s) => h('button', { class: scope === s ? 'on' : '', onclick: () => { prefs.set('tasks.scope', s); route(); } }, s === 'mine' ? 'Mine' : 'Everyone'))),
      h('button', { class: 'btn pri', onclick: async () => { if (await taskModal()) route(); } }, '+ New task')),
    ts.length ? groups.map(([l, f]) => { const g = ts.filter(f); return g.length ? h('div', { class: 'tgroup' }, h('h3', {}, `${l} (${g.length})`), h('div', { class: 'card bd' }, g.map((t) => taskRow(t, route, true)))) : null; })
      : h('div', { class: 'card empty' }, 'No open tasks. Nice.'));
}

/* ---------------- timeline ---------------- */
async function timeline(obj, id) {
  const wrap = h('div', { class: 'card' });
  const ta = h('textarea', { placeholder: 'Add a note…', style: 'min-height:70px' });
  async function draw() {
    const acts = await q(sb.from('crm_activities').select('*').eq('entity_type', obj).eq('entity_id', id).order('created_at', { ascending: false }).limit(200));
    list.replaceChildren(...acts.map((a) => {
      const kv = a.type === 'form' ? Object.entries(a.meta || {}).filter(([k]) => !['form'].includes(k)).map(([k, v]) => `${k[0].toUpperCase() + k.slice(1)}: ${v}`).join(' · ') : '';
      return h('li', {}, h('span', { class: 'ic ' + a.type }, ico(a.type)),
        h('div', { style: 'min-width:0' },
          h('div', { class: 'meta' }, h('b', { style: 'color:var(--ink);font-weight:600' }, { note: 'Note', form: (a.meta?.form || 'Website') + ' form', stage: 'Stage', task: 'Task', email: 'Email', call: 'Call', meeting: 'Meeting', system: 'Update', sequence: 'Sequence', workflow: 'Workflow' }[a.type] || a.type),
            h('span', {}, (a.created_by ? memberName(a.created_by) : a.type === 'form' ? 'Website' : '') + ' · ' + fmtDT(a.created_at)),
            a.type === 'note' && (a.created_by === S.me.id || isAdmin()) ? h('button', { class: 'icon-btn', 'aria-label': 'Delete note', onclick: async () => {
              if (await confirmBox('Delete this note?', 'This can\'t be undone.')) { await q(sb.from('crm_activities').delete().eq('id', a.id)); draw(); }
            } }, ico('trash')) : null),
          h('div', { class: 'body' }, a.body || ''), kv ? h('div', { class: 'kv' }, kv) : null));
    }));
    if (!acts.length) list.append(h('li', { style: 'display:block', class: 'dim' }, 'No activity yet.'));
  }
  const list = h('ul', { class: 'tl' });
  wrap.append(h('div', { class: 'hd' }, h('h3', {}, 'Activity')), h('div', { class: 'bd' },
    h('div', { class: 'composer' }, ta, h('div', { class: 'row' }, h('button', { class: 'btn pri sm', onclick: async () => {
      const v = ta.value.trim(); if (!v) return;
      await q(sb.from('crm_activities').insert({ entity_type: obj, entity_id: id, type: 'note', body: v, created_by: S.me.id }));
      ta.value = ''; draw();
    } }, 'Save note'))), list));
  await draw(); return wrap;
}

/* ---------------- settings ---------------- */
async function viewSettings(tab, sub) {
  const tabs = [['pipelines', 'Pipelines & stages'], ['properties', 'Properties'], ['team', 'Team'], ['billing', 'Billing details'], ['email', 'Email'], ['forms', 'Website forms']];
  let body;
  if (tab === 'pipelines') body = settingsPipelines(sub || 'lead');
  else if (tab === 'properties') body = settingsProps(sub || 'lead');
  else if (tab === 'team') body = settingsTeam();
  else if (tab === 'billing') body = await settingsBilling();
  else if (tab === 'email') body = await settingsEmail();
  else body = settingsForms();
  return h('div', {}, h('div', { class: 'top' }, h('h1', {}, 'Settings')),
    h('div', { class: 'tabs' }, tabs.map(([k, l]) => h('a', { href: '#/settings/' + k, class: tab === k ? 'on' : '' }, l))), body);
}
const subTabs = (base, objs, cur) => h('div', { class: 'seg', style: 'margin-bottom:14px;flex-wrap:wrap;align-self:flex-start' }, objs.map((o) => h('button', { class: o === cur ? 'on' : '', onclick: () => (location.hash = `#/settings/${base}/${o}`) }, OBJ[o].many)));
const reloadSettings = async () => { await loadSettings(); route(); };

function settingsPipelines(obj) {
  const box = h('div', { class: 'stack' });
  box.append(subTabs('pipelines', ['lead', 'applicant', 'placement'], obj),
    h('p', { class: 'subtle' }, 'Rename, recolour, reorder or add stages. "Won" and "Lost" stages count as closed. You can have more than one pipeline, for example one per service.'));
  for (const p of pipelinesOf(obj)) {
    const st = stagesOf(p.id);
    const nameIn = h('input', { type: 'text', value: p.name, style: 'max-width:260px', onchange: async (e) => { await q(sb.from('crm_pipelines').update({ name: e.target.value.trim() || p.name }).eq('id', p.id)); toast('Saved'); loadSettings(); } });
    const rows = st.map((s, i) => h('div', { class: 'srow' },
      h('div', { class: 'moves' },
        h('button', { class: 'icon-btn', 'aria-label': 'Move up', disabled: i === 0, onclick: () => swap(st, i, i - 1) }, '▲'),
        h('button', { class: 'icon-btn', 'aria-label': 'Move down', disabled: i === st.length - 1, onclick: () => swap(st, i, i + 1) }, '▼')),
      h('input', { type: 'text', value: s.name, 'aria-label': 'Stage name', onchange: (e) => upd(s, { name: e.target.value.trim() || s.name }) }),
      h('input', { type: 'color', value: s.color, 'aria-label': 'Colour', onchange: (e) => upd(s, { color: e.target.value }) }),
      (() => { const k = h('select', { 'aria-label': 'Type', onchange: (e) => upd(s, { kind: e.target.value }) }, [['open', 'Open'], ['won', 'Won / done'], ['lost', 'Lost / closed']].map(([v, l]) => h('option', { value: v }, l))); k.value = s.kind; return k; })(),
      h('div', { class: 'act' }, h('button', { class: 'btn sm danger', onclick: () => delStage(s, st) }, 'Delete'))));
    box.append(h('div', { class: 'card' },
      h('div', { class: 'hd' }, nameIn, h('span', { style: 'margin-left:auto' }),
        pipelinesOf(obj).length > 1 ? h('button', { class: 'btn sm danger', onclick: () => delPipeline(p) }, 'Delete pipeline') : null),
      h('div', { class: 'bd' }, rows, h('button', { class: 'btn sm', style: 'margin-top:10px', onclick: async () => {
        await q(sb.from('crm_stages').insert({ pipeline_id: p.id, name: 'New stage', position: (st.at(-1)?.position ?? -1) + 1, color: '#9be8d9' })); reloadSettings();
      } }, '+ Add stage'))));
  }
  box.append(h('div', {}, h('button', { class: 'btn', onclick: async () => {
    const p = await q(sb.from('crm_pipelines').insert({ object: obj, name: 'New pipeline', position: pipelinesOf(obj).length }).select().single());
    await q(sb.from('crm_stages').insert([{ pipeline_id: p.id, name: 'New', position: 0 }, { pipeline_id: p.id, name: 'Won', kind: 'won', color: '#1a8079', position: 1 }, { pipeline_id: p.id, name: 'Lost', kind: 'lost', color: '#b9a9a1', position: 2 }]));
    reloadSettings();
  } }, '+ Add pipeline')));
  async function upd(s, patch) { await q(sb.from('crm_stages').update(patch).eq('id', s.id)); Object.assign(s, patch); toast('Saved'); }
  async function swap(st, a, b) {
    const arr = [...st]; [arr[a], arr[b]] = [arr[b], arr[a]];
    await Promise.all(arr.map((s, i) => (s.position !== i ? q(sb.from('crm_stages').update({ position: i }).eq('id', s.id)) : null)));
    reloadSettings();
  }
  async function delStage(s, st) {
    const o = OBJ[obj];
    const n = await q(sb.from(o.t).select('id', { count: 'exact', head: true }).eq('stage_id', s.id));
    const others = st.filter((x) => x.id !== s.id);
    if (!others.length) return toast('A pipeline needs at least one stage', 'err');
    if (n) {
      const sel = h('select', {}, others.map((x) => h('option', { value: x.id }, x.name)));
      const ok = await modal(`Delete "${s.name}"?`, [h('p', { class: 'full', style: 'margin:0' }, `${n} ${n === 1 ? o.one.toLowerCase() + ' is' : o.many.toLowerCase() + ' are'} in this stage. Move them to:`), h('label', { class: 'f full' }, sel)],
        [{ label: 'Cancel', value: false }, { label: 'Move and delete', cls: 'pri', value: true }]);
      if (!ok) return;
      await q(sb.from(o.t).update({ stage_id: sel.value }).eq('stage_id', s.id));
    } else if (!(await confirmBox(`Delete "${s.name}"?`, 'The stage is empty.'))) return;
    await q(sb.from('crm_stages').delete().eq('id', s.id)); reloadSettings();
  }
  async function delPipeline(p) {
    const n = await q(sb.from(OBJ[obj].t).select('id', { count: 'exact', head: true }).eq('pipeline_id', p.id));
    if (n) return toast(`Move the ${n} records out of "${p.name}" first`, 'err');
    if (!(await confirmBox(`Delete the "${p.name}" pipeline?`, 'Its stages will be deleted too.'))) return;
    await q(sb.from('crm_pipelines').delete().eq('id', p.id)); reloadSettings();
  }
  return box;
}

const FIELD_TYPES = [['text', 'Short text'], ['textarea', 'Long text'], ['number', 'Number'], ['currency', 'Money'], ['date', 'Date'], ['select', 'Dropdown'],
  ['multiselect', 'Multiple choice'], ['checkbox', 'Yes / no'], ['email', 'Email'], ['phone', 'Phone'], ['url', 'Link']];
function settingsProps(obj) {
  const fs = customFields(obj);
  const row = (f, i) => {
    const opts = h('input', { type: 'text', placeholder: 'Options, separated by commas', value: (f.options || []).join(', '),
      class: ['select', 'multiselect'].includes(f.type) ? '' : 'hide', onchange: (e) => upd(f, { options: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) }) });
    const type = h('select', { onchange: (e) => { upd(f, { type: e.target.value }); opts.classList.toggle('hide', !['select', 'multiselect'].includes(e.target.value)); } }, FIELD_TYPES.map(([v, l]) => h('option', { value: v }, l)));
    type.value = f.type;
    return h('div', { class: 'frow' },
      h('input', { type: 'text', value: f.label, 'aria-label': 'Label', onchange: (e) => upd(f, { label: e.target.value.trim() || f.label }) }),
      type, h('div', {}, opts),
      h('label', { class: 'cb', title: 'Show on board cards and in the list' }, h('input', { type: 'checkbox', checked: f.show_on_card, onchange: (e) => upd(f, { show_on_card: e.target.checked }) }), 'On cards'),
      h('label', { class: 'cb' }, h('input', { type: 'checkbox', checked: f.required, onchange: (e) => upd(f, { required: e.target.checked }) }), 'Required'),
      h('div', { style: 'display:flex;gap:2px' },
        h('button', { class: 'icon-btn', 'aria-label': 'Move up', disabled: i === 0, onclick: () => swap(i, i - 1) }, '▲'),
        h('button', { class: 'icon-btn', 'aria-label': 'Move down', disabled: i === fs.length - 1, onclick: () => swap(i, i + 1) }, '▼'),
        h('button', { class: 'icon-btn', 'aria-label': 'Delete property', onclick: async () => {
          if (!(await confirmBox(`Delete "${f.label}"?`, 'It will disappear from every record. Values already saved are kept and come back if you re-create a property with the same name.'))) return;
          await q(sb.from('crm_fields').delete().eq('id', f.id)); reloadSettings();
        } }, ico('trash'))));
  };
  async function upd(f, patch) { await q(sb.from('crm_fields').update(patch).eq('id', f.id)); Object.assign(f, patch); toast('Saved'); }
  async function swap(a, b) {
    const arr = [...fs]; [arr[a], arr[b]] = [arr[b], arr[a]];
    await Promise.all(arr.map((f, i) => (f.position !== i ? q(sb.from('crm_fields').update({ position: i }).eq('id', f.id)) : null)));
    reloadSettings();
  }
  const lab = h('input', { type: 'text', placeholder: 'New property name, e.g. "Preferred shift"' });
  const typ = h('select', {}, FIELD_TYPES.map(([v, l]) => h('option', { value: v }, l)));
  return h('div', {}, subTabs('properties', ['lead', 'applicant', 'placement', 'job', 'contact', 'company'], obj),
    h('p', { class: 'subtle' }, `Extra details you track on each ${OBJ[obj].one.toLowerCase()}. Built-in fields (${OBJ[obj].core.map((d) => d.label).join(', ')}) are always there.`),
    h('div', { class: 'card' }, h('div', { class: 'bd' }, fs.length ? fs.map(row) : h('span', { class: 'dim' }, 'No custom properties yet.'))),
    h('div', { class: 'card', style: 'margin-top:14px' }, h('div', { class: 'bd', style: 'display:flex;gap:8px;flex-wrap:wrap' }, h('div', { style: 'flex:1;min-width:220px' }, lab), h('div', { style: 'width:170px' }, typ),
      h('button', { class: 'btn pri', onclick: async () => {
        const label = lab.value.trim(); if (!label) return toast('Name the property first', 'err');
        let key = slug(label); const taken = new Set([...S.fields.filter((f) => f.object === obj).map((f) => f.key), ...OBJ[obj].core.map((d) => d.key)]);
        for (let n = 2; taken.has(key); n++) key = slug(label) + '_' + n;
        await q(sb.from('crm_fields').insert({ object: obj, key, label, type: typ.value, position: fs.length }));
        toast('Property added'); reloadSettings();
      } }, '+ Add property'))));
}

function settingsTeam() {
  const roleSel = (m) => { const s = h('select', { style: 'width:auto', disabled: m.role === 'owner' && S.me.role !== 'owner', onchange: async (e) => { await q(sb.from('crm_members').update({ role: e.target.value }).eq('id', m.id)); reloadSettings(); } },
    (S.me.role === 'owner' ? [['owner', 'Owner']] : m.role === 'owner' ? [['owner', 'Owner']] : []).concat([['admin', 'Admin'], ['member', 'Member']]).map(([v, l]) => h('option', { value: v }, l))); s.value = m.role; return s; };
  const em = h('input', { type: 'email', placeholder: 'teammate@buhat.co' }), nm = h('input', { type: 'text', placeholder: 'Name' });
  const rl = h('select', { style: 'width:auto' }, h('option', { value: 'member' }, 'Member'), h('option', { value: 'admin' }, 'Admin'));
  return h('div', { class: 'stack' },
    h('p', { class: 'subtle', style: 'margin:0' }, 'Members can see and edit all records. Admins can also change pipelines, properties and the team. To invite someone, add their email here, then send them the CRM link. They sign in with "Email me a sign-in link".'),
    h('div', { class: 'card' }, h('div', { class: 'bd' }, S.members.map((m) => h('div', { class: 'task', style: 'align-items:center' },
      h('span', { class: 'av' }, initials(m.name || m.email)),
      h('div', { style: 'flex:1' }, h('div', { class: 'tt' }, m.name || m.email, m.id === S.me.id ? h('span', { class: 'dim' }, ' (you)') : '', !m.active ? h('span', { class: 'chip grey', style: 'margin-left:6px' }, 'No access') : ''), h('div', { class: 'tm' }, m.email)),
      roleSel(m),
      m.id !== S.me.id ? h('button', { class: 'btn sm', onclick: async () => { await q(sb.from('crm_members').update({ active: !m.active }).eq('id', m.id)); reloadSettings(); } }, m.active ? 'Remove access' : 'Restore access') : null)))),
    h('div', { class: 'card' }, h('div', { class: 'hd' }, h('h3', {}, 'Add a teammate')), h('div', { class: 'bd', style: 'display:flex;gap:8px;flex-wrap:wrap' },
      h('div', { style: 'flex:1;min-width:180px' }, nm), h('div', { style: 'flex:1;min-width:200px' }, em), rl,
      h('button', { class: 'btn pri', onclick: async () => {
        const e = em.value.trim().toLowerCase(); if (!/^\S+@\S+\.\S+$/.test(e)) return toast('Add a valid email', 'err');
        try { await q(sb.from('crm_members').insert({ email: e, name: nm.value.trim() || null, role: rl.value })); }
        catch (err) { if (err.code === '23505') toast('That email is already on the team', 'err'); return; }
        toast('Added. Send them the link: ' + location.href.split('#')[0]); reloadSettings();
      } }, 'Add'))));
}
function settingsForms() {
  return h('div', { class: 'card' }, h('div', { class: 'bd' },
    h('p', { style: 'margin-top:0' }, 'Two forms on buhat.co send straight into the CRM:'),
    h('ul', {}, h('li', {}, h('b', {}, 'Hiring enquiry'), ' (the "Tell us who you need" form) creates a company, a contact and a lead in the first stage of your first Leads pipeline, plus a task to reply within a day.'),
      h('li', {}, h('b', {}, 'Job application'), ' (the "Apply" form) creates an applicant in the first stage of your first Applicants pipeline, with their CV attached.')),
    h('p', { class: 'dim', style: 'margin-bottom:0' }, 'To change which pipeline the forms use, move that pipeline to the top by renaming or deleting others. Spam protection: a hidden honeypot field and a limit of 3 submissions per email per hour.')));
}

/* ---------------- portal + billing (team side) ---------------- */
const PORTAL_URL = new URL('../portal/', location.href.split('#')[0]).href;
const hrsFmt = (m) => { m = Number(m) || 0; const hh = Math.floor(m / 60), mm = m % 60; return hh + 'h' + (mm ? ' ' + String(mm).padStart(2, '0') + 'm' : ''); };
const TS_STATUS = { draft: ['Not submitted', 'grey'], submitted: ['Waiting for client', 'peach'], approved: ['Approved', ''], queried: ['Queried', 'peach'] };
const INV_STATUS = { draft: ['Draft', 'grey'], sent: ['Unpaid', 'peach'], paid: ['Paid', ''], void: ['Void', 'grey'] };
const chipFor = (map, k) => { const v = map[k] || [k, 'grey']; return h('span', { class: 'chip ' + v[1] }, v[0]); };
const DOC_KIND = { cv: 'CV', id: 'Government ID', nbi: 'NBI clearance', internet: 'Proof of internet speed', certificate: 'Certificate', other: 'Other' };
async function openFile(path) {
  const w = window.open('', '_blank');
  const { data, error } = await sb.storage.from('crm-cvs').createSignedUrl(path, 300);
  if (error) { w?.close(); return toast(error.message, 'err'); }
  if (w) w.location = data.signedUrl; else location.href = data.signedUrl;
}
async function docsCard(r) {
  const wrap = h('div', { class: 'card' });
  async function draw() {
    const ds = await q(sb.from('crm_documents').select('*').eq('applicant_id', r.id).order('created_at', { ascending: false }));
    const setSt = async (d, status) => {
      let note = null;
      if (status === 'rejected') { const t = h('textarea', { placeholder: 'Tell them what to fix (they will see this)' }); if (!(await modal('Ask for a new upload', [h('div', { class: 'full' }, t)], [{ label: 'Cancel', value: false }, { label: 'Send', cls: 'pri', value: true }]))) return; note = t.value.trim() || null; }
      await q(sb.from('crm_documents').update({ status, note }).eq('id', d.id)); draw();
    };
    wrap.replaceChildren(h('div', { class: 'hd' }, h('h3', {}, 'Documents')), h('div', { class: 'bd' }, ds.length ? ds.map((d) => h('div', { class: 'task', style: 'align-items:center' },
      h('div', { style: 'flex:1;min-width:0' }, h('div', { class: 'tt' }, DOC_KIND[d.kind] || d.kind), h('div', { class: 'tm' }, h('button', { class: 'linkbtn', onclick: () => openFile(d.path) }, d.name), ' · ' + fmtDate(d.created_at))),
      d.status === 'submitted' ? [h('button', { class: 'btn sm', onclick: () => setSt(d, 'approved') }, 'Approve'), h('button', { class: 'btn sm', onclick: () => setSt(d, 'rejected') }, 'Reject')]
        : h('span', { class: 'chip ' + (d.status === 'approved' ? '' : 'peach') }, d.status === 'approved' ? 'Approved' : 'Rejected')))
      : h('span', { class: 'dim' }, 'Nothing uploaded yet. Talent upload documents in the portal.')));
  }
  await draw(); return wrap;
}
function payoutCard(r) {
  const p = r.payout || {};
  return h('div', { class: 'card' }, h('div', { class: 'hd' }, h('h3', {}, 'Payout details')), h('div', { class: 'bd' },
    p.details ? [h('div', { class: 'tt' }, [p.method, p.account_name].filter(Boolean).join(' · ')), h('div', { style: 'white-space:pre-wrap' }, p.details)]
      : h('span', { class: 'dim' }, 'Not added yet. Talent add these in the portal.'),
    h('p', { class: 'dim', style: 'font-size:12.5px;margin-bottom:0' }, 'Talent portal: ', h('a', { href: PORTAL_URL, target: '_blank' }, PORTAL_URL), ' (they sign in with ', r.email || 'their email', ').')));
}
function portalCard(r) {
  const on = r.portal_access && r.company_id && r.email;
  return h('div', { class: 'card' }, h('div', { class: 'hd' }, h('h3', {}, 'Client portal')), h('div', { class: 'bd' },
    on ? [h('p', { style: 'margin-top:0' }, 'This contact can sign in at ', h('a', { href: PORTAL_URL, target: '_blank' }, PORTAL_URL), ' with ', h('b', {}, r.email), '.'),
      h('button', { class: 'btn sm', onclick: () => { navigator.clipboard?.writeText(`Hi ${r.first_name}, you can now review candidates, approve timesheets and see invoices in the buhat client portal: ${PORTAL_URL} Sign in with ${r.email} and we'll email you a sign-in link.`); toast('Invite message copied'); } }, 'Copy invite message')]
      : h('span', { class: 'dim' }, !r.email ? 'Add an email first.' : !r.company_id ? 'Link this contact to a company first.' : 'Turn on "Client portal access" with Edit to let them see shortlisted candidates, timesheets and invoices for ' + (r.company?.name || 'their company') + '.')));
}
async function placementBilling(r, reload) {
  const co = r.job?.company_id ? await q(sb.from('crm_companies').select('currency').eq('id', r.job.company_id).maybeSingle()) : null;
  const cur = co?.currency || 'USD';
  const ts = await q(sb.from('crm_timesheets').select('*, entries:crm_time_entries(minutes)').eq('placement_id', r.id).order('week_start', { ascending: false }).limit(26));
  const margin = r.client_rate != null && r.talent_rate != null && cur === r.talent_currency ? r.client_rate - r.talent_rate : null;
  const CST = { interview_requested: 'Client requested an interview', hire_requested: 'Client wants to hire', passed: 'Client passed' };
  return h('div', { class: 'card' }, h('div', { class: 'hd' }, h('h3', {}, 'Client & billing')), h('div', { class: 'bd' },
    h('dl', { class: 'props' },
      h('div', {}, h('dt', {}, 'Client rate'), h('dd', {}, r.client_rate != null ? money(r.client_rate, cur) + ' / hour' : '—')),
      h('div', {}, h('dt', {}, 'Talent pay'), h('dd', {}, r.talent_rate != null ? money(r.talent_rate, r.talent_currency) + ' / hour' : '—')),
      margin != null ? h('div', {}, h('dt', {}, 'Your margin'), h('dd', {}, h('b', {}, money(margin, cur) + ' / hour'), r.client_rate ? ` (${Math.round((margin / r.client_rate) * 100)}%)` : '')) : null,
      h('div', {}, h('dt', {}, 'In client portal'), h('dd', {}, r.shared_with_client ? 'Shown' : 'Hidden (turn on with Edit)')),
      r.client_status ? h('div', {}, h('dt', {}, 'Client response'), h('dd', {}, CST[r.client_status] || r.client_status, r.client_feedback ? h('div', { class: 'dim' }, '"' + r.client_feedback + '"') : null)) : null),
    h('h3', { style: 'margin:16px 0 4px' }, 'Timesheets'),
    ts.length ? ts.map((t) => h('div', { class: 'task', style: 'align-items:center' },
      h('div', { style: 'flex:1' }, h('div', { class: 'tt' }, 'Week of ' + fmtDate(t.week_start)), t.client_note ? h('div', { class: 'tm' }, 'Client: ' + t.client_note) : null),
      h('b', {}, hrsFmt(t.entries.reduce((a, e) => a + e.minutes, 0))), chipFor(TS_STATUS, t.status),
      t.status === 'submitted' || t.status === 'queried' ? h('button', { class: 'btn sm', title: 'Approve on the client\'s behalf', onclick: async () => {
        await q(sb.from('crm_timesheets').update({ status: 'approved', approved_at: new Date().toISOString(), approved_by: (S.me.name || S.me.email) + ' (buhat)' }).eq('id', t.id)); toast('Approved'); reload();
      } }, 'Approve') : null))
      : h('span', { class: 'dim' }, 'No time logged yet. Talent log time in the portal once this placement is in a "won" stage (e.g. Placed).')));
}

async function viewBilling(tab) {
  const tabs = h('div', { class: 'tabs' }, [['timesheets', 'Timesheets'], ['invoices', 'Client invoices'], ['payouts', 'Talent payouts']].map(([k, l]) => h('a', { href: '#/billing/' + k, class: tab === k ? 'on' : '' }, l)));
  const settings = (await q(sb.from('crm_settings').select('data').eq('id', 1).maybeSingle()))?.data || {};
  let body;
  if (tab === 'timesheets') {
    const ts = await q(sb.from('crm_timesheets').select('*, entries:crm_time_entries(minutes), placement:crm_placements(id, client_rate, applicant:crm_applicants(first_name,last_name), job:crm_jobs(title, company:crm_companies(name,currency)))')
      .neq('status', 'draft').order('week_start', { ascending: false }).limit(500));
    const unbilled = ts.filter((t) => t.status === 'approved' && !t.client_invoice_id);
    const waiting = ts.filter((t) => t.status === 'submitted' || t.status === 'queried');
    const row = (t) => h('tr', { class: 'rw', onclick: () => (location.hash = recUrl('placement', t.placement.id)) },
      h('td', { class: 't' }, personName(t.placement.applicant)), h('td', {}, [t.placement.job?.title, t.placement.job?.company?.name].filter(Boolean).join(' · ')),
      h('td', {}, fmtDate(t.week_start)), h('td', {}, hrsFmt(t.entries.reduce((a, e) => a + e.minutes, 0))), h('td', {}, chipFor(TS_STATUS, t.status)),
      h('td', {}, t.client_invoice_id ? 'Billed' : t.status === 'approved' ? 'Ready to bill' : ''));
    const table = (rows) => rows.length ? h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' }, h('thead', {}, h('tr', {}, ['Talent', 'Placement', 'Week of', 'Hours', 'Status', 'Billing'].map((x) => h('th', {}, x)))), h('tbody', {}, rows.map(row)))) : h('div', { class: 'card empty' }, 'None.');
    body = h('div', { class: 'stack' },
      h('div', { class: 'card' }, h('div', { class: 'bd', style: 'display:flex;gap:14px;align-items:center;flex-wrap:wrap' },
        h('div', { style: 'flex:1;min-width:240px' }, h('b', {}, unbilled.length + ' approved timesheet' + (unbilled.length === 1 ? '' : 's') + ' ready to bill.'),
          h('div', { class: 'dim', style: 'font-size:12.5px' }, `You bill every ${settings.billing_cycle_days || 14} days. Creating invoices makes one invoice per client, in the client's currency. Clients see it in their portal straight away.`)),
        h('button', { class: 'btn pri', disabled: !unbilled.length, onclick: async () => {
          const n = await q(sb.rpc('crm_create_client_invoices')); toast(n + ' invoice' + (n === 1 ? '' : 's') + ' created'); location.hash = '#/billing/invoices';
        } }, 'Create client invoices'))),
      h('h3', {}, 'Waiting for the client (' + waiting.length + ')'), table(waiting),
      h('h3', {}, 'Approved'), table(ts.filter((t) => t.status === 'approved')));
  } else {
    const kind = tab === 'payouts' ? 'talent' : 'client';
    const inv = await q(sb.from('crm_invoices').select('*, company:crm_companies(name), applicant:crm_applicants(first_name,last_name,payout)').eq('kind', kind).order('created_at', { ascending: false }).limit(500));
    const open = inv.filter((i) => i.status === 'sent');
    const sums = {}; open.forEach((i) => (sums[i.currency] = (sums[i.currency] || 0) + Number(i.total)));
    body = h('div', { class: 'stack' },
      h('p', { class: 'subtle', style: 'margin:0' }, kind === 'client'
        ? 'When a client pays into your Wise account, click "Mark paid". That creates each contractor\'s invoice to buhat under Talent payouts.'
        : 'Pay these from Wise using each contractor\'s payout details, then click "Mark paid". Talent see the status in their portal.'),
      Object.keys(sums).length ? h('div', { class: 'stats' }, Object.entries(sums).map(([c, v]) => h('div', { class: 'card stat' }, h('b', {}, money(v, c)), h('span', {}, kind === 'client' ? 'Owed to you' : 'You owe talent')))) : null,
      inv.length ? h('div', { class: 'tbl-wrap' }, h('table', { class: 'tbl' }, h('thead', {}, h('tr', {}, ['Invoice', kind === 'client' ? 'Client' : 'Contractor', 'Issued', 'Due', 'Amount', 'Status', ''].map((x) => h('th', {}, x)))),
        h('tbody', {}, inv.map((i) => h('tr', { class: 'rw', onclick: (e) => { if (!e.target.closest('button')) location.hash = '#/invoice/' + i.id; } },
          h('td', { class: 't' }, i.number), h('td', {}, kind === 'client' ? i.company?.name || '' : personName(i.applicant)), h('td', {}, fmtDate(i.issue_date)), h('td', {}, fmtDate(i.due_date)),
          h('td', {}, money(i.total, i.currency)), h('td', {}, chipFor(INV_STATUS, i.status)),
          h('td', { style: 'white-space:nowrap;text-align:right' }, i.status === 'sent' ? [
            h('button', { class: 'btn sm', onclick: async () => {
              if (!(await confirmBox(`Mark ${i.number} as paid?`, kind === 'client' ? `Only do this once ${money(i.total, i.currency)} has arrived in Wise. Contractor invoices for these hours are created automatically.` : `Only do this once you have sent ${money(i.total, i.currency)} to ${personName(i.applicant)}.`, 'Mark paid'))) return;
              const n = await q(sb.rpc('crm_mark_invoice_paid', { p_id: i.id })); toast(kind === 'client' && n ? `Paid. ${n} contractor invoice${n === 1 ? '' : 's'} created.` : 'Marked paid'); route();
            } }, 'Mark paid'), ' ',
            h('button', { class: 'btn sm ghost', onclick: async () => { if (!(await confirmBox(`Void ${i.number}?`, 'Its timesheets become billable again.', 'Void'))) return; await q(sb.rpc('crm_void_invoice', { p_id: i.id })); route(); } }, 'Void')] : null))))))
        : h('div', { class: 'card empty' }, kind === 'client' ? 'No invoices yet. Create them from approved timesheets.' : 'No contractor invoices yet. They appear when a client invoice is marked paid.'));
  }
  return h('div', {}, h('div', { class: 'top' }, h('h1', {}, 'Billing')), tabs, body);
}
async function viewInvoice(id) {
  const d = await q(sb.rpc('portal_invoice', { p_id: id }));
  return h('div', {}, h('div', { class: 'top noprint' }, h('a', { href: '#/billing/' + (d.invoice.kind === 'client' ? 'invoices' : 'payouts'), class: 'btn ghost' }, '← Billing'), h('span', { style: 'flex:1' }),
    h('button', { class: 'btn pri', onclick: () => window.print() }, 'Download PDF / Print')), renderInvoice(h, d));
}
async function settingsBilling() {
  const row = await q(sb.from('crm_settings').select('data').eq('id', 1).maybeSingle());
  const d = row?.data || {};
  const f = { business_name: d.business_name || 'buhat', email: d.email || '', address: d.address || '', tax_id: d.tax_id || '', invoice_prefix: d.invoice_prefix || 'BUH',
    terms_days: d.terms_days ?? 7, billing_cycle_days: d.billing_cycle_days ?? 14, auto_approve_days: d.auto_approve_days ?? 2 };
  const ins = {};
  const field = (k, l, type = 'text', full) => { ins[k] = type === 'textarea' ? Object.assign(h('textarea', {}), { value: f[k] }) : h('input', { type, value: f[k] }); return h('label', { class: 'f' + (full ? ' full' : '') }, h('span', {}, l), ins[k]); };
  const wise = {}; const wiseRows = CUR.filter((c) => c !== 'PHP').map((c) => { wise[c] = Object.assign(h('textarea', { placeholder: `Your Wise ${c} account details (account holder, number, sort code / routing / BSB…)`, style: 'min-height:70px' }), { value: (d.wise || {})[c] || '' }); return h('label', { class: 'f' }, h('span', {}, c + ' payment details'), wise[c]); });
  return h('div', { class: 'stack' },
    h('p', { class: 'subtle', style: 'margin:0' }, 'These details appear on client invoices. Each invoice shows the Wise details for the client\'s currency.'),
    h('div', { class: 'card' }, h('div', { class: 'bd formgrid2' }, field('business_name', 'Business name'), field('email', 'Billing email'), field('address', 'Business address', 'textarea', 1),
      field('tax_id', 'TIN'), field('invoice_prefix', 'Invoice number prefix'), field('terms_days', 'Payment due (days)', 'number'), field('billing_cycle_days', 'Billing cycle (days)', 'number'),
      field('auto_approve_days', 'Auto-approve timesheets after (days, 0 = never)', 'number'))),
    h('div', { class: 'card' }, h('div', { class: 'bd formgrid2' }, wiseRows)),
    h('div', {}, h('button', { class: 'btn pri', onclick: async () => {
      const data = { ...d, wise: Object.fromEntries(Object.entries(wise).map(([c, el]) => [c, el.value.trim()])) };
      for (const [k, el] of Object.entries(ins)) data[k] = el.type === 'number' ? Number(el.value) || 0 : el.value.trim();
      await q(sb.from('crm_settings').update({ data, updated_at: new Date().toISOString() }).eq('id', 1)); toast('Saved');
    } }, 'Save billing details')));
}

/* ---------------- login ---------------- */
/* ---------------- email (Zoho) ---------------- */
const MAIL = { status: null };
async function mailFn(action, body = {}) {
  const { data, error } = await sb.functions.invoke('zoho-mail', { body: { action, ...body } });
  if (error) {
    let msg = error.message;
    try { msg = (await error.context.json()).error || msg; } catch {}
    toast(msg || 'Email service did not answer', 'err'); throw new Error(msg);
  }
  return data;
}
async function loadMailStatus() {
  const { data } = await sb.rpc('crm_mail_status');
  MAIL.status = data || null;
  const b = document.getElementById('mailBadge');
  if (b) { const n = MAIL.status?.unread || 0; b.textContent = n; b.classList.toggle('hide', !n); }
  return MAIL.status;
}
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const textToHtml = (t) => '<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.5">' + esc(t).replace(/\n/g, '<br>') + '</div>';
const mailWho = (e) => e.folder === 'inbox' ? (e.from_name || e.from_email || 'Unknown') : 'To: ' + (e.parties[0] || e.to_addr || '');
function mailFrame(html) {
  const f = h('iframe', { class: 'mailframe', sandbox: 'allow-popups allow-popups-to-escape-sandbox allow-same-origin', referrerpolicy: 'no-referrer', title: 'Email' });
  f.srcdoc = '<!doctype html><meta charset="utf-8"><base target="_blank"><meta http-equiv="Content-Security-Policy" content="script-src \'none\'"><style>body{margin:0;font:14px/1.5 Arial,sans-serif;color:#222;word-wrap:break-word}img{max-width:100%;height:auto}blockquote{margin:8px 0;padding-left:10px;border-left:3px solid #ddd;color:#555}</style>' + (html || '<p style="color:#888">(No text)</p>');
  f.addEventListener('load', () => { try { f.style.height = Math.min(4000, f.contentDocument.documentElement.scrollHeight + 20) + 'px'; } catch {} });
  return f;
}
async function composeMail(opts = {}) {
  const st = MAIL.status || (await loadMailStatus());
  if (!st?.connected) { toast('Connect Zoho first in Settings → Email', 'err'); return false; }
  const from = h('select', {}, (st.send_as || []).map((a) => h('option', { value: a.email }, a.name ? `${a.name} <${a.email}>` : a.email)));
  if (opts.from && [...from.options].some((o) => o.value === opts.from)) from.value = opts.from;
  const to = h('input', { type: 'text', value: opts.to || '', placeholder: 'name@company.com' });
  const cc = h('input', { type: 'text', value: opts.cc || '', placeholder: 'Optional' });
  const subj = h('input', { type: 'text', value: opts.subject || '' });
  const body = h('textarea', { style: 'min-height:200px', placeholder: 'Write your email…' });
  const fields = [
    h('label', { class: 'f' }, h('span', {}, 'From'), from), h('label', { class: 'f' }, h('span', {}, 'To'), to),
    h('label', { class: 'f' }, h('span', {}, 'Cc'), cc), h('label', { class: 'f' }, h('span', {}, 'Subject'), subj),
    h('label', { class: 'f full' }, h('span', {}, 'Message'), body),
    opts.quote ? h('details', { class: 'full dim' }, h('summary', {}, 'Original message is included below your reply'), mailFrame(opts.quote)) : null];
  return modal(opts.title || 'New email', fields, [{ label: 'Cancel', value: false }, { label: 'Send', cls: 'pri', run: async () => {
    if (!to.value.trim()) { toast('Add a recipient', 'err'); return false; }
    if (!body.value.trim()) { toast('Write a message first', 'err'); return false; }
    let html = textToHtml(body.value);
    if (opts.quote) html += `<br><div>On ${esc(opts.quoteMeta || '')} wrote:</div><blockquote style="margin:0 0 0 8px;padding-left:10px;border-left:2px solid #ccc">${opts.quote}</blockquote>`;
    await mailFn('send', { from: from.value, to: to.value, cc: cc.value, subject: subj.value, html, reply_to: opts.reply_to || null });
    toast('Sent'); return true;
  } }], { wide: true });
}
function replyTo(e, all) {
  const own = new Set((MAIL.status?.send_as || []).map((a) => a.email));
  const sender = e.folder === 'inbox' ? e.from_email : e.parties[0];
  const others = all ? e.parties.filter((p) => p !== sender && !own.has(p)) : [];
  const fromAddr = e.folder === 'sent' ? e.from_email : [...own].find((a) => (e.to_addr || '').toLowerCase().includes(a) || (e.cc_addr || '').toLowerCase().includes(a));
  return composeMail({ title: 'Reply', to: sender, cc: others.join(', '), from: fromAddr, reply_to: e.id,
    subject: /^re:/i.test(e.subject || '') ? e.subject : 'Re: ' + (e.subject || ''), quote: e.body_html || esc(e.summary), quoteMeta: `${fmtDT(e.sent_at)}, ${e.from_name || e.from_email}` });
}
async function mailLinks(emails) {
  const list = [...new Set(emails.filter(Boolean))];
  if (!list.length) return new Map();
  const rows = await q(sb.rpc('crm_mail_lookup', { p_emails: list }));
  const m = new Map(); for (const r of rows || []) { if (!m.has(r.email)) m.set(r.email, []); m.get(r.email).push(r); }
  return m;
}
async function emailView(e, onChange) {
  const res = e.body_html != null && e.is_read ? { html: e.body_html } : await mailFn('open', { id: e.id });
  e.body_html = res.html; if (!e.is_read) { e.is_read = true; onChange?.(); loadMailStatus(); }
  const links = await mailLinks(e.parties);
  const chips = e.parties.map((p) => {
    const hits = links.get(p) || [];
    return hits.length ? hits.map((r) => h('a', { class: 'chip', href: recUrl(r.obj, r.id) }, (r.obj === 'contact' ? 'Contact: ' : 'Applicant: ') + (r.title || p)))
      : h('span', { class: 'mail-new' }, h('span', { class: 'dim' }, p + ' is not in the CRM.'),
        h('button', { class: 'btn sm', onclick: async () => { const nm = e.folder === 'inbox' && e.from_name ? e.from_name.split(/\s+/) : []; if (await editRecord('contact', null, { email: p, first_name: nm[0] || '', last_name: nm.slice(1).join(' ') })) route(); } }, '+ Contact'),
        h('button', { class: 'btn sm', onclick: async () => { const nm = e.folder === 'inbox' && e.from_name ? e.from_name.split(/\s+/) : []; if (await editRecord('applicant', null, { email: p, first_name: nm[0] || '', last_name: nm.slice(1).join(' ') })) route(); } }, '+ Applicant'));
  });
  return h('div', { class: 'mailview' },
    h('div', { class: 'mv-hd' }, h('h2', {}, e.subject || '(No subject)'),
      h('div', { class: 'mv-meta' }, h('b', {}, e.from_name || e.from_email), e.from_name ? h('span', { class: 'dim' }, ` <${e.from_email}>`) : null, h('span', { class: 'dim', style: 'margin-left:auto' }, fmtDT(e.sent_at))),
      h('div', { class: 'dim', style: 'font-size:12.5px' }, 'To: ' + (e.to_addr || ''), e.cc_addr ? ' · Cc: ' + e.cc_addr : ''),
      h('div', { class: 'mv-links' }, chips),
      h('div', { class: 'row', style: 'gap:6px;margin-top:8px' },
        h('button', { class: 'btn pri sm', onclick: async () => { if (await replyTo(e, false)) onChange?.(true); } }, 'Reply'),
        e.parties.length > 1 ? h('button', { class: 'btn sm', onclick: async () => { if (await replyTo(e, true)) onChange?.(true); } }, 'Reply all') : null,
        e.has_attachments ? h('span', { class: 'dim', style: 'font-size:12.5px' }, 'Has attachments: open them in Zoho Mail') : null)),
    mailFrame(e.body_html));
}
function mailRow(e, onClick, active) {
  return h('button', { class: 'mailrow' + (e.is_read ? '' : ' unread') + (active ? ' on' : ''), onclick: onClick },
    h('div', { class: 'mr1' }, h('span', { class: 'who' }, mailWho(e)), h('span', { class: 'when' }, ago(e.sent_at))),
    h('div', { class: 'mr2' }, e.subject || '(No subject)'), h('div', { class: 'mr3' }, e.summary || ''));
}
async function viewInbox(folder, sel) {
  const st = await loadMailStatus();
  if (!st?.connected) return h('div', {}, h('div', { class: 'top' }, h('h1', {}, 'Inbox')),
    h('div', { class: 'card' }, h('div', { class: 'empty' }, 'Your Zoho mailbox is not connected yet. ', isAdmin() ? h('a', { href: '#/settings/email' }, 'Connect it in Settings → Email') : 'Ask an admin to connect it.')));
  folder = folder === 'sent' ? 'sent' : 'inbox';
  const term = prefs.get('mail.q', '');
  let qy = sb.from('crm_emails').select('id,folder,from_email,from_name,to_addr,cc_addr,parties,subject,summary,sent_at,is_read,has_attachments,thread_id').eq('folder', folder).order('sent_at', { ascending: false }).limit(100);
  if (term) { const t = term.replace(/[%,()]/g, ' '); qy = qy.or(`subject.ilike.%${t}%,from_email.ilike.%${t}%,from_name.ilike.%${t}%,to_addr.ilike.%${t}%,summary.ilike.%${t}%`); }
  const rows = await q(qy);
  const pane = h('div', { class: 'mailpane' }, h('div', { class: 'empty' }, rows.length ? 'Pick an email to read it.' : ''));
  const list = h('div', { class: 'maillist' });
  let cur = sel;
  const drawList = () => list.replaceChildren(...(rows.length ? rows.map((e) => mailRow(e, () => openRow(e), e.id === cur)) : [h('div', { class: 'empty' }, term ? 'No emails match.' : 'No emails yet. New mail arrives every 5 minutes.')]));
  async function openRow(e) {
    cur = e.id; history.replaceState(null, '', `#/inbox/${folder}/${e.id}`); drawList();
    pane.replaceChildren(h('div', { class: 'empty' }, 'Loading…'));
    try { pane.replaceChildren(await emailView(e, (sent) => { drawList(); if (sent) route(); })); } catch (err) { pane.replaceChildren(h('div', { class: 'empty' }, 'Could not open this email. ' + (err.message || ''))); }
  }
  drawList();
  const search = h('input', { type: 'search', placeholder: 'Search subject or address', value: term, style: 'max-width:260px', onkeydown: (ev) => { if (ev.key === 'Enter') { prefs.set('mail.q', ev.target.value.trim()); route(); } } });
  const hd = h('div', { class: 'top' }, h('h1', {}, 'Inbox'),
    h('div', { class: 'seg' }, h('button', { class: folder === 'inbox' ? 'on' : '', onclick: () => (location.hash = '#/inbox/inbox') }, 'Inbox'), h('button', { class: folder === 'sent' ? 'on' : '', onclick: () => (location.hash = '#/inbox/sent') }, 'Sent')),
    search,
    h('button', { class: 'btn', onclick: async (ev) => { ev.currentTarget.disabled = true; try { await mailFn('sync'); toast('Up to date'); route(); } finally { ev.currentTarget && (ev.currentTarget.disabled = false); } } }, 'Check mail'),
    h('button', { class: 'btn pri', onclick: async () => { if (await composeMail()) route(); } }, 'New email'));
  const meta = h('p', { class: 'dim', style: 'margin:-6px 0 12px;font-size:12.5px' }, `${st.email} · checked ${st.last_sync ? ago(st.last_sync) : 'not yet'}`, st.last_error ? h('span', { style: 'color:#b3261e' }, ' · ' + st.last_error) : '');
  const first = sel && rows.find((r) => r.id === sel);
  if (first) setTimeout(() => openRow(first));
  return h('div', {}, hd, meta, h('div', { class: 'mailwrap' }, list, pane));
}
async function recordEmails(obj, r) {
  let addrs = [];
  if (obj === 'contact' || obj === 'applicant') addrs = [r.email];
  else if (obj === 'lead') addrs = [r.contact?.email || (r.contact_id ? (await q(sb.from('crm_contacts').select('email').eq('id', r.contact_id).maybeSingle()))?.email : null)];
  else if (obj === 'company') addrs = (await q(sb.from('crm_contacts').select('email').eq('company_id', r.id))).map((c) => c.email);
  else if (obj === 'placement' && r.applicant_id) addrs = [(await q(sb.from('crm_applicants').select('email').eq('id', r.applicant_id).maybeSingle()))?.email];
  return [...new Set(addrs.filter(Boolean).map((a) => a.trim().toLowerCase()))];
}
async function emailsCard(obj, r) {
  const addrs = await recordEmails(obj, r);
  if (!addrs.length) return null;
  const st = MAIL.status || (await loadMailStatus());
  const wrap = h('div', { class: 'card' });
  const rows = st?.connected ? await q(sb.from('crm_emails').select('*').overlaps('parties', addrs).order('sent_at', { ascending: false }).limit(50)) : [];
  const list = h('div', { class: 'recmail' }, rows.length ? rows.map((e) => h('button', { class: 'mailrow compact' + (e.is_read ? '' : ' unread'), onclick: async () => {
    const v = await emailView(e, () => {}); modal(e.subject || 'Email', h('div', { class: 'full' }, v), [{ label: 'Close' }], { wide: true });
  } }, h('div', { class: 'mr1' }, h('span', { class: 'who' }, (e.folder === 'inbox' ? '↙ ' : '↗ ') + (e.subject || '(No subject)')), h('span', { class: 'when' }, fmtDT(e.sent_at))), h('div', { class: 'mr3' }, e.summary || ''))) : h('span', { class: 'dim' }, st?.connected ? 'No emails with ' + addrs.join(', ') + ' yet.' : 'Connect Zoho in Settings → Email to see emails here.'));
  wrap.append(h('div', { class: 'hd' }, h('h3', {}, 'Emails'), st?.connected ? h('button', { class: 'btn sm', onclick: async () => { if (await composeMail({ to: addrs.join(', ') })) route(); } }, 'Email') : null), h('div', { class: 'bd' }, list));
  return wrap;
}
async function settingsEmail() {
  const st = await loadMailStatus();
  const p = new URLSearchParams(location.search).get('mail');
  if (p) { history.replaceState(null, '', location.pathname + location.hash); toast({ connected: 'Zoho connected', cancelled: 'Connection cancelled', expired: 'That link expired. Try again.', failed: 'Zoho did not finish connecting. Try again.' }[p] || p, p === 'connected' ? '' : 'err'); }
  const connect = h('button', { class: 'btn pri', onclick: async (ev) => { ev.currentTarget.disabled = true; try { const r = await mailFn('start'); location.href = r.url; } finally { ev.currentTarget && (ev.currentTarget.disabled = false); } } }, st?.connected ? 'Reconnect Zoho' : 'Connect Zoho Mail');
  return h('div', { class: 'stack' },
    h('div', { class: 'card' }, h('div', { class: 'hd' }, h('h3', {}, 'Zoho Mail')), h('div', { class: 'bd' },
      st?.connected ? h('div', {},
        h('p', { style: 'margin-top:0' }, 'Connected to ', h('b', {}, st.email), '. You can send from: ', (st.send_as || []).map((a) => a.email).join(', ') + '.'),
        h('p', { class: 'dim' }, 'New mail is checked every 5 minutes. Last check: ' + (st.last_sync ? fmtDT(st.last_sync) : 'not yet') + '.', st.last_error ? h('span', { style: 'color:#b3261e' }, ' Problem: ' + st.last_error) : ''),
        h('div', { class: 'row', style: 'gap:8px' }, h('button', { class: 'btn', onclick: async () => { await mailFn('sync'); toast('Up to date'); route(); } }, 'Check now'), connect,
          h('button', { class: 'btn danger', onclick: async () => { if (!(await confirmBox('Disconnect Zoho?', 'The CRM stops getting new mail and can\'t send. Emails already in the CRM stay.', 'Disconnect'))) return; await mailFn('disconnect'); route(); } }, 'Disconnect')))
      : h('div', {}, h('p', { style: 'margin-top:0' }, 'Connect your Zoho mailbox to read and reply to email here. Every email is linked to the matching contact or applicant automatically.'), connect))),
    h('div', { class: 'card' }, h('div', { class: 'bd dim', style: 'font-size:13px' }, 'Everyone on the team can read the shared inbox. Attachments stay in Zoho for now.')));
}

/* ---------------- automation: sequences + workflows ---------------- */
const SEQ_OBJ = [['lead', 'Leads'], ['applicant', 'Applicants'], ['contact', 'Contacts']];
const WF_OBJ = [['lead', 'Leads'], ['applicant', 'Applicants'], ['contact', 'Contacts'], ['company', 'Companies'], ['placement', 'Placements'], ['job', 'Jobs']];
const PLACEHOLDERS = ['first_name', 'last_name', 'full_name', 'company', 'role', 'sender_name'];
const TZS = ['Europe/London', 'America/New_York', 'America/Chicago', 'America/Los_Angeles', 'America/Toronto', 'America/Vancouver', 'Australia/Sydney', 'Australia/Perth', 'Asia/Manila'];
const ENR_STATUS = { active: ['Active', ''], paused: ['Paused', 'grey'], finished: ['Finished', 'grey'], stopped: ['Stopped', 'peach'] };
const RUN_STATUS = { running: ['Running', 'peach'], done: ['Done', ''], failed: ['Failed', 'peach'], stopped: ['Stopped', 'grey'] };
const sel = (opts, value, attrs = {}) => { const s = h('select', attrs, opts.map(([v, l]) => h('option', { value: v }, l))); if (value != null) s.value = value; return s; };
const fieldOptions = (obj) => [...(OBJ[obj]?.core || []).filter((d) => d.type !== 'ref' || d.key === 'company_id').map((d) => [d.key, d.label]),
  ...(OBJ[obj]?.board ? [['stage_id', 'Stage']] : []), ...customFields(obj).map((f) => ['props.' + f.key, f.label])];
const stageOptions = (obj) => pipelinesOf(obj).flatMap((p) => stagesOf(p.id).map((s) => [s.id, (pipelinesOf(obj).length > 1 ? p.name + ' · ' : '') + s.name]));
let lastFocus = null;
function phBar() {
  return h('div', { class: 'phbar' }, h('span', { class: 'dim' }, 'Insert:'), PLACEHOLDERS.map((p) => h('button', { type: 'button', class: 'chip', onmousedown: (e) => {
    e.preventDefault(); const t = lastFocus; if (!t) return toast('Click into a subject or message first');
    const s = t.selectionStart ?? t.value.length; t.value = t.value.slice(0, s) + '{' + p + '}' + t.value.slice(t.selectionEnd ?? s); t.focus(); t.selectionStart = t.selectionEnd = s + p.length + 2; t.dispatchEvent(new Event('input'));
  } }, '{' + p + '}')));
}
const track = (el) => { el.addEventListener('focus', () => (lastFocus = el)); return el; };

async function viewAutomation(tab, id) {
  if (tab === 'sequence' && id) return seqEditor(id);
  if (tab === 'workflow' && id) return wfEditor(id);
  const tabs = h('div', { class: 'tabs' }, [['sequences', 'Sequences'], ['workflows', 'Workflows']].map(([k, l]) => h('a', { href: '#/automation/' + k, class: (tab || 'sequences') === k ? 'on' : '' }, l)));
  if (tab === 'workflows') {
    const [wfs, runs] = await Promise.all([q(sb.from('crm_workflows').select('*').order('created_at')), q(sb.from('crm_workflow_runs').select('workflow_id,status').gte('created_at', new Date(Date.now() - 30 * 864e5).toISOString()))]);
    return h('div', {}, h('div', { class: 'top' }, h('h1', {}, 'Automation'), isAdmin() ? h('button', { class: 'btn pri', onclick: () => (location.hash = '#/automation/workflow/new') }, '+ New workflow') : null), tabs,
      h('p', { class: 'subtle', style: 'margin-top:0' }, 'Workflows do things for you when something happens: a new enquiry, a stage change, a reply, an overdue invoice. They run within 5 minutes.'),
      wfs.length ? h('div', { class: 'card' }, h('table', { class: 'tbl' }, h('thead', {}, h('tr', {}, h('th', {}, 'Workflow'), h('th', {}, 'Records'), h('th', {}, 'When'), h('th', {}, 'Runs (30 days)'), h('th', {}, 'Status'))),
        h('tbody', {}, wfs.map((w) => h('tr', { class: 'rw', onclick: () => (location.hash = '#/automation/workflow/' + w.id) }, h('td', {}, h('b', {}, w.name)), h('td', {}, OBJ[w.object]?.many || w.object),
          h('td', { class: 'dim' }, triggerLabel(w)), h('td', {}, runs.filter((r) => r.workflow_id === w.id).length), h('td', {}, h('span', { class: 'chip ' + (w.active ? '' : 'grey') }, w.active ? 'On' : 'Off')))))))
        : h('div', { class: 'card' }, h('div', { class: 'empty' }, 'No workflows yet. ', isAdmin() ? h('a', { href: '#/automation/workflow/new' }, 'Create your first one') : '')));
  }
  const [seqs, steps, enr] = await Promise.all([q(sb.from('crm_sequences').select('*').order('created_at')), q(sb.from('crm_sequence_steps').select('sequence_id')), q(sb.from('crm_enrollments').select('sequence_id,status'))]);
  return h('div', {}, h('div', { class: 'top' }, h('h1', {}, 'Automation'), h('button', { class: 'btn pri', onclick: () => (location.hash = '#/automation/sequence/new') }, '+ New sequence')), tabs,
    h('p', { class: 'subtle', style: 'margin-top:0' }, 'Sequences send a series of emails and create follow-up tasks, spaced out over days, until the person replies.'),
    seqs.length ? h('div', { class: 'card' }, h('table', { class: 'tbl' }, h('thead', {}, h('tr', {}, h('th', {}, 'Sequence'), h('th', {}, 'For'), h('th', {}, 'Steps'), h('th', {}, 'Active'), h('th', {}, 'Finished'), h('th', {}, 'Status'))),
      h('tbody', {}, seqs.map((s) => { const e = enr.filter((x) => x.sequence_id === s.id); return h('tr', { class: 'rw', onclick: () => (location.hash = '#/automation/sequence/' + s.id) },
        h('td', {}, h('b', {}, s.name), h('div', { class: 'dim', style: 'font-size:12px' }, 'From ' + (s.from_email || 'your main address'))), h('td', {}, OBJ[s.object].many), h('td', {}, steps.filter((x) => x.sequence_id === s.id).length),
        h('td', {}, e.filter((x) => x.status === 'active').length), h('td', {}, e.filter((x) => ['finished', 'stopped'].includes(x.status)).length),
        h('td', {}, h('span', { class: 'chip ' + (s.active ? '' : 'grey') }, s.active ? 'On' : 'Paused'))); }))))
      : h('div', { class: 'card' }, h('div', { class: 'empty' }, 'No sequences yet. ', h('a', { href: '#/automation/sequence/new' }, 'Create your first one'))));
}

/* ---- sequence editor ---- */
/* ---- tree helpers for branches ---- */
function findIn(list, node) { for (let i = 0; i < list.length; i++) { if (list[i] === node) return [list, i]; for (const arm of ['yes', 'no']) { if (Array.isArray(list[i][arm])) { const r = findIn(list[i][arm], node); if (r) return r; } } } return null; }
function insertAt(list, i, item) { if (item.type === 'branch' || item.kind === 'branch') { item.yes = list.splice(i); item.no = item.no || []; } list.splice(i, 0, item); }
function walk(list, fn, depth = 0) { for (const n of list) { fn(n, depth); if (Array.isArray(n.yes)) walk(n.yes, fn, depth + 1); if (Array.isArray(n.no)) walk(n.no, fn, depth + 1); } }
const isBranch = (n) => n && (n.type === 'branch' || n.kind === 'branch');
// renders a list of steps with + links, recursing into branches (which end the list and split into Yes / No)
function flowList(list, o, ctx = {}) {
  const out = [];
  list.forEach((n, i) => {
    out.push(o.link(list, i, n, ctx));
    const nctx = o.advance ? o.advance(n, ctx) : ctx;
    out.push(o.node(n, list, i, nctx));
    if (isBranch(n)) {
      n.yes = n.yes || []; n.no = n.no || [];
      out.push(h('div', { class: 'fsplit' }, ['yes', 'no'].map((arm) => h('div', { class: 'farm ' + arm },
        h('div', { class: 'farmhd' }, h('span', { class: 'chip ' + (arm === 'yes' ? '' : 'grey') }, arm === 'yes' ? 'Yes' : 'No')),
        ...flowList(n[arm], o, nctx)))));
    }
    ctx = nctx;
  });
  if (!list.length || !isBranch(list[list.length - 1])) out.push(o.link(list, list.length, null, ctx), flowEnd(o.endLabel || 'End'));
  return out;
}

/* ---- visual flow building blocks ---- */
const FLOW_ICON = {
  trigger: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  start: '<circle cx="12" cy="12" r="8"/><path d="M10 8l6 4-6 4z"/>',
  end: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  send_email: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  email: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  create_task: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M8 12l3 3 5-5"/>',
  task: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
  linkedin: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 0 1 4 0v4M12 10v7"/>',
  enroll: '<path d="M4 6h10M4 12h16M4 18h7"/><path d="M17 15l3 3-3 3"/>',
  unenroll: '<path d="M4 6h10M4 12h16M4 18h7"/><path d="M16 16l5 5M21 16l-5 5"/>',
  set_stage: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  set_property: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  set_owner: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  notify: '<path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/>',
  add_note: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
  delay: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  if: '<path d="M6 3v6a6 6 0 0 0 6 6h6"/><path d="M15 12l3 3-3 3"/><circle cx="6" cy="3" r="1"/>',
  branch: '<circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="19" r="2"/><path d="M6 7v10M6 12c0 3 4 4 12 5"/>',
};
const FLOW_TONE = { trigger: 'tone-sun', start: 'tone-sun', send_email: 'tone-teal', email: 'tone-teal', notify: 'tone-teal', create_task: 'tone-peach', task: 'tone-peach', linkedin: 'tone-blue',
  enroll: 'tone-violet', unenroll: 'tone-violet', set_stage: 'tone-green', set_property: 'tone-green', set_owner: 'tone-green', add_note: 'tone-grey', delay: 'tone-grey', if: 'tone-amber', branch: 'tone-amber', end: 'tone-grey' };
const flowIco = (k) => svg(FLOW_ICON[k] || FLOW_ICON.add_note);
function flowNode({ kind, kicker, title, sub, on, onclick, onDelete, warn }) {
  return h('div', { class: 'fnode ' + (FLOW_TONE[kind] || '') + (on ? ' on' : '') + (warn ? ' warn' : ''), tabindex: onclick ? '0' : null, role: onclick ? 'button' : null,
    onclick, onkeydown: (e) => { if (onclick && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onclick(); } } },
    h('span', { class: 'fic' }, flowIco(kind)),
    h('div', { class: 'ftx' }, h('div', { class: 'fk' }, kicker), h('div', { class: 'ft' }, title || '—'), sub ? h('div', { class: 'fs' }, sub) : null),
    onDelete ? h('button', { class: 'icon-btn fdel', 'aria-label': 'Delete step', onclick: (e) => { e.stopPropagation(); onDelete(); } }, ico('trash')) : null);
}
function flowLink({ label, onAdd, menu, onLabel }) {
  const wrap = h('div', { class: 'flink' }, h('span', { class: 'fline' }));
  if (label) wrap.append(h('button', { class: 'fwait', onclick: onLabel }, flowIco('delay'), label));
  if (onAdd || menu) {
    const btn = h('button', { class: 'fadd', 'aria-label': 'Add a step here' }, '+');
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      document.querySelectorAll('.fmenu').forEach((m) => m.remove());
      if (!menu) return onAdd();
      const m = h('div', { class: 'fmenu' }, menu.map(([k, l]) => h('button', { onclick: (ev) => { ev.stopPropagation(); m.remove(); onAdd(k); } }, h('span', { class: 'fic sm ' + (FLOW_TONE[k] || '') }, flowIco(k)), l)));
      wrap.append(m);
      setTimeout(() => document.addEventListener('click', () => m.remove(), { once: true }));
    });
    wrap.append(btn);
  }
  wrap.append(h('span', { class: 'fline' }));
  return wrap;
}
const flowEnd = (t = 'End') => h('div', { class: 'fend' }, t);
function panelTabs(tabs, cur, set) {
  return h('div', { class: 'ptabs' }, tabs.filter(Boolean).map(([k, l]) => h('button', { class: cur === k ? 'on' : '', onclick: () => set(k) }, l)));
}
const toggle = (checked, label, onchange) => { const i = h('input', { type: 'checkbox', checked, onchange }); return { el: h('label', { class: 'switch' }, i, h('span', { class: 'sw' }), h('span', {}, label)), input: i }; };

/* ---- sequence editor (visual) ---- */
function seqTree(rows) {
  const nodes = rows.map((r) => ({ ...r, conditions: r.conditions || [], ...(r.kind === 'branch' ? { yes: [], no: [] } : {}) }));
  const byId = new Map(nodes.map((n) => [n.id, n])); const root = [];
  for (const n of nodes.sort((a, b) => a.position - b.position)) { const p = n.parent_id && byId.get(n.parent_id); if (p && p.yes && (n.arm === 'yes' || n.arm === 'no')) p[n.arm].push(n); else root.push(n); }
  return root;
}
async function seqEditor(id) {
  const isNew = id === 'new';
  const st = MAIL.status || (await loadMailStatus());
  const seq = isNew ? { name: '', object: 'lead', from_email: st?.send_as?.[0]?.email || null, active: true, settings: {} } : await q(sb.from('crm_sequences').select('*').eq('id', id).single());
  const steps = isNew ? [{ kind: 'email', delay_days: 0, subject: 'Your {role} hires', body: 'Hi {first_name},\n\n', same_thread: true }, { kind: 'email', delay_days: 3, subject: '', body: 'Hi {first_name},\n\nJust following up on my last email.\n\n', same_thread: true }, { kind: 'task', delay_days: 2, subject: 'Call {full_name}', body: '' }]
    : seqTree(await q(sb.from('crm_sequence_steps').select('*').eq('sequence_id', id).order('position')));
  const removed = [];
  const S0 = { stop_on_reply: true, stop_stage_ids: [], weekdays_only: true, start_hour: 9, end_hour: 17, timezone: 'Europe/London', use_recipient_tz: true, ...(seq.settings || {}) };
  const enrolled = isNew ? [] : await q(sb.from('crm_enrollments').select('*').eq('sequence_id', id).order('created_at', { ascending: false }).limit(200));
  const titles = new Map(); await Promise.all(enrolled.map(async (e) => titles.set(e.id, await fetchTitle(e.entity_type, e.entity_id).catch(() => ''))));
  const limit = Number(SETTINGS_CACHE.data?.seq_daily_limit) || 30;
  let selected = steps[0] || null, tab = 'step';

  // settings controls (persist across redraws)
  const name = h('input', { type: 'text', class: 'ttl-input', value: seq.name, placeholder: 'Name this sequence' });
  const obj = sel(SEQ_OBJ, seq.object, { style: 'width:auto' });
  const fromOpts = (st?.send_as || []).map((a) => [a.email, a.email]);
  if (seq.from_email && !fromOpts.some((o) => o[0] === seq.from_email)) fromOpts.push([seq.from_email, seq.from_email + ' (not connected)']);
  const from = sel(fromOpts.length ? fromOpts : [['', 'Connect Zoho first']], seq.from_email || '');
  const active = toggle(seq.active, 'On');
  const onReply = h('input', { type: 'checkbox', checked: S0.stop_on_reply !== false });
  const onMeeting = h('input', { type: 'checkbox', checked: !!S0.stop_on_meeting });
  const weekdays = h('input', { type: 'checkbox', checked: S0.weekdays_only !== false });
  const hours = Array.from({ length: 25 }, (_, i) => [String(i), String(i).padStart(2, '0') + ':00']);
  const startH = sel(hours.slice(0, 24), String(S0.start_hour), { style: 'width:auto' }), endH = sel(hours.slice(1), String(S0.end_hour), { style: 'width:auto' });
  const tz = sel(TZS.map((t) => [t, t.replace('_', ' ')]), S0.timezone);
  const useRecTz = h('input', { type: 'checkbox', checked: S0.use_recipient_tz !== false });
  const stopStages = h('div', { class: 'checks' });
  const drawStops = () => stopStages.replaceChildren(...stageOptions(obj.value).map(([v, l]) => h('label', {}, h('input', { type: 'checkbox', value: v, checked: (S0.stop_stage_ids || []).includes(v) }), l)));
  obj.addEventListener('change', drawStops); drawStops();
  const settingsPanel = h('div', { class: 'stack', style: 'gap:14px' },
    h('label', { class: 'f' }, h('span', {}, 'For'), obj), h('label', { class: 'f' }, h('span', {}, 'Send from'), from),
    h('div', {}, h('div', { class: 'plabel' }, 'Stop the sequence when'), h('div', { class: 'stack', style: 'gap:6px' },
      h('label', { class: 'chk' }, onReply, 'They reply to any email'), h('label', { class: 'chk' }, onMeeting, 'A meeting is logged on their record'),
      h('div', { class: 'dim', style: 'font-size:12.5px' }, 'Their record moves to one of these stages:'), stopStages)),
    h('div', {}, h('div', { class: 'plabel' }, 'When to send emails'), h('div', { class: 'stack', style: 'gap:6px' },
      h('div', { style: 'display:flex;gap:8px;align-items:center' }, 'Between', startH, 'and', endH),
      h('label', { class: 'chk' }, weekdays, 'Weekdays only'), h('label', { class: 'chk' }, useRecTz, 'Use their time zone (from their country)'),
      h('label', { class: 'f' }, h('span', {}, 'Otherwise use'), tz),
      h('p', { class: 'dim', style: 'margin:0;font-size:12.5px' }, `Each mailbox sends at most ${limit} automated emails a day. `, isAdmin() ? h('a', { href: '#', onclick: async (e) => { e.preventDefault(); const v = prompt('Daily limit per mailbox', String(limit)); if (!v || !(Number(v) > 0)) return; await q(sb.from('crm_settings').update({ data: { ...SETTINGS_CACHE.data, seq_daily_limit: Number(v) } }).eq('id', 1)); SETTINGS_CACHE.data = null; await loadSettingsCache(); route(); } }, 'Change') : null))));
  const peoplePanel = h('div', {}, enrolled.length ? h('div', { class: 'assoc' }, enrolled.map((e) => h('div', { class: 'enr' },
    h('a', { href: recUrl(e.entity_type, e.entity_id) }, titles.get(e.id) || OBJ[e.entity_type].one), chipFor(ENR_STATUS, e.status),
    h('span', { class: 'dim', style: 'font-size:12px;width:100%' }, e.status === 'active' ? `${e.step_index} step${e.step_index === 1 ? '' : 's'} done · next ${fmtDT(e.next_at)}` : e.stop_reason || (e.finished_at ? 'Finished ' + fmtDate(e.finished_at) : '')),
    e.last_error ? h('span', { style: 'color:var(--red);font-size:12px' }, e.last_error) : null,
    ['active', 'paused'].includes(e.status) ? h('span', { style: 'display:flex;gap:4px' },
      h('button', { class: 'btn sm ghost', onclick: async () => { await q(sb.from('crm_enrollments').update({ status: e.status === 'active' ? 'paused' : 'active', next_at: new Date().toISOString() }).eq('id', e.id)); route(); } }, e.status === 'active' ? 'Pause' : 'Resume'),
      h('button', { class: 'btn sm ghost', onclick: async () => { await q(sb.from('crm_enrollments').update({ status: 'stopped', stop_reason: 'Removed by ' + (S.me.name || S.me.email), finished_at: new Date().toISOString() }).eq('id', e.id)); route(); } }, 'Remove')) : null)))
    : h('p', { class: 'dim', style: 'margin:0' }, isNew ? 'Save the sequence first.' : 'Nobody yet. Enrol people from their record, or tick them in a list and choose "Enrol in sequence".'));

  const canvas = h('div', { class: 'flow' }), panel = h('div', { class: 'fpanel' });
  const KIND_L = { email: 'Email', task: 'Task', linkedin: 'LinkedIn', branch: 'Branch' };
  const stepTitle = (s, i) => s.kind === 'email' ? (s.subject?.trim() || (i ? 'Reply in the same thread' : 'No subject yet')) : s.subject || (s.kind === 'linkedin' ? 'Connect on LinkedIn' : 'Follow up');
  const newStep = (kind, first) => kind === 'email' ? { kind, delay_days: first ? 0 : 3, subject: '', body: 'Hi {first_name},\n\n', same_thread: true }
    : kind === 'branch' ? { kind, delay_days: 2, subject: 'Did they reply?', conditions: [{ field: '_replied', op: 'is', value: 'yes' }], yes: [], no: [] }
    : { kind, delay_days: 1, subject: kind === 'linkedin' ? 'Connect with {full_name}' : 'Call {full_name}', body: '' };
  const addStep = (list, at, kind) => { const st0 = newStep(kind, list === steps && at === 0); insertAt(list, at, st0); selected = st0; tab = 'step'; draw(); };
  const addMenu = [['email', 'Email'], ['task', 'Task (call, follow-up)'], ['linkedin', 'LinkedIn reminder'], ['branch', 'If/then branch (Yes / No)']];
  const condTextS = (c) => c.field === '_replied' ? (c.value === 'no' ? 'they have not replied' : 'they replied') : `${fieldOptions(obj.value).find((x) => x[0] === c.field)?.[1] || c.field} ${OPS.find((o) => o[0] === c.op)?.[1] || c.op} ${['empty', 'not_empty'].includes(c.op) ? '' : stageById(c.value)?.name || c.value || ''}`;
  function delStep(x) {
    const f = findIn(steps, x); if (!f) return; const [list, i] = f;
    const drop = (n) => { if (n.id) removed.push(n.id); };
    if (isBranch(x)) { walk(x.no || [], drop); drop(x); list.splice(i, 1, ...(x.yes || [])); (x.yes || []).forEach((n) => (n._moved = true)); }
    else { drop(x); list.splice(i, 1); }
    selected = null; draw();
  }
  function drawCanvas() {
    let n = 0; const num = new Map(); walk(steps, (x) => num.set(x, ++n));
    const start = flowNode({ kind: 'start', kicker: 'Start', title: `Enrolled in this sequence`, sub: `${OBJ[obj.value].many} · stops when ${[onReply.checked && 'they reply', onMeeting.checked && 'a meeting is logged', stopStages.querySelector('input:checked') && 'a stop stage is reached'].filter(Boolean).join(', ') || 'all steps are done'}`, on: tab === 'settings', onclick: () => { tab = 'settings'; draw(); } });
    const body = flowList(steps, {
      endLabel: 'Sequence ends',
      advance: (x, ctx) => ({ day: (ctx.day || 0) + Number(x.delay_days || 0), first: false }),
      link: (list, i, x) => { const wait = x ? Number(x.delay_days || 0) : 0;
        return flowLink({ label: x ? (wait ? `Wait ${wait} day${wait === 1 ? '' : 's'}` : 'Right away') : null, onLabel: () => { selected = x; tab = 'step'; draw(); }, menu: addMenu, onAdd: (k) => addStep(list, i, k) }); },
      node: (x, list, i, ctx) => isBranch(x)
        ? flowNode({ kind: 'branch', kicker: `${num.get(x)}. If/then branch · day ${ctx.day}`, title: x.subject || 'Branch', sub: (x.conditions || []).length ? 'Yes if ' + x.conditions.map(condTextS).join(' and ') : 'Add conditions',
          on: tab === 'step' && selected === x, onclick: () => { selected = x; tab = 'step'; draw(); }, onDelete: () => delStep(x) })
        : flowNode({ kind: x.kind, kicker: `${num.get(x)}. ${KIND_L[x.kind]} · day ${ctx.day}`, title: stepTitle(x, list === steps && i === 0 ? 0 : 1), sub: x.kind === 'email' ? (x.body || '').replace(/\s+/g, ' ').slice(0, 90) : x.body ? x.body.slice(0, 90) : 'Creates a task for the record owner',
          on: tab === 'step' && selected === x, warn: x.kind === 'email' && list === steps && i === 0 && !x.subject?.trim(), onclick: () => { selected = x; tab = 'step'; draw(); }, onDelete: () => delStep(x) }),
    }, { day: 0 });
    canvas.replaceChildren(start, ...body);
  }
  const render0 = (t) => t;
  function drawPanel() {
    const s = selected && findIn(steps, selected) ? selected : null;
    const first = s && steps[0] === s;
    let body;
    if (tab === 'settings') body = settingsPanel;
    else if (tab === 'people') body = peoplePanel;
    else if (!s) body = h('p', { class: 'dim' }, 'Click a step to edit it, or add one with a + button.');
    else if (isBranch(s)) {
      s.conditions = s.conditions || [];
      body = h('div', { class: 'stack', style: 'gap:12px' }, h('div', { class: 'plabel' }, 'If/then branch'),
        h('label', { class: 'f' }, h('span', {}, 'Name'), h('input', { type: 'text', value: s.subject || '', placeholder: 'e.g. Did they reply?', oninput: (e) => { s.subject = e.target.value; drawCanvas(); } })),
        h('div', { style: 'display:flex;gap:8px;align-items:center;font-size:13.5px' }, 'Wait', h('input', { type: 'number', min: '0', step: '1', value: s.delay_days ?? 0, style: 'width:80px', oninput: (e) => { s.delay_days = Number(e.target.value) || 0; drawCanvas(); } }), 'days, then check'),
        h('div', {}, h('div', { class: 'plabel' }, 'Go down Yes if all of these are true'), condRows(obj.value, s.conditions, drawCanvas, { replied: true })),
        h('p', { class: 'dim', style: 'margin:0;font-size:12.5px' }, 'Otherwise it goes down No. To branch on replies, turn off "They reply to any email" in Settings, or the sequence stops before it gets here.'));
    } else {
      const kind = h('div', { class: 'seg' }, ['email', 'task', 'linkedin'].map((k) => h('button', { class: s.kind === k ? 'on' : '', onclick: () => { s.kind = k; draw(); } }, KIND_L[k])));
      const delay = h('input', { type: 'number', min: '0', step: '1', value: s.delay_days ?? 0, style: 'width:80px', oninput: (e) => { s.delay_days = Number(e.target.value) || 0; drawCanvas(); } });
      const subj = track(h('input', { type: 'text', value: s.subject || '', placeholder: s.kind === 'email' ? (!first ? 'Leave empty to reply in the same thread' : 'Subject') : 'e.g. Call {full_name}', oninput: (e) => { s.subject = e.target.value; drawCanvas(); } }));
      const bodyEl = track(h('textarea', { style: 'min-height:' + (s.kind === 'email' ? 220 : 90) + 'px', placeholder: s.kind === 'email' ? 'Message' : 'Notes (optional)', oninput: (e) => { s.body = e.target.value; drawCanvas(); } })); bodyEl.value = s.body || '';
      body = h('div', { class: 'stack', style: 'gap:12px' }, h('div', { class: 'plabel' }, KIND_L[s.kind] + ' step'), kind,
        h('div', { style: 'display:flex;gap:8px;align-items:center;font-size:13.5px' }, 'Wait', delay, first ? 'days after enrolling' : 'days after the previous step'),
        h('label', { class: 'f' }, h('span', {}, s.kind === 'email' ? 'Subject' : 'Task title'), subj),
        h('label', { class: 'f' }, h('span', {}, s.kind === 'email' ? 'Message' : 'Notes'), bodyEl), phBar(),
        s.kind !== 'email' ? h('p', { class: 'dim', style: 'margin:0;font-size:12.5px' }, 'Creates a task due that day for the record owner.') : null);
    }
    panel.replaceChildren(panelTabs([['step', 'Step'], ['settings', 'Settings'], !isNew && ['people', `People (${enrolled.filter((e) => e.status === 'active').length})`]], tab, (k) => { tab = k; draw(); }), h('div', { class: 'pbody' }, body));
  }
  function draw() { drawCanvas(); drawPanel(); }
  [onReply, onMeeting].forEach((c) => c.addEventListener('change', drawCanvas)); obj.addEventListener('change', drawCanvas); stopStages.addEventListener('change', drawCanvas);
  draw();
  async function save() {
    if (!name.value.trim()) { name.focus(); return toast('Give the sequence a name', 'err'); }
    if (!steps.length) return toast('Add at least one step', 'err');
    if (steps[0].kind === 'email' && !steps[0].subject?.trim()) { selected = steps[0]; tab = 'step'; draw(); return toast('The first email needs a subject', 'err'); }
    const settings = { stop_on_reply: onReply.checked, stop_on_meeting: onMeeting.checked, stop_stage_ids: [...stopStages.querySelectorAll('input:checked')].map((i) => i.value),
      weekdays_only: weekdays.checked, start_hour: Number(startH.value), end_hour: Number(endH.value), timezone: tz.value, use_recipient_tz: useRecTz.checked };
    if (settings.end_hour <= settings.start_hour) { tab = 'settings'; draw(); return toast('The sending window must end after it starts', 'err'); }
    const row = { name: name.value.trim(), object: obj.value, from_email: from.value || null, active: active.input.checked, settings };
    const saved = isNew ? await q(sb.from('crm_sequences').insert({ ...row, created_by: S.me.id }).select().single()) : await q(sb.from('crm_sequences').update(row).eq('id', id).select().single());
    async function saveList(list, parent, arm) {
      for (const [i, s] of list.entries()) {
        const r = { sequence_id: saved.id, position: i, kind: s.kind, delay_days: Number(s.delay_days) || 0, subject: s.subject || null, body: s.body || null, same_thread: s.same_thread !== false,
          parent_id: parent || null, arm: arm || null, conditions: s.conditions || [] };
        if (s.id) await q(sb.from('crm_sequence_steps').update(r).eq('id', s.id)); else s.id = (await q(sb.from('crm_sequence_steps').insert(r).select('id').single())).id;
        if (isBranch(s)) { await saveList(s.yes || [], s.id, 'yes'); await saveList(s.no || [], s.id, 'no'); }
      }
    }
    await saveList(steps, null, null);
    if (removed.length) await q(sb.from('crm_sequence_steps').delete().in('id', removed));
    removed.length = 0; toast('Saved');
    if (isNew) location.hash = '#/automation/sequence/' + saved.id; else route();
  }
  return h('div', { class: 'flowpage' }, h('div', { class: 'crumbs' }, h('a', { href: '#/automation/sequences' }, '← Sequences')),
    h('div', { class: 'top' }, name, active.el,
      !isNew ? h('button', { class: 'btn danger', onclick: async () => { if (!(await confirmBox('Delete this sequence?', 'Everyone in it stops getting its emails. This can\'t be undone.'))) return; await q(sb.from('crm_sequences').delete().eq('id', id)); location.hash = '#/automation/sequences'; } }, 'Delete') : null,
      h('button', { class: 'btn pri', onclick: save }, 'Save')),
    h('div', { class: 'flowgrid' }, h('div', { class: 'flowwrap' }, canvas), panel));
}
const SETTINGS_CACHE = { data: null };
async function loadSettingsCache() { if (!SETTINGS_CACHE.data) { const r = await sb.from('crm_settings').select('data').eq('id', 1).maybeSingle(); SETTINGS_CACHE.data = r.data?.data || {}; } return SETTINGS_CACHE.data; }

async function enrolModal(items) { // items: [{type,id,email,title}]
  const type = items[0].type;
  const seqs = (await q(sb.from('crm_sequences').select('id,name,object,active').eq('object', type).order('name')));
  if (!seqs.length) { toast(`Create a sequence for ${OBJ[type].many.toLowerCase()} first (Automation → Sequences)`, 'err'); return false; }
  const s = sel(seqs.map((x) => [x.id, x.name + (x.active ? '' : ' (paused)')]));
  const noEmail = items.filter((i) => !i.email);
  return modal(items.length > 1 ? `Enrol ${items.length} ${OBJ[type].many.toLowerCase()}` : 'Enrol in a sequence', [h('label', { class: 'f full' }, h('span', {}, 'Sequence'), s),
    noEmail.length ? h('p', { class: 'full dim', style: 'margin:0' }, `${noEmail.length} without an email address will only get task steps.`) : null,
    h('p', { class: 'full dim', style: 'margin:0;font-size:12.5px' }, 'The first step goes out within 5 minutes (inside the sending hours).')],
  [{ label: 'Cancel', value: false }, { label: 'Enrol', cls: 'pri', run: async () => {
    const first = await q(sb.from('crm_sequence_steps').select('delay_days').eq('sequence_id', s.value).is('parent_id', null).order('position').limit(1));
    const next = new Date(Date.now() + Number(first[0]?.delay_days || 0) * 864e5).toISOString();
    let ok = 0, dup = 0;
    for (const it of items) {
      const { error } = await sb.from('crm_enrollments').insert({ sequence_id: s.value, entity_type: it.type, entity_id: it.id, email: it.email || null, next_at: next, enrolled_by: S.me.id });
      if (error) { if (error.code === '23505') dup++; else { toast(error.message, 'err'); return false; } }
      else { ok++; await sb.from('crm_activities').insert({ entity_type: it.type, entity_id: it.id, type: 'sequence', body: `Enrolled in sequence "${seqs.find((x) => x.id === s.value).name}"`, created_by: S.me.id }); }
    }
    toast(`Enrolled ${ok}` + (dup ? `, ${dup} already in it` : '')); return true;
  } }]);
}
async function recEmailFor(obj, r) { return (await recordEmails(obj, r))[0] || null; }
async function sequencesCard(obj, r) {
  if (!['lead', 'applicant', 'contact'].includes(obj)) return null;
  const [enr, wfs] = await Promise.all([q(sb.from('crm_enrollments').select('*,sequence:crm_sequences(name)').eq('entity_type', obj).eq('entity_id', r.id).order('created_at', { ascending: false }).limit(20)),
    q(sb.from('crm_workflows').select('id,name').eq('object', obj).eq('active', true).filter('trigger->>type', 'eq', 'manual'))]);
  const run = wfs.length ? sel([['', 'Run a workflow…'], ...wfs.map((w) => [w.id, w.name])], '', { style: 'width:auto', onchange: async (e) => { if (!e.target.value) return; await q(sb.rpc('crm_run_workflow', { p_workflow: e.target.value, p_entity_type: obj, p_entity: r.id })); toast('Queued. It runs within 5 minutes.'); e.target.value = ''; } }) : null;
  return h('div', { class: 'card' }, h('div', { class: 'hd' }, h('h3', {}, 'Sequences'), run,
    h('button', { class: 'btn sm', onclick: async () => { if (await enrolModal([{ type: obj, id: r.id, email: await recEmailFor(obj, r), title: OBJ[obj].title(r) }])) route(); } }, 'Enrol')),
    h('div', { class: 'bd' }, enr.length ? h('div', { class: 'assoc' }, enr.map((e) => h('div', { class: 'enr' }, h('a', { href: '#/automation/sequence/' + e.sequence_id }, e.sequence?.name || 'Sequence'), chipFor(ENR_STATUS, e.status),
      h('span', { class: 'dim', style: 'font-size:12px' }, e.status === 'active' ? 'Next step ' + fmtDT(e.next_at) : e.stop_reason || ''),
      ['active', 'paused'].includes(e.status) ? h('button', { class: 'btn sm ghost', style: 'margin-left:auto', onclick: async () => { await q(sb.from('crm_enrollments').update({ status: 'stopped', stop_reason: 'Removed by ' + (S.me.name || S.me.email), finished_at: new Date().toISOString() }).eq('id', e.id)); route(); } }, 'Remove') : null)))
      : h('span', { class: 'dim' }, 'Not in any sequence.')));
}

/* ---- workflow editor ---- */
const TRIGGERS = [
  ['created', 'A record is created', null], ['stage', 'The stage changes', ['lead', 'applicant', 'placement']], ['property', 'A property changes', null],
  ['form', 'A website form is submitted', ['lead', 'applicant', 'contact']], ['email_in', 'They send us an email', ['lead', 'applicant', 'contact']], ['email_out', 'We send them an email', ['lead', 'applicant', 'contact']],
  ['task_done', 'A task on the record is completed', null], ['timesheet_approved', 'A client approves a timesheet', ['placement']], ['invoice_overdue', 'A client invoice becomes overdue', ['company']],
  ['manual', 'I run it by hand from the record', null]];
const ACTIONS = [['send_email', 'Send an email'], ['create_task', 'Create a task'], ['enroll', 'Enrol in a sequence'], ['unenroll', 'Remove from sequences'], ['set_stage', 'Move to a stage'],
  ['set_property', 'Set a property'], ['set_owner', 'Change the owner'], ['notify', 'Notify a teammate by email'], ['add_note', 'Add a note'], ['delay', 'Wait'], ['branch', 'If/then branch (Yes / No)'], ['if', 'Continue only if…']];
const OPS = [['is', 'is'], ['is_not', 'is not'], ['contains', 'contains'], ['not_contains', 'does not contain'], ['empty', 'is empty'], ['not_empty', 'is not empty'], ['gt', 'is more than'], ['lt', 'is less than']];
function triggerLabel(w) {
  const t = w.trigger || {}; const base = TRIGGERS.find((x) => x[0] === t.type)?.[1] || t.type;
  if (t.type === 'stage' && t.stage_id) return 'Moves to ' + (stageById(t.stage_id)?.name || 'a stage');
  if (t.type === 'property' && t.field) return (fieldOptions(w.object).find((f) => f[0] === t.field)?.[1] || t.field) + ' changes' + (t.value ? ' to ' + t.value : '');
  if (t.type === 'form' && t.form) return t.form + ' form';
  return base;
}
function condRows(obj, conds, onChange = () => {}, opts = {}) {
  const wrap = h('div', { class: 'stack', style: 'gap:6px' });
  let draw = () => wrap.replaceChildren(...conds.map((c, i) => {
    const fopts = [...fieldOptions(obj), ...(opts.replied ? [['_replied', 'Has emailed us']] : [])];
    const f = sel(fopts, c.field || fopts[0]?.[0], { onchange: (e) => { c.field = e.target.value; if (c.field === '_replied') { c.op = 'is'; c.value = 'yes'; } draw(); } }); c.field = f.value;
    if (c.field === '_replied') { const yn = sel([['yes', 'Yes'], ['no', 'No']], c.value || 'yes', { onchange: (e) => { c.value = e.target.value; onChange(); } }); c.op = 'is'; c.value = yn.value;
      return h('div', { class: 'condrow' }, f, yn, h('button', { class: 'icon-btn', 'aria-label': 'Remove condition', onclick: () => { conds.splice(i, 1); draw(); } }, ico('x'))); }
    const op = sel(OPS, c.op || 'is', { style: 'width:auto', onchange: (e) => { c.op = e.target.value; draw(); } }); c.op = op.value;
    const stageVal = c.field === 'stage_id' ? sel([['', '—'], ...stageOptions(obj)], c.value || '', { onchange: (e) => { c.value = e.target.value; onChange(); } }) : null;
    const val = ['empty', 'not_empty'].includes(c.op) ? null : stageVal || h('input', { type: 'text', value: c.value ?? '', placeholder: 'value', oninput: (e) => { c.value = e.target.value; onChange(); } });
    return h('div', { class: 'condrow' }, f, op, val, h('button', { class: 'icon-btn', 'aria-label': 'Remove condition', onclick: () => { conds.splice(i, 1); draw(); } }, ico('x')));
  }), h('button', { class: 'btn sm ghost', style: 'align-self:flex-start', onclick: () => { conds.push({ op: 'is' }); draw(); } }, '+ Condition'));
  const draw0 = draw; draw = () => { draw0(); onChange(); };
  draw0(); return wrap;
}
async function wfEditor(id) {
  if (!isAdmin()) return h('div', { class: 'empty' }, 'Only admins can change workflows.');
  const isNew = id === 'new';
  const wf = isNew ? { name: '', object: 'lead', trigger: { type: 'created' }, conditions: [], actions: [{ type: 'create_task', title: 'Reply to {full_name}', due_days: 0, assignee: 'owner' }], re_enroll: false, active: false }
    : await q(sb.from('crm_workflows').select('*').eq('id', id).single());
  wf.conditions = wf.conditions || []; wf.actions = wf.actions || [];
  const st = MAIL.status || (await loadMailStatus());
  const [seqs, runs] = await Promise.all([q(sb.from('crm_sequences').select('id,name,object').order('name')), isNew ? [] : q(sb.from('crm_workflow_runs').select('*').eq('workflow_id', id).order('created_at', { ascending: false }).limit(30))]);
  const titles = new Map(); await Promise.all(runs.map(async (r) => titles.set(r.id, await fetchTitle(r.entity_type, r.entity_id).catch(() => ''))));
  const name = h('input', { type: 'text', class: 'ttl-input', value: wf.name, placeholder: 'Name this workflow' });
  const active = toggle(wf.active, 'On');
  const reEnroll = h('input', { type: 'checkbox', checked: wf.re_enroll });
  let selected = 'trigger', tab = 'edit';
  const canvas = h('div', { class: 'flow' }), panel = h('div', { class: 'fpanel' });
  const actLabel = (t) => ACTIONS.find((x) => x[0] === t)?.[1] || t;
  const seqName = (sid) => seqs.find((s) => s.id === sid)?.name;
  const memberLabel = (mid) => mid === 'owner' || !mid ? 'the record owner' : memberName(mid);
  function summary(a) {
    switch (a.type) {
      case 'send_email': return [a.subject || 'No subject yet', `To ${a.to === 'owner' ? 'the record owner' : 'the person on the record'} · from ${a.from || st?.send_as?.[0]?.email || ''}`];
      case 'notify': return [a.subject || 'Email a teammate', 'To ' + memberLabel(a.member_id)];
      case 'create_task': return [a.title || 'Untitled task', `For ${memberLabel(a.assignee)} · due ${Number(a.due_days) ? 'in ' + a.due_days + ' day(s)' : 'the same day'}`];
      case 'enroll': return [seqName(a.sequence_id) || 'Choose a sequence', 'Enrol in sequence'];
      case 'unenroll': return [a.sequence_id ? seqName(a.sequence_id) || 'Sequence' : 'All sequences', 'Remove from'];
      case 'set_stage': return [stageById(a.stage_id)?.name || 'Choose a stage', 'Move to stage'];
      case 'set_property': return [(fieldOptions(wf.object).find((f) => f[0] === a.field)?.[1] || 'Choose a property') + ' → ' + (a.value || '(empty)'), 'Set property'];
      case 'set_owner': return [a.member_id ? memberName(a.member_id) : 'No owner', 'Change owner to'];
      case 'add_note': return [(a.body || 'Empty note').slice(0, 60), 'Add a note'];
      case 'delay': { const d = Number(a.days || 0), hh = Number(a.hours || 0); return [d || hh ? [d && `${d} day${d === 1 ? '' : 's'}`, hh && `${hh} hour${hh === 1 ? '' : 's'}`].filter(Boolean).join(' ') : 'Set a wait time', 'Wait']; }
      case 'if': return [(a.conditions || []).length ? (a.conditions || []).map(condText).join(' and ') : 'Add conditions', 'Continue only if'];
      case 'branch': return [a.label || ((a.conditions || []).length ? 'If ' + (a.conditions || []).map(condText).join(' and ') : 'Add conditions'), 'If/then branch'];
    }
    return [actLabel(a.type), ''];
  }
  function condText(c) {
    if (c.field === '_replied') return c.value === 'no' ? 'has not emailed us' : 'has emailed us';
    const f = fieldOptions(wf.object).find((x) => x[0] === c.field)?.[1] || c.field || 'a property';
    const v = c.field === 'stage_id' ? stageById(c.value)?.name || c.value : c.value;
    return `${f} ${OPS.find((o) => o[0] === c.op)?.[1] || c.op}${['empty', 'not_empty'].includes(c.op) ? '' : ' ' + (v ?? '')}`;
  }
  const newAction = (type) => type === 'delay' ? { type, days: 1 } : type === 'if' ? { type, conditions: [{ field: fieldOptions(wf.object)[0]?.[0], op: 'is' }] } : type === 'branch' ? { type, label: '', conditions: [{ field: '_replied', op: 'is', value: 'yes' }], yes: [], no: [] } : { type };
  const insertAction = (list, at, type) => { const a = newAction(type); insertAt(list, at, a); selected = a; tab = 'edit'; draw(); };
  function drawCanvas() {
    let n = 0; const num = new Map(); walk(wf.actions, (x) => num.set(x, ++n));
    const trig = flowNode({ kind: 'trigger', kicker: 'Trigger · ' + (OBJ[wf.object]?.many || ''), title: triggerLabel(wf), sub: wf.conditions.length ? 'Only if ' + wf.conditions.map(condText).join(' and ') : (wf.re_enroll ? 'Can run again for the same record' : 'Runs once per record'),
      on: selected === 'trigger' && tab === 'edit', onclick: () => { selected = 'trigger'; tab = 'edit'; draw(); } });
    const body = flowList(wf.actions, {
      link: (list, i) => flowLink({ menu: ACTIONS, onAdd: (k) => insertAction(list, i, k) }),
      node: (a, list, i) => { const [title, kicker] = summary(a);
        return flowNode({ kind: a.type, kicker: `${num.get(a)}. ${['delay', 'if', 'branch'].includes(a.type) ? kicker : actLabel(a.type)}`, title,
          sub: a.type === 'if' ? 'Otherwise the workflow ends here' : a.type === 'branch' ? 'Yes and No each get their own steps' : ['send_email', 'create_task', 'notify'].includes(a.type) ? kicker : '',
          on: selected === a && tab === 'edit', onclick: () => { selected = a; tab = 'edit'; draw(); }, onDelete: () => { delNode(a); } }); },
    });
    canvas.replaceChildren(trig, ...body);
  }
  function delNode(a) {
    const f = findIn(wf.actions, a); if (!f) return;
    const [list, i] = f;
    if (isBranch(a) && ((a.yes || []).length || (a.no || []).length)) { confirmBox('Delete this branch?', 'The steps under Yes stay; the steps under No are deleted.', 'Delete').then((ok) => { if (!ok) return; list.splice(i, 1, ...(a.yes || [])); selected = 'trigger'; draw(); }); return; }
    list.splice(i, 1); selected = 'trigger'; draw();
  }
  // panel editors
  const lab = (l, el) => h('label', { class: 'f' }, h('span', {}, l), el);
  function triggerEditor() {
    const t = wf.trigger;
    const objSel = sel(WF_OBJ, wf.object, { onchange: (e) => { wf.object = e.target.value; draw(); } });
    const opts = TRIGGERS.filter(([, , objs]) => !objs || objs.includes(wf.object));
    if (!opts.some((o) => o[0] === t.type)) t.type = 'created';
    const typeSel = sel(opts.map(([v, l]) => [v, l]), t.type, { onchange: (e) => { wf.trigger = { type: e.target.value }; draw(); } });
    const extra = [];
    if (t.type === 'stage') extra.push(lab('To stage', sel([['', 'Any stage'], ...stageOptions(wf.object)], t.stage_id || '', { onchange: (e) => { t.stage_id = e.target.value || null; drawCanvas(); } })));
    if (t.type === 'property') { const f = sel(fieldOptions(wf.object), t.field || '', { onchange: (e) => { t.field = e.target.value; drawCanvas(); } }); t.field = f.value;
      extra.push(lab('Property', f), lab('Only when it becomes (optional)', h('input', { type: 'text', value: t.value || '', oninput: (e) => { t.value = e.target.value; drawCanvas(); } }))); }
    if (t.type === 'form') extra.push(lab('Which form', sel([['', 'Any form'], ['Hiring enquiry', 'Hiring enquiry'], ['Application', 'Job application']], t.form || '', { onchange: (e) => { t.form = e.target.value || null; drawCanvas(); } })));
    return h('div', { class: 'stack', style: 'gap:12px' }, h('div', { class: 'plabel' }, 'Trigger'), lab('Runs on', objSel), lab('When', typeSel), ...extra,
      h('div', {}, h('div', { class: 'plabel' }, 'Only if (optional)'), condRows(wf.object, wf.conditions, drawCanvas)),
      h('label', { class: 'chk' }, reEnroll, 'Can run again for the same record'));
  }
  function actionEditor(a) {
    const inp = (k, ph, type = 'text') => track(h('input', { type, value: a[k] ?? '', placeholder: ph, oninput: (e) => { a[k] = type === 'number' ? Number(e.target.value) : e.target.value; drawCanvas(); } }));
    const area = (k, ph) => { const el = track(h('textarea', { placeholder: ph, style: 'min-height:150px', oninput: (e) => { a[k] = e.target.value; drawCanvas(); } })); el.value = a[k] || ''; return el; };
    const pick = (opts, k, dflt) => { const s = sel(opts, a[k] ?? dflt ?? '', { onchange: (e) => { a[k] = e.target.value || null; drawCanvas(); } }); if (a[k] == null && s.value) a[k] = s.value; return s; };
    const members = [['owner', 'Record owner'], ...S.members.filter((m) => m.active).map((m) => [m.id, m.name || m.email])];
    let f = [];
    switch (a.type) {
      case 'send_email': f = [lab('From', pick((st?.send_as || []).map((x) => [x.email, x.email]), 'from', st?.send_as?.[0]?.email)), lab('To', pick([['record', 'The person on the record'], ['owner', 'The record owner']], 'to', 'record')), lab('Subject', inp('subject', 'Subject')), lab('Message', area('body', 'Hi {first_name},')), phBar()]; break;
      case 'notify': f = [lab('Who', pick(members, 'member_id', 'owner')), lab('Subject', inp('subject', 'e.g. New enquiry from {company}')), lab('Message', area('body', 'A link to the record is added automatically.')), phBar()]; break;
      case 'create_task': f = [lab('Title', inp('title', 'e.g. Call {full_name}')), lab('Due in (days)', inp('due_days', '0', 'number')), lab('Assign to', pick(members, 'assignee', 'owner')), lab('Notes', area('notes', 'Optional')), phBar()]; break;
      case 'enroll': f = [lab('Sequence', pick([['', 'Choose…'], ...seqs.map((s) => [s.id, `${s.name} (${OBJ[s.object].many.toLowerCase()})`])], 'sequence_id')), seqs.length ? null : h('p', { class: 'dim', style: 'margin:0' }, 'You have no sequences yet. Create one under Automation → Sequences.')]; break;
      case 'unenroll': f = [lab('From', pick([['', 'All sequences'], ...seqs.map((s) => [s.id, s.name])], 'sequence_id'))]; break;
      case 'set_stage': f = [lab('Stage', pick([['', 'Choose…'], ...stageOptions(wf.object)], 'stage_id'))]; break;
      case 'set_property': f = [lab('Property', pick(fieldOptions(wf.object).filter(([k]) => k !== 'stage_id'), 'field')), lab('Value', inp('value', 'Leave empty to clear'))]; break;
      case 'set_owner': f = [lab('New owner', pick([['', 'No owner'], ...S.members.filter((m) => m.active).map((m) => [m.id, m.name || m.email])], 'member_id'))]; break;
      case 'add_note': f = [lab('Note', area('body', 'e.g. Sent welcome pack')), phBar()]; break;
      case 'delay': f = [h('div', { style: 'display:flex;gap:8px;align-items:center' }, inp('days', '0', 'number'), 'days', inp('hours', '0', 'number'), 'hours')]; break;
      case 'if': a.conditions = a.conditions || []; f = [h('p', { class: 'dim', style: 'margin:0;font-size:12.5px' }, 'Checked when the workflow reaches this step. If any is false, the workflow ends here.'), condRows(wf.object, a.conditions, drawCanvas, { replied: true })]; break;
      case 'branch': a.conditions = a.conditions || []; f = [lab('Name (optional)', inp('label', 'e.g. Did they reply?')),
        h('div', {}, h('div', { class: 'plabel' }, 'Go down Yes if all of these are true'), condRows(wf.object, a.conditions, drawCanvas, { replied: true })),
        h('p', { class: 'dim', style: 'margin:0;font-size:12.5px' }, 'Otherwise it goes down No. Add steps under each side with the + buttons.')]; break;
    }
    const [plist, i] = findIn(wf.actions, a) || [wf.actions, 0];
    const canDown = i < plist.length - 1 && !isBranch(plist[i + 1]) && !isBranch(a);
    return h('div', { class: 'stack', style: 'gap:12px' }, h('div', { class: 'plabel', style: 'display:flex;align-items:center;gap:8px' }, h('span', { class: 'fic sm ' + (FLOW_TONE[a.type] || '') }, flowIco(a.type)), actLabel(a.type)), ...f.filter(Boolean),
      h('div', { style: 'display:flex;gap:6px;margin-top:6px' },
        h('button', { class: 'btn sm ghost', disabled: i === 0 || isBranch(a), onclick: () => { [plist[i - 1], plist[i]] = [plist[i], plist[i - 1]]; draw(); } }, '↑ Move up'),
        h('button', { class: 'btn sm ghost', disabled: !canDown, onclick: () => { [plist[i + 1], plist[i]] = [plist[i], plist[i + 1]]; draw(); } }, '↓ Move down'),
        h('button', { class: 'btn sm danger', style: 'margin-left:auto', onclick: () => delNode(a) }, 'Delete step')));
  }
  function runsPanel() {
    return runs.length ? h('div', { class: 'assoc' }, runs.map((r) => h('details', { class: 'run' },
      h('summary', {}, h('a', { href: recUrl(r.entity_type, r.entity_id) }, titles.get(r.id) || OBJ[r.entity_type]?.one), ' ', chipFor(RUN_STATUS, r.status), h('span', { class: 'dim', style: 'font-size:12px;margin-left:6px' }, fmtDT(r.created_at))),
      h('ul', { class: 'dim', style: 'font-size:12.5px;margin:6px 0 0;padding-left:18px' }, (r.log || []).map((l) => h('li', {}, fmtDT(l.at) + ' · ' + l.msg))))))
      : h('p', { class: 'dim', style: 'margin:0' }, isNew ? 'Save and turn it on to start.' : 'No runs yet. Workflows check for new activity every 5 minutes.');
  }
  function drawPanel() {
    const body = tab === 'runs' ? runsPanel() : selected !== 'trigger' && findIn(wf.actions, selected) ? actionEditor(selected) : triggerEditor();
    panel.replaceChildren(panelTabs([['edit', selected === 'trigger' ? 'Trigger' : 'Step'], !isNew && ['runs', `Runs (${runs.length})`]], tab, (k) => { tab = k; draw(); }), h('div', { class: 'pbody' }, body));
  }
  function draw() { drawCanvas(); drawPanel(); }
  reEnroll.addEventListener('change', drawCanvas);
  draw();
  async function save() {
    if (!name.value.trim()) { name.focus(); return toast('Give the workflow a name', 'err'); }
    if (!wf.actions.length) return toast('Add at least one step', 'err');
    let badMsg = null;
    walk(wf.actions, (a) => {
      if (badMsg) return;
      const bad = (a.type === 'enroll' && !a.sequence_id && 'Choose a sequence') || (a.type === 'set_stage' && !a.stage_id && 'Choose a stage') || (a.type === 'send_email' && !(a.subject || '').trim() && 'Emails need a subject') || (a.type === 'branch' && !(a.conditions || []).length && 'Add at least one condition to the branch');
      if (bad) { selected = a; badMsg = bad; }
      if (a.type === 'send_email' && !a.from) a.from = st?.send_as?.[0]?.email;
    });
    if (badMsg) { tab = 'edit'; draw(); return toast(badMsg, 'err'); }
    const row = { name: name.value.trim(), object: wf.object, trigger: wf.trigger, conditions: wf.conditions, actions: wf.actions, re_enroll: reEnroll.checked, active: active.input.checked };
    const saved = isNew ? await q(sb.from('crm_workflows').insert({ ...row, created_by: S.me.id }).select().single()) : await q(sb.from('crm_workflows').update(row).eq('id', id).select().single());
    toast(active.input.checked ? 'Saved. The workflow is on.' : 'Saved. Switch it on when you\'re ready.');
    if (isNew) location.hash = '#/automation/workflow/' + saved.id; else route();
  }
  return h('div', { class: 'flowpage' }, h('div', { class: 'crumbs' }, h('a', { href: '#/automation/workflows' }, '← Workflows')),
    h('div', { class: 'top' }, name, active.el,
      !isNew ? h('button', { class: 'btn danger', onclick: async () => { if (!(await confirmBox('Delete this workflow?', 'Its history is deleted too. This can\'t be undone.'))) return; await q(sb.from('crm_workflows').delete().eq('id', id)); location.hash = '#/automation/workflows'; } }, 'Delete') : null,
      h('button', { class: 'btn pri', onclick: save }, 'Save')),
    h('div', { class: 'flowgrid' }, h('div', { class: 'flowwrap' }, canvas), panel));
}


function viewLogin(msg) {
  const email = h('input', { type: 'email', placeholder: 'you@buhat.co', autocomplete: 'email', required: true });
  const pw = h('input', { type: 'password', placeholder: 'Password', autocomplete: 'current-password' });
  const out = h('p', { class: 'msg', role: 'status' }, msg || '');
  const go = h('button', { class: 'btn pri', type: 'submit', style: 'justify-content:center' }, 'Sign in');
  const redirect = location.href.split('#')[0];
  app.replaceChildren(h('div', { class: 'login' }, h('div', { class: 'card box' },
    h('div', { class: 'brand' }, logo(30), 'buhat', h('small', {}, 'CRM')),
    h('form', { onsubmit: async (e) => {
      e.preventDefault(); if (!email.value) return;
      if (!pw.value) { out.textContent = 'Enter your password, or use the sign-in link below.'; return; }
      go.disabled = true; out.textContent = 'Signing in…';
      const { error } = await sb.auth.signInWithPassword({ email: email.value.trim(), password: pw.value });
      go.disabled = false;
      if (error) out.textContent = error.message; else boot();
    } }, h('label', { class: 'f' }, h('span', {}, 'Email'), email), h('label', { class: 'f' }, h('span', {}, 'Password'), pw), go,
      h('div', { style: 'display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap' },
        h('button', { type: 'button', class: 'linkbtn', onclick: async () => {
          if (!email.value) { out.textContent = 'Type your email first.'; return; }
          out.textContent = 'Sending…';
          const { error } = await sb.auth.signInWithOtp({ email: email.value.trim(), options: { emailRedirectTo: redirect } });
          out.textContent = error ? error.message : 'Check your inbox for a sign-in link.';
        } }, 'Email me a sign-in link'),
        h('button', { type: 'button', class: 'linkbtn', onclick: async () => {
          if (!email.value) { out.textContent = 'Type your email first.'; return; }
          const { error } = await sb.auth.resetPasswordForEmail(email.value.trim(), { redirectTo: redirect });
          out.textContent = error ? error.message : 'Check your inbox for a link to set a new password.';
        } }, 'Forgot password?')), out))));
}
function viewSetPassword() {
  const pw = h('input', { type: 'password', placeholder: 'New password (8+ characters)', autocomplete: 'new-password' });
  const out = h('p', { class: 'msg' });
  app.replaceChildren(h('div', { class: 'login' }, h('div', { class: 'card box' }, h('div', { class: 'brand' }, logo(30), 'Set a password'),
    h('form', { onsubmit: async (e) => {
      e.preventDefault(); if (pw.value.length < 8) { out.textContent = 'Use at least 8 characters.'; return; }
      const { error } = await sb.auth.updateUser({ password: pw.value });
      if (error) out.textContent = error.message; else { toast('Password saved'); boot(); }
    } }, pw, h('button', { class: 'btn pri', type: 'submit' }, 'Save password'), out))));
}

/* ---------------- boot ---------------- */
let recovering = false;
sb.auth.onAuthStateChange((ev) => { if (ev === 'PASSWORD_RECOVERY') { recovering = true; viewSetPassword(); } });
async function boot() {
  if (recovering) return;
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return viewLogin();
  const { data: me, error } = await sb.rpc('crm_me');
  if (error) return viewLogin('Could not check your access: ' + error.message);
  if (!me?.id) {
    await sb.auth.signOut();
    return viewLogin(`${session.user.email} doesn't have access to the CRM. Ask the owner to add this email under Settings → Team.`);
  }
  S.me = me;
  await loadSettings();
  shell();
  route();
}
boot();
