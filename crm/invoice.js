// Printable invoice, shared by the CRM and the portal.
export function renderInvoice(h, d) {
  const i = d.invoice, s = d.settings || {}, lines = d.lines || [];
  const money = (v) => new Intl.NumberFormat(undefined, { style: 'currency', currency: i.currency || 'USD' }).format(Number(v) || 0);
  const date = (x) => (x ? new Date(x + (x.length === 10 ? 'T00:00' : '')).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }) : '');
  const isTalent = i.kind === 'talent';
  const biz = [h('b', {}, s.business_name || 'buhat'), s.address, s.email, s.tax_id ? 'Tax ID: ' + s.tax_id : null].filter(Boolean);
  const talent = d.talent ? [h('b', {}, d.talent.name), d.talent.country, d.talent.email].filter(Boolean) : [];
  const client = d.company ? [h('b', {}, d.company.name), d.company.country, d.company.billing_email].filter(Boolean) : [];
  const block = (label, rows) => h('div', { class: 'inv-party' }, h('div', { class: 'inv-lbl' }, label), rows.map((r) => h('div', {}, r)));
  const wise = (s.wise || {})[i.currency];
  const pay = isTalent
    ? (d.talent?.payout && (d.talent.payout.method || d.talent.payout.details)
      ? [h('div', {}, [d.talent.payout.method, d.talent.payout.account_name].filter(Boolean).join(' · ')), h('div', { style: 'white-space:pre-wrap' }, d.talent.payout.details || '')]
      : [h('div', { class: 'dim' }, 'Payout details not added yet.')])
    : [wise ? h('div', { style: 'white-space:pre-wrap' }, wise) : h('div', { class: 'dim' }, `Payment details for ${i.currency} will be sent separately.`),
       h('div', { class: 'dim', style: 'margin-top:6px' }, `Please use ${i.number} as the payment reference.`)];
  return h('div', { class: 'invoice' + (i.status === 'paid' ? ' paid' : '') + (i.status === 'void' ? ' void' : '') },
    i.status === 'paid' ? h('div', { class: 'stamp' }, 'Paid') : i.status === 'void' ? h('div', { class: 'stamp void' }, 'Void') : null,
    h('div', { class: 'inv-top' },
      h('div', {}, h('div', { class: 'inv-title' }, 'Invoice'), h('div', { class: 'inv-no' }, i.number)),
      h('table', { class: 'inv-meta' },
        h('tr', {}, h('td', {}, 'Issued'), h('td', {}, date(i.issue_date))),
        i.due_date ? h('tr', {}, h('td', {}, 'Due'), h('td', {}, date(i.due_date))) : null,
        i.paid_at ? h('tr', {}, h('td', {}, 'Paid'), h('td', {}, date(i.paid_at.slice(0, 10)))) : null)),
    h('div', { class: 'inv-parties' },
      isTalent ? [block('From', talent), block('To', biz)] : [block('From', biz), block('Bill to', client)]),
    h('table', { class: 'inv-lines' },
      h('thead', {}, h('tr', {}, h('th', {}, 'Description'), h('th', { class: 'r' }, 'Hours'), h('th', { class: 'r' }, 'Rate'), h('th', { class: 'r' }, 'Amount'))),
      h('tbody', {}, lines.map((l) => h('tr', {}, h('td', {}, l.description), h('td', { class: 'r' }, l.hours ?? ''), h('td', { class: 'r' }, l.rate != null ? money(l.rate) : ''), h('td', { class: 'r' }, money(l.amount))))),
      h('tfoot', {}, h('tr', {}, h('td', { colspan: '3', class: 'r' }, i.status === 'paid' ? 'Total paid' : 'Total due'), h('td', { class: 'r' }, money(i.total))))),
    h('div', { class: 'inv-pay' }, h('div', { class: 'inv-lbl' }, isTalent ? 'Pay to' : 'How to pay'), pay),
    i.notes ? h('div', { class: 'inv-notes' }, i.notes) : null,
    isTalent ? h('div', { class: 'inv-foot' }, 'Contractor invoice prepared on behalf of the contractor by ' + (s.business_name || 'buhat') + ' from approved timesheets.') : null);
}

export const INVOICE_CSS = `
.invoice{position:relative;background:#fff;color:#173230;max-width:820px;margin:0 auto;padding:44px 48px;border:1px solid #f0e1d6;border-radius:14px;font-size:14px}
.invoice .inv-top{display:flex;justify-content:space-between;gap:20px;align-items:flex-start;margin-bottom:28px}
.invoice .inv-title{font-size:30px;font-weight:650;letter-spacing:-.03em}
.invoice .inv-no{color:#55706d;font-weight:600}
.invoice .inv-meta td{padding:2px 0 2px 16px}.invoice .inv-meta td:first-child{color:#55706d}
.invoice .inv-parties{display:grid;grid-template-columns:1fr 1fr;gap:24px;margin-bottom:28px}
.invoice .inv-lbl{font-size:11.5px;text-transform:uppercase;letter-spacing:.06em;color:#55706d;font-weight:600;margin-bottom:6px}
.invoice table.inv-lines{width:100%;border-collapse:collapse;margin-bottom:24px}
.invoice .inv-lines th{text-align:left;font-size:12px;color:#55706d;border-bottom:2px solid #173230;padding:8px 6px}
.invoice .inv-lines td{padding:10px 6px;border-bottom:1px solid #f0e1d6;vertical-align:top}
.invoice .inv-lines tfoot td{border:0;font-weight:700;font-size:16px;padding-top:14px}
.invoice .r{text-align:right;white-space:nowrap}
.invoice .inv-pay{background:#fff3ec;border-radius:10px;padding:14px 16px}
.invoice .inv-notes{margin-top:16px;white-space:pre-wrap}
.invoice .inv-foot{margin-top:18px;font-size:12px;color:#8aa19e}
.invoice .stamp{position:absolute;top:36px;right:50%;transform:translateX(50%) rotate(-8deg);border:3px solid #1a8079;color:#1a8079;font-weight:800;font-size:22px;padding:4px 16px;border-radius:8px;text-transform:uppercase;letter-spacing:.1em;opacity:.8}
.invoice .stamp.void{border-color:#d9534a;color:#d9534a}
@media (max-width:640px){.invoice{padding:24px 18px}.invoice .inv-parties{grid-template-columns:1fr}}
@media print{body{background:#fff!important}.noprint,.side,.ptop,.toast{display:none!important}.main,.pmain{padding:0!important}.shell{display:block!important}.invoice{border:0;padding:0}}
`;
