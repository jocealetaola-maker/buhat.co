// buhat CRM: Zoho Mail bridge (Supabase Edge Function "zoho-mail", JWT verification OFF: it checks callers itself)
// Secrets needed: ZOHO_CLIENT_ID, ZOHO_CLIENT_SECRET (SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are built in)
import { createClient } from 'npm:@supabase/supabase-js@2';

const SB_URL = Deno.env.get('SUPABASE_URL')!;
const db = createClient(SB_URL, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const CID = Deno.env.get('ZOHO_CLIENT_ID') || '';
const CSEC = Deno.env.get('ZOHO_CLIENT_SECRET') || '';
const REDIRECT = 'https://vnztvasfojliizflrnix.supabase.co/functions/v1/zoho-mail/callback';
const CRM_URL = 'https://buhat.co/crm/';
const SCOPES = 'ZohoMail.accounts.READ,ZohoMail.folders.READ,ZohoMail.messages.ALL';
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
};
const json = (d: unknown, status = 200) => new Response(JSON.stringify(d), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
class HttpErr extends Error { constructor(public status: number, msg: string) { super(msg); } }

type Conn = Record<string, any>;
async function getConn(): Promise<Conn> {
  const { data, error } = await db.from('crm_mail_conn').select('*').eq('id', 1).single();
  if (error) throw new Error(error.message);
  return data;
}
const saveConn = async (patch: Conn) => { const { error } = await db.from('crm_mail_conn').update(patch).eq('id', 1); if (error) throw new Error(error.message); };

// ---- who is calling ----
async function member(req: Request) {
  const tok = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!tok) throw new HttpErr(401, 'Sign in first');
  const { data, error } = await db.auth.getUser(tok);
  const u = data?.user;
  if (error || !u?.email || !u.email_confirmed_at) throw new HttpErr(401, 'Sign in first');
  const { data: m } = await db.from('crm_members').select('id,role,email,active').ilike('email', u.email).eq('active', true).maybeSingle();
  if (!m) throw new HttpErr(403, 'No CRM access');
  return m as { id: string; role: string; email: string };
}

// ---- Zoho calls ----
async function accessToken(c: Conn): Promise<string> {
  if (!c.refresh_token) throw new HttpErr(400, 'Zoho is not connected yet');
  if (c.access_token && c.access_expires && new Date(c.access_expires).getTime() > Date.now() + 60_000) return c.access_token;
  const r = await fetch(`${c.accounts_base}/oauth/v2/token`, {
    method: 'POST',
    body: new URLSearchParams({ refresh_token: c.refresh_token, grant_type: 'refresh_token', client_id: CID, client_secret: CSEC }),
  });
  const d = await r.json().catch(() => ({}));
  if (!d.access_token) {
    await saveConn({ last_error: 'Zoho sign-in expired or was revoked. Connect again in Settings → Email.' });
    throw new HttpErr(502, 'Zoho refused the saved sign-in: ' + (d.error || r.status));
  }
  c.access_token = d.access_token;
  c.access_expires = new Date(Date.now() + (Number(d.expires_in) || 3600) * 1000).toISOString();
  await saveConn({ access_token: c.access_token, access_expires: c.access_expires });
  return c.access_token;
}
async function zoho(c: Conn, path: string, init: RequestInit = {}) {
  const tok = await accessToken(c);
  const r = await fetch(c.api_base + path, {
    ...init,
    headers: { Authorization: 'Zoho-oauthtoken ' + tok, Accept: 'application/json', ...(init.body ? { 'Content-Type': 'application/json' } : {}), ...(init.headers || {}) },
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || (d?.status?.code && d.status.code >= 300)) {
    const why = d?.data?.moreInfo || d?.status?.description || r.statusText;
    throw new HttpErr(502, `Zoho: ${why} (${r.status})`);
  }
  return d.data;
}

// ---- helpers ----
const decode = (s: string) => (/^\s*not provided\s*$/i.test(s || '') ? '' : s || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const emailsIn = (s: string) => [...new Set((decode(s).match(/[A-Z0-9._%+'-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) || []).map((e) => e.toLowerCase()))];
const ownAddrs = (c: Conn) => new Set([c.primary_email, ...(c.send_as || []).map((a: any) => a.email)].filter(Boolean).map((e: string) => e.toLowerCase()));

async function syncFolder(c: Conn, kind: 'inbox' | 'sent', limit: number) {
  const fid = c.folders?.[kind];
  if (!fid) return 0;
  const list = await zoho(c, `/accounts/${c.zoho_account_id}/messages/view?folderId=${fid}&limit=${limit}&sortorder=false&includeto=true`);
  const own = ownAddrs(c);
  const rows = (list || []).map((m: any) => {
    const from = emailsIn(m.fromAddress || m.sender || '')[0] || null;
    const to = decode(m.toAddress || ''), cc = decode(m.ccAddress || '');
    const parties = kind === 'inbox' ? (from ? [from] : []) : [...emailsIn(to), ...emailsIn(cc)];
    return {
      zoho_id: String(m.messageId), folder: kind, folder_id: String(m.folderId || fid), thread_id: m.threadId ? String(m.threadId) : null,
      from_email: from, from_name: decode(m.sender || '') || null, to_addr: to || null, cc_addr: cc || null,
      parties: parties.filter((p) => !own.has(p)),
      subject: decode(m.subject || ''), summary: decode(m.summary || ''),
      sent_at: new Date(Number(m.receivedTime || m.sentDateInGMT) || Date.now()).toISOString(),
      is_read: kind === 'sent' ? true : String(m.status) === '1',
      has_attachments: String(m.hasAttachment) === '1',
    };
  });
  if (rows.length) {
    const { error } = await db.from('crm_emails').upsert(rows, { onConflict: 'zoho_id' });
    if (error) throw new Error(error.message);
  }
  return rows.length;
}
async function fetchBody(c: Conn, e: { id: string; zoho_id: string; folder_id: string }) {
  const d = await zoho(c, `/accounts/${c.zoho_account_id}/folders/${e.folder_id}/messages/${e.zoho_id}/content?includeBlockContent=true`);
  const html = d?.content || '';
  await db.from('crm_emails').update({ body_html: html }).eq('id', e.id);
  return html;
}
async function sync(onlySent = false) {
  const c = await getConn();
  if (!c.refresh_token) return { skipped: 'not connected' };
  try {
    const limit = c.last_sync ? 50 : 200;
    const n = (onlySent ? 0 : await syncFolder(c, 'inbox', limit)) + (await syncFolder(c, 'sent', onlySent ? 10 : limit));
    // fill in bodies of recent mail, a few per run
    const { data: todo } = await db.from('crm_emails').select('id,zoho_id,folder_id').is('body_html', null).order('sent_at', { ascending: false }).limit(15);
    for (const e of todo || []) { try { await fetchBody(c, e); } catch (_) { /* try again next run */ } }
    await saveConn({ last_sync: new Date().toISOString(), last_error: null });
    return { synced: n };
  } catch (err) {
    await saveConn({ last_error: String((err as Error).message).slice(0, 300) });
    throw err;
  }
}

// ---- OAuth ----
async function start(m: { email: string; role: string }) {
  if (!['owner', 'admin'].includes(m.role)) throw new HttpErr(403, 'Only admins can connect email');
  if (!CID || !CSEC) throw new HttpErr(400, 'Add ZOHO_CLIENT_ID and ZOHO_CLIENT_SECRET to the function secrets first');
  const state = crypto.randomUUID();
  await db.from('crm_mail_oauth_state').delete().lt('created_at', new Date(Date.now() - 3600_000).toISOString());
  await db.from('crm_mail_oauth_state').insert({ state, email: m.email });
  const u = new URL('https://accounts.zoho.com/oauth/v2/auth');
  u.search = new URLSearchParams({ scope: SCOPES, client_id: CID, response_type: 'code', access_type: 'offline', prompt: 'consent', redirect_uri: REDIRECT, state }).toString();
  return { url: u.toString() };
}
async function callback(url: URL) {
  const back = (q: string) => Response.redirect(CRM_URL + '?mail=' + q + '#/settings/email', 302);
  const code = url.searchParams.get('code'), state = url.searchParams.get('state') || '';
  if (!code) return back('cancelled');
  const { data: st } = await db.from('crm_mail_oauth_state').delete().eq('state', state).select().maybeSingle();
  if (!st || Date.now() - new Date(st.created_at).getTime() > 15 * 60_000) return back('expired');
  let acc = url.searchParams.get('accounts-server') || 'https://accounts.zoho.com';
  if (!/^https:\/\/accounts\.zoho\.(com|eu|in|com\.au|jp|ca|sa|uk|com\.cn)$/.test(acc)) acc = 'https://accounts.zoho.com';
  const r = await fetch(`${acc}/oauth/v2/token`, {
    method: 'POST',
    body: new URLSearchParams({ code, grant_type: 'authorization_code', client_id: CID, client_secret: CSEC, redirect_uri: REDIRECT }),
  });
  const t = await r.json().catch(() => ({}));
  if (!t.refresh_token) return back('failed');
  const c: Conn = {
    accounts_base: acc, api_base: acc.replace('accounts.', 'mail.') + '/api',
    refresh_token: t.refresh_token, access_token: t.access_token,
    access_expires: new Date(Date.now() + (Number(t.expires_in) || 3600) * 1000).toISOString(),
  };
  const accounts = await zoho(c, '/accounts');
  const a = (accounts || [])[0];
  if (!a) return back('failed');
  const sendAs = (a.sendMailDetails || []).map((s: any) => ({ email: String(s.fromAddress || '').toLowerCase(), name: s.displayName || '' })).filter((s: any) => s.email);
  const primary = String(a.primaryEmailAddress || a.mailboxAddress || sendAs[0]?.email || '').toLowerCase();
  if (!sendAs.length && primary) sendAs.push({ email: primary, name: a.displayName || '' });
  c.zoho_account_id = String(a.accountId);
  const folders = await zoho(c, `/accounts/${c.zoho_account_id}/folders`);
  const find = (type: string) => (folders || []).find((f: any) => String(f.folderType || f.folderName).toLowerCase() === type);
  await saveConn({
    ...c, primary_email: primary, send_as: sendAs,
    folders: { inbox: String(find('inbox')?.folderId || ''), sent: String(find('sent')?.folderId || '') },
    connected_by: st.email, connected_at: new Date().toISOString(), last_sync: null, last_error: null,
  });
  try { await sync(); } catch (_) { /* first sync errors show in Settings */ }
  return back('connected');
}

// ---- actions ----
async function sendRaw(c: Conn, p: { from?: string; to: string; cc?: string; bcc?: string; subject?: string; html?: string; reply_to?: string | null }) {
  if (!c.refresh_token) throw new HttpErr(400, 'Zoho is not connected');
  const own = (c.send_as || []).map((a: any) => a.email);
  const from = String(p.from || c.primary_email).toLowerCase();
  if (!own.includes(from) && from !== c.primary_email) throw new HttpErr(400, `You can only send from your Zoho addresses (${from} is not one)`);
  const to = emailsIn(p.to || ''), cc = emailsIn(p.cc || ''), bcc = emailsIn(p.bcc || '');
  if (!to.length) throw new HttpErr(400, 'Add at least one recipient');
  const body: Record<string, unknown> = { fromAddress: from, toAddress: to.join(','), subject: String(p.subject || '').slice(0, 500), content: String(p.html || ''), mailFormat: 'html' };
  if (cc.length) body.ccAddress = cc.join(',');
  if (bcc.length) body.bccAddress = bcc.join(',');
  let path = `/accounts/${c.zoho_account_id}/messages`;
  if (p.reply_to) {
    const { data: orig } = await db.from('crm_emails').select('zoho_id').eq('id', p.reply_to).maybeSingle();
    if (orig) { path += '/' + orig.zoho_id; body.action = 'reply'; }
  }
  await zoho(c, path, { method: 'POST', body: JSON.stringify(body) });
  return { from, subject: String(body.subject) };
}
async function send(m: { id: string }, p: any) {
  const c = await getConn();
  const r = await sendRaw(c, p);
  await new Promise((res) => setTimeout(res, 2500));
  try {
    await sync(true);
    const { data: recent } = await db.from('crm_emails').select('id').eq('folder', 'sent').is('sent_by', null).eq('subject', r.subject).gte('sent_at', new Date(Date.now() - 120_000).toISOString());
    if (recent?.length) await db.from('crm_emails').update({ sent_by: m.id }).in('id', recent.map((x: any) => x.id));
  } catch (_) { /* the next scheduled sync picks it up */ }
  return { sent: true };
}
async function open(p: any) {
  const { data: e } = await db.from('crm_emails').select('id,zoho_id,folder_id,body_html,is_read').eq('id', p.id).maybeSingle();
  if (!e) throw new HttpErr(404, 'Email not found');
  const c = await getConn();
  const html = e.body_html ?? (await fetchBody(c, e));
  if (!e.is_read) {
    await db.from('crm_emails').update({ is_read: true }).eq('id', e.id);
    try { await zoho(c, `/accounts/${c.zoho_account_id}/updatemessage`, { method: 'PUT', body: JSON.stringify({ mode: 'markAsRead', messageId: [e.zoho_id] }) }); } catch (_) { /* local state is enough */ }
  }
  return { html };
}

// ======================= automation: sequences + workflows =======================
const TABLE: Record<string, string> = { lead: 'crm_leads', applicant: 'crm_applicants', contact: 'crm_contacts', company: 'crm_companies', placement: 'crm_placements', job: 'crm_jobs' };
const SEL: Record<string, string> = {
  lead: '*, contact:crm_contacts(*), company:crm_companies(*)',
  applicant: '*',
  contact: '*, company:crm_companies(*)',
  company: '*',
  placement: '*, applicant:crm_applicants(*), job:crm_jobs(*, company:crm_companies(*))',
  job: '*, company:crm_companies(*)',
};
const COUNTRY_TZ: Record<string, string> = {
  'united kingdom': 'Europe/London', uk: 'Europe/London', england: 'Europe/London', scotland: 'Europe/London', wales: 'Europe/London', ireland: 'Europe/Dublin',
  'united states': 'America/New_York', usa: 'America/New_York', us: 'America/New_York', canada: 'America/Toronto',
  australia: 'Australia/Sydney', 'new zealand': 'Pacific/Auckland', philippines: 'Asia/Manila', singapore: 'Asia/Singapore',
  germany: 'Europe/Berlin', france: 'Europe/Paris', netherlands: 'Europe/Amsterdam', spain: 'Europe/Madrid', 'united arab emirates': 'Asia/Dubai',
};
async function loadEntity(type: string, id: string) {
  if (!TABLE[type]) return null;
  const { data } = await db.from(TABLE[type]).select(SEL[type]).eq('id', id).maybeSingle();
  return data as Record<string, any> | null;
}
function ctxOf(type: string, r: Record<string, any>) {
  const p = type === 'lead' ? r.contact || {} : type === 'placement' ? r.applicant || {} : r;
  const company = type === 'lead' ? r.company?.name : type === 'contact' ? r.company?.name : type === 'company' ? r.name : type === 'placement' ? r.job?.company?.name : type === 'job' ? r.company?.name : '';
  const role = type === 'lead' ? ((r.props?.roles_needed || [])[0] || r.props?.role || '') : type === 'applicant' ? r.role : type === 'placement' ? r.job?.title : type === 'job' ? r.title : r.job_title;
  const country = type === 'lead' ? r.company?.country : type === 'applicant' ? r.country : type === 'contact' ? r.company?.country : type === 'company' ? r.country : '';
  return {
    email: (p.email || '').trim().toLowerCase() || null,
    first_name: p.first_name || '', last_name: p.last_name || '', full_name: [p.first_name, p.last_name].filter(Boolean).join(' '),
    company: company || '', role: role || '', country: country || '', name: r.name || r.title || [p.first_name, p.last_name].filter(Boolean).join(' '),
    owner_id: r.owner_id || null,
  };
}
const render = (tpl: string, ctx: Record<string, any>) => String(tpl || '').replace(/\{\s*(\w+)\s*\}/g, (_, k) => (ctx[k] ?? '') + '');
const escHtml = (s: string) => s.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]!);
const toHtml = (t: string) => /<\w+[^>]*>/.test(t) ? t : '<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.5">' + escHtml(t).replace(/\n/g, '<br>') + '</div>';

function localInfo(d: Date, tz: string) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: tz, weekday: 'short', hour: 'numeric', hourCycle: 'h23' }).formatToParts(d);
  const get = (t: string) => parts.find((x) => x.type === t)?.value || '';
  return { wd: get('weekday'), hour: Number(get('hour')) };
}
function inWindow(d: Date, tz: string, s: any) {
  const { wd, hour } = localInfo(d, tz);
  if (s.weekdays_only !== false && (wd === 'Sat' || wd === 'Sun')) return false;
  return hour >= (s.start_hour ?? 9) && hour < (s.end_hour ?? 17);
}
function nextWindow(from: Date, tz: string, s: any) {
  const d = new Date(from.getTime());
  d.setUTCMinutes(Math.ceil(d.getUTCMinutes() / 15) * 15, 0, 0);
  for (let i = 0; i < 8 * 96; i++) { if (inWindow(d, tz, s)) return d; d.setTime(d.getTime() + 15 * 60_000); }
  return new Date(from.getTime() + 864e5);
}
let SETTINGS: Record<string, any> | null = null;
async function settings() {
  if (!SETTINGS) { const { data } = await db.from('crm_settings').select('data').eq('id', 1).maybeSingle(); SETTINGS = data?.data || {}; }
  return SETTINGS!;
}
async function sentToday(from: string) {
  const start = new Date(); start.setUTCHours(0, 0, 0, 0);
  const { count } = await db.from('crm_activities').select('id', { count: 'exact', head: true }).eq('type', 'email').eq('meta->>auto', 'true').eq('meta->>from', from).gte('created_at', start.toISOString());
  return count || 0;
}
async function logActivity(type: string, id: string, kind: string, body: string, meta: Record<string, unknown>) {
  await db.from('crm_activities').insert({ entity_type: type, entity_id: id, type: kind, body, meta });
}

// ---------- sequences ----------
function listAt(root: any[], cur: any[]) {
  let list = root;
  for (let k = 0; k < cur.length - 1; k += 2) { const node = list[cur[k]]; list = (node && node[cur[k + 1]]) || []; }
  return list;
}
function buildTree(rows: any[]) {
  const nodes = rows.map((r) => ({ ...r, yes: [] as any[], no: [] as any[] }));
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const root: any[] = [];
  for (const n of nodes.sort((x, y) => x.position - y.position)) {
    const p = n.parent_id ? byId.get(n.parent_id) : null;
    if (p && (n.arm === 'yes' || n.arm === 'no')) p[n.arm].push(n); else root.push(n);
  }
  return root;
}
async function hasReplied(email: string | null, since?: string) {
  if (!email) return false;
  let q = db.from('crm_emails').select('id', { count: 'exact', head: true }).eq('folder', 'inbox').contains('parties', [email]);
  if (since) q = q.gt('sent_at', since);
  return !!(await q).count;
}
async function processEnrollments(c: Conn) {
  const now = new Date();
  const { data: due } = await db.from('crm_enrollments').select('*, sequence:crm_sequences(*)').eq('status', 'active').lte('next_at', now.toISOString()).order('next_at').limit(25);
  let done = 0;
  for (const e of due || []) {
    const upd = (patch: Record<string, unknown>) => db.from('crm_enrollments').update(patch).eq('id', e.id);
    const stop = async (status: 'finished' | 'stopped', reason: string | null, extra: Record<string, unknown> = {}) => {
      await upd({ ...extra, status, stop_reason: reason, finished_at: new Date().toISOString(), last_error: null });
      await logActivity(e.entity_type, e.entity_id, 'sequence', `${status === 'finished' ? 'Finished' : 'Left'} sequence "${e.sequence?.name}"${reason ? ': ' + reason : ''}`, { sequence_id: e.sequence_id });
    };
    try {
      const seq = e.sequence; const s = seq?.settings || {};
      if (!seq) { await upd({ status: 'stopped', stop_reason: 'Sequence deleted' }); continue; }
      if (!seq.active) { await upd({ next_at: new Date(Date.now() + 3600_000).toISOString() }); continue; }
      const rec = await loadEntity(e.entity_type, e.entity_id);
      if (!rec) { await upd({ status: 'stopped', stop_reason: 'Record deleted' }); continue; }
      const ctx = ctxOf(e.entity_type, rec);
      const email = e.email || ctx.email;
      // stop rules
      if (s.stop_on_reply !== false && email && e.step_index > 0 && (await hasReplied(email, e.created_at))) { await stop('stopped', 'They replied'); continue; }
      if ((s.stop_stage_ids || []).includes(rec.stage_id)) { await stop('stopped', 'Moved to a stop stage'); continue; }
      if ((s.stop_on_meeting) && (await db.from('crm_activities').select('id', { count: 'exact', head: true }).eq('entity_type', e.entity_type).eq('entity_id', e.entity_id).eq('type', 'meeting').gt('created_at', e.created_at)).count) { await stop('stopped', 'Meeting booked'); continue; }
      const { data: rows } = await db.from('crm_sequence_steps').select('*').eq('sequence_id', seq.id).order('position');
      const tree = buildTree(rows || []);
      let cur: any[] = Array.isArray(e.cursor) && e.cursor.length ? [...e.cursor] : [e.step_index];
      let step = listAt(tree, cur)[cur[cur.length - 1]];
      // branches are decided straight away (their own wait already passed)
      let guard = 0;
      while (step && step.kind === 'branch' && guard++ < 20) {
        rec._replied = (await hasReplied(email, e.created_at)) ? 'yes' : 'no';
        const arm = (step.conditions || []).every((cd: any) => condOk(rec, cd)) ? 'yes' : 'no';
        await logActivity(e.entity_type, e.entity_id, 'sequence', `Sequence "${seq.name}": branch went ${arm === 'yes' ? 'Yes' : 'No'}`, { sequence_id: seq.id });
        cur = [...cur, arm, 0];
        step = listAt(tree, cur)[0];
        if (step && Number(step.delay_days || 0) > 0) { await upd({ cursor: cur, next_at: new Date(Date.now() + Number(step.delay_days) * 864e5).toISOString(), last_error: null }); step = 'WAIT'; }
      }
      if (step === 'WAIT') continue;
      if (!step) { await stop('finished', null, { cursor: cur }); continue; }
      const sctx = { ...ctx, sender_name: (c.send_as || []).find((a: any) => a.email === (seq.from_email || c.primary_email))?.name || 'buhat' };
      if (step.kind === 'email') {
        if (!email) { await stop('stopped', 'No email address'); continue; }
        const tz = (s.use_recipient_tz !== false && COUNTRY_TZ[String(ctx.country || '').toLowerCase()]) || s.timezone || 'Europe/London';
        if (!inWindow(now, tz, s)) { await upd({ cursor: cur, next_at: nextWindow(now, tz, s).toISOString(), last_error: null }); continue; }
        if (!c.refresh_token) { await upd({ cursor: cur, next_at: new Date(Date.now() + 3600_000).toISOString(), last_error: 'Zoho is not connected' }); continue; }
        const from = (seq.from_email || c.primary_email || '').toLowerCase();
        const limit = Number((await settings()).seq_daily_limit) || 30;
        if ((await sentToday(from)) >= limit) { await upd({ cursor: cur, next_at: nextWindow(new Date(Date.now() + 3600_000), tz, s).toISOString(), last_error: `Daily limit of ${limit} reached for ${from}` }); continue; }
        let threadId = e.thread_email_id;
        if (!threadId && e.thread_subject) {
          const { data: t } = await db.from('crm_emails').select('id').eq('folder', 'sent').eq('subject', e.thread_subject).contains('parties', [email]).gte('sent_at', e.created_at).order('sent_at').limit(1);
          threadId = t?.[0]?.id || null;
        }
        const ownSubject = render(step.subject || '', sctx).trim();
        const useThread = step.same_thread !== false && !ownSubject && e.thread_subject;
        const subject = ownSubject || (e.thread_subject ? (/^re:/i.test(e.thread_subject) ? e.thread_subject : 'Re: ' + e.thread_subject) : 'Hello');
        await sendRaw(c, { from, to: email, subject, html: toHtml(render(step.body || '', sctx)), reply_to: useThread ? threadId : null });
        await logActivity(e.entity_type, e.entity_id, 'email', subject, { auto: 'true', from, to: email, sequence: seq.name, step: e.step_index + 1 });
        await upd({ thread_email_id: threadId, thread_subject: e.thread_subject || subject });
      } else {
        const title = render(step.subject || (step.kind === 'linkedin' ? 'Connect on LinkedIn' : 'Follow up'), sctx);
        await db.from('crm_tasks').insert({ title: (step.kind === 'linkedin' ? 'LinkedIn: ' : '') + title + ` (${ctx.name})`, notes: render(step.body || '', sctx) || null, due_at: now.toISOString(), entity_type: e.entity_type, entity_id: e.entity_id, assignee_id: rec.owner_id || e.enrolled_by || (await fallbackAssignee()) });
      }
      cur[cur.length - 1]++;
      const nxt = listAt(tree, cur)[cur[cur.length - 1]];
      if (!nxt) await stop('finished', null, { step_index: e.step_index + 1, cursor: cur });
      else await upd({ step_index: e.step_index + 1, cursor: cur, next_at: new Date(Date.now() + Number(nxt.delay_days || 0) * 864e5).toISOString(), last_error: null });
      done++;
    } catch (err) {
      await upd({ last_error: String((err as Error).message).slice(0, 300), next_at: new Date(Date.now() + 30 * 60_000).toISOString() });
    }
  }
  return done;
}

// ---------- workflows ----------
function fieldVal(rec: Record<string, any>, f: string) {
  if (f.startsWith('props.')) return rec.props?.[f.slice(6)];
  if (f === 'email') return rec.email ?? rec.contact?.email ?? rec.applicant?.email;
  return rec[f];
}
function condOk(rec: Record<string, any>, c: any) {
  const v = fieldVal(rec, c.field);
  const arr = Array.isArray(v) ? v.map((x) => String(x).toLowerCase()) : null;
  const sv = v == null ? '' : String(v).toLowerCase();
  const want = String(c.value ?? '').toLowerCase();
  switch (c.op) {
    case 'is': return arr ? arr.includes(want) : sv === want;
    case 'is_not': return arr ? !arr.includes(want) : sv !== want;
    case 'contains': return arr ? arr.some((x) => x.includes(want)) : sv.includes(want);
    case 'not_contains': return arr ? !arr.some((x) => x.includes(want)) : !sv.includes(want);
    case 'empty': return arr ? !arr.length : sv === '';
    case 'not_empty': return arr ? !!arr.length : sv !== '';
    case 'gt': return Number(v) > Number(c.value);
    case 'lt': return Number(v) < Number(c.value);
    default: return true;
  }
}
function triggerOk(t: any, ev: any, wfId: string) {
  switch (t?.type) {
    case 'created': return ev.kind === 'created';
    case 'stage': return ev.kind === 'stage' && (!t.stage_id || ev.data?.to === t.stage_id);
    case 'property': return ev.kind === 'updated' && (ev.data?.changed || []).includes(t.field);
    case 'manual': return ev.kind === 'manual' && ev.data?.workflow_id === wfId;
    default: return ev.kind === t?.type && (t.type !== 'form' || !t.form || ev.data?.form === t.form);
  }
}
async function processEvents() {
  const { data: evs } = await db.from('crm_events').select('*').eq('processed', false).order('id').limit(300);
  if (!evs?.length) return 0;
  const { data: wfs } = await db.from('crm_workflows').select('*').eq('active', true);
  let started = 0;
  for (const ev of evs) {
    for (const wf of wfs || []) {
      if (wf.object !== ev.entity_type) continue;
      const manual = ev.kind === 'manual' && ev.data?.workflow_id === wf.id;
      if (!manual && !triggerOk(wf.trigger, ev, wf.id)) continue;
      const { data: prev } = await db.from('crm_workflow_runs').select('id,created_at').eq('workflow_id', wf.id).eq('entity_id', ev.entity_id).order('created_at', { ascending: false }).limit(1);
      if (prev?.length && !manual) {
        if (!wf.re_enroll) continue;
        if (Date.now() - new Date(prev[0].created_at).getTime() < 10 * 60_000) continue; // loop guard
      }
      const rec = await loadEntity(ev.entity_type, ev.entity_id);
      if (!rec) continue;
      const conds = [...(wf.conditions || [])];
      if (wf.trigger?.type === 'property' && wf.trigger.value != null && wf.trigger.value !== '') conds.push({ field: wf.trigger.field, op: 'is', value: wf.trigger.value });
      if (!conds.every((c: any) => condOk(rec, c))) continue;
      await db.from('crm_workflow_runs').insert({ workflow_id: wf.id, entity_type: ev.entity_type, entity_id: ev.entity_id, log: [{ at: new Date().toISOString(), msg: 'Started: ' + (manual ? 'run by hand' : ev.kind) }] });
      started++;
    }
  }
  await db.from('crm_events').update({ processed: true }).in('id', evs.map((e: any) => e.id));
  return started;
}
let OWNER_ID: string | null | undefined;
async function fallbackAssignee() {
  if (OWNER_ID === undefined) { const { data } = await db.from('crm_members').select('id').eq('role', 'owner').eq('active', true).order('created_at').limit(1); OWNER_ID = data?.[0]?.id || null; }
  return OWNER_ID;
}
async function memberEmail(id: string | null) {
  if (!id) return null;
  const { data } = await db.from('crm_members').select('email').eq('id', id).maybeSingle();
  return data?.email || null;
}
async function doAction(c: Conn, a: any, wf: any, run: any, rec: Record<string, any>): Promise<string> {
  const type = run.entity_type, id = run.entity_id, ctx = ctxOf(type, rec);
  const sctx = { ...ctx, sender_name: 'buhat' };
  const T = TABLE[type];
  switch (a.type) {
    case 'send_email': {
      const to = a.to === 'owner' ? await memberEmail(rec.owner_id) : a.to && a.to !== 'record' ? a.to : ctx.email;
      if (!to) return 'Skipped email: no address';
      const from = (a.from || c.primary_email || '').toLowerCase();
      const subject = render(a.subject || '', sctx);
      await sendRaw(c, { from, to, subject, html: toHtml(render(a.body || '', sctx)) });
      await logActivity(type, id, 'email', subject, { auto: 'true', from, to, workflow: wf.name });
      return `Sent "${subject}" to ${to}`;
    }
    case 'notify': {
      const to = a.member_id === 'owner' || !a.member_id ? await memberEmail(rec.owner_id || (await fallbackAssignee())) || c.primary_email : await memberEmail(a.member_id);
      if (!to) return 'Skipped notification: no address';
      const link = `${CRM_URL}#/r/${type}/${id}`;
      await sendRaw(c, { from: c.primary_email, to, subject: render(a.subject || `CRM: ${wf.name}`, sctx), html: toHtml(render(a.body || '', sctx) + '\n\n' + link) });
      return 'Notified ' + to;
    }
    case 'create_task': {
      const assignee = a.assignee === 'owner' || !a.assignee ? rec.owner_id : a.assignee;
      const title = render(a.title || 'Follow up', sctx);
      await db.from('crm_tasks').insert({ title, notes: render(a.notes || '', sctx) || null, due_at: new Date(Date.now() + Number(a.due_days || 0) * 864e5).toISOString(), entity_type: type, entity_id: id, assignee_id: assignee || (await fallbackAssignee()) });
      return 'Created task: ' + title;
    }
    case 'set_stage': {
      if (!a.stage_id) return 'Skipped: no stage chosen';
      const { data: st } = await db.from('crm_stages').select('pipeline_id,name').eq('id', a.stage_id).maybeSingle();
      if (!st) return 'Skipped: stage was deleted';
      await db.from(T).update({ stage_id: a.stage_id, pipeline_id: st.pipeline_id }).eq('id', id);
      return 'Moved to ' + st.name;
    }
    case 'set_property': {
      if (!a.field) return 'Skipped: no property chosen';
      const value = a.value === '' ? null : render(String(a.value ?? ''), sctx);
      if (a.field.startsWith('props.')) await db.from(T).update({ props: { ...(rec.props || {}), [a.field.slice(6)]: value } }).eq('id', id);
      else await db.from(T).update({ [a.field]: value }).eq('id', id);
      return `Set ${a.field} to ${value ?? '(empty)'}`;
    }
    case 'set_owner': {
      await db.from(T).update({ owner_id: a.member_id || null }).eq('id', id);
      return 'Changed owner';
    }
    case 'enroll': {
      if (!a.sequence_id) return 'Skipped: no sequence chosen';
      const { data: seq } = await db.from('crm_sequences').select('id,name,object').eq('id', a.sequence_id).maybeSingle();
      if (!seq) return 'Skipped: sequence was deleted';
      let et = type, eid = id;
      if (seq.object !== type) {
        if (seq.object === 'contact' && type === 'lead' && rec.contact_id) { et = 'contact'; eid = rec.contact_id; }
        else if (seq.object === 'applicant' && type === 'placement' && rec.applicant_id) { et = 'applicant'; eid = rec.applicant_id; }
        else return `Skipped: "${seq.name}" is for ${seq.object}s`;
      }
      const { data: first } = await db.from('crm_sequence_steps').select('delay_days').eq('sequence_id', seq.id).is('parent_id', null).order('position').limit(1);
      const { error } = await db.from('crm_enrollments').insert({ sequence_id: seq.id, entity_type: et, entity_id: eid, email: ctx.email, next_at: new Date(Date.now() + Number(first?.[0]?.delay_days || 0) * 864e5).toISOString() });
      if (error) return error.code === '23505' ? `Already in "${seq.name}"` : 'Could not enrol: ' + error.message;
      await logActivity(et, eid, 'sequence', `Enrolled in sequence "${seq.name}" by workflow "${wf.name}"`, { sequence_id: seq.id });
      return `Enrolled in "${seq.name}"`;
    }
    case 'unenroll': {
      let q = db.from('crm_enrollments').update({ status: 'stopped', stop_reason: 'Removed by workflow ' + wf.name, finished_at: new Date().toISOString() }).eq('entity_id', type === 'lead' && rec.contact_id ? rec.contact_id : id).in('status', ['active', 'paused']);
      if (a.sequence_id) q = q.eq('sequence_id', a.sequence_id);
      await q;
      if (type === 'lead') { let q2 = db.from('crm_enrollments').update({ status: 'stopped', stop_reason: 'Removed by workflow ' + wf.name, finished_at: new Date().toISOString() }).eq('entity_id', id).in('status', ['active', 'paused']); if (a.sequence_id) q2 = q2.eq('sequence_id', a.sequence_id); await q2; }
      return 'Removed from sequence' + (a.sequence_id ? '' : 's');
    }
    case 'add_note': {
      await logActivity(type, id, 'workflow', render(a.body || '', sctx), { workflow: wf.name });
      return 'Added a note';
    }
    default: return 'Skipped unknown action ' + a.type;
  }
}
async function processRuns(c: Conn) {
  const { data: runs } = await db.from('crm_workflow_runs').select('*, workflow:crm_workflows(*)').eq('status', 'running').lte('next_at', new Date().toISOString()).order('next_at').limit(25);
  for (const run of runs || []) {
    const log = [...(run.log || [])];
    const add = (msg: string) => log.push({ at: new Date().toISOString(), msg });
    const wf = run.workflow;
    const save = (patch: Record<string, unknown>) => db.from('crm_workflow_runs').update({ ...patch, log: log.slice(-50) }).eq('id', run.id);
    if (!wf || !wf.active) { add('Stopped: workflow turned off'); await save({ status: 'stopped', finished_at: new Date().toISOString() }); continue; }
    const rec = await loadEntity(run.entity_type, run.entity_id);
    if (!rec) { add('Stopped: record deleted'); await save({ status: 'stopped', finished_at: new Date().toISOString() }); continue; }
    const actions = wf.actions || [];
    let cur: any[] = Array.isArray(run.cursor) && run.cursor.length ? [...run.cursor] : [run.step || 0];
    let waiting = false, steps = 0;
    try {
      while (steps++ < 60) {
        const list = listAt(actions, cur); const i = cur[cur.length - 1];
        const a = list[i];
        if (!a) break;
        if (a.type === 'delay') {
          cur[cur.length - 1]++;
          const ms = Number(a.days || 0) * 864e5 + Number(a.hours || 0) * 3600_000;
          if (ms > 0) { add(`Waiting ${a.days ? a.days + ' day(s)' : ''}${a.hours ? ' ' + a.hours + ' hour(s)' : ''}`.trim()); await save({ cursor: cur, step: cur[0], next_at: new Date(Date.now() + ms).toISOString() }); waiting = true; break; }
          continue;
        }
        if (a.type === 'if') {
          if ((a.conditions || []).some((cd: any) => cd.field === '_replied')) rec._replied = (await hasReplied(ctxOf(run.entity_type, rec).email)) ? 'yes' : 'no';
          if (!(a.conditions || []).every((cd: any) => condOk(rec, cd))) { add('Stopped: conditions not met'); break; }
          cur[cur.length - 1]++; continue;
        }
        if (a.type === 'branch') {
          rec._replied = (await hasReplied(ctxOf(run.entity_type, rec).email)) ? 'yes' : 'no';
          const arm = (a.conditions || []).every((cd: any) => condOk(rec, cd)) ? 'yes' : 'no';
          add(`Branch "${a.label || 'If/then'}": ${arm === 'yes' ? 'Yes' : 'No'}`);
          cur = [...cur, arm, 0]; continue;
        }
        add(await doAction(c, a, wf, run, rec));
        cur[cur.length - 1]++;
      }
      if (!waiting) { add('Finished'); await save({ cursor: cur, step: cur[0], status: 'done', finished_at: new Date().toISOString() }); }
    } catch (err) {
      add('Failed: ' + String((err as Error).message).slice(0, 200));
      await save({ cursor: cur, status: 'failed', finished_at: new Date().toISOString() });
    }
  }
}
async function tick() {
  const out: Record<string, unknown> = {};
  try { out.sync = await sync(); } catch (e) { out.sync = String((e as Error).message); }
  try { await db.rpc('crm_flag_overdue'); } catch (_) { /* ignore */ }
  const c = await getConn();
  out.workflows_started = await processEvents();
  await processRuns(c);
  out.sequence_steps = await processEnrollments(c);
  await processEvents(); // react to changes the actions just made
  await processRuns(c);
  return out;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const url = new URL(req.url);
  try {
    if (req.method === 'GET' && url.pathname.endsWith('/callback')) return await callback(url);
    if (req.method !== 'POST') return json({ error: 'Not found' }, 404);
    const p = await req.json().catch(() => ({}));
    if ((p.action === 'sync' || p.action === 'tick') && req.headers.get('x-cron-key')) {
      const c = await getConn();
      if (req.headers.get('x-cron-key') !== c.cron_key) return json({ error: 'Forbidden' }, 403);
      return json(p.action === 'tick' ? await tick() : await sync());
    }
    const m = await member(req);
    switch (p.action) {
      case 'start': return json(await start(m));
      case 'sync': return json(await sync());
      case 'tick': return json(await tick());
      case 'send': return json(await send(m, p));
      case 'open': return json(await open(p));
      case 'disconnect':
        if (!['owner', 'admin'].includes(m.role)) throw new HttpErr(403, 'Only admins can disconnect email');
        await saveConn({ refresh_token: null, access_token: null, access_expires: null, last_error: null });
        return json({ ok: true });
      default: return json({ error: 'Unknown action' }, 400);
    }
  } catch (err) {
    const e = err as HttpErr;
    console.error(e);
    return json({ error: e.message || 'Something went wrong' }, e.status || 500);
  }
});
