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
const decode = (s: string) => (s || '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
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
async function send(m: { id: string }, p: any) {
  const c = await getConn();
  const own = (c.send_as || []).map((a: any) => a.email);
  const from = String(p.from || c.primary_email).toLowerCase();
  if (!own.includes(from) && from !== c.primary_email) throw new HttpErr(400, 'You can only send from your Zoho addresses');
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
  await new Promise((r) => setTimeout(r, 2500));
  try {
    await sync(true);
    const { data: recent } = await db.from('crm_emails').select('id').eq('folder', 'sent').is('sent_by', null).ilike('subject', String(body.subject)).gte('sent_at', new Date(Date.now() - 120_000).toISOString());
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

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  const url = new URL(req.url);
  try {
    if (req.method === 'GET' && url.pathname.endsWith('/callback')) return await callback(url);
    if (req.method !== 'POST') return json({ error: 'Not found' }, 404);
    const p = await req.json().catch(() => ({}));
    if (p.action === 'sync' && req.headers.get('x-cron-key')) {
      const c = await getConn();
      if (req.headers.get('x-cron-key') !== c.cron_key) return json({ error: 'Forbidden' }, 403);
      return json(await sync());
    }
    const m = await member(req);
    switch (p.action) {
      case 'start': return json(await start(m));
      case 'sync': return json(await sync());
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
