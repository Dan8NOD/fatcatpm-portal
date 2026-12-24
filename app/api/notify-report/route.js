// ponytail: send owner a digest email when a new report is posted
// Auth: Authorization: Bearer <admin's Supabase access token> (same check as /api/admin)
// Body: { report_id } — recipient and content are read from the database, not the request
// Env: RESEND_API_KEY, NOTIFY_FROM (e.g. "FatCat PM <portal@fatcatpm.com>")
import { createClient } from '@supabase/supabase-js';

function adminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    { auth: { persistSession: false } }
  );
}

async function isAdmin(token) {
  if (!token) return null;
  const sb = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    { global: { headers: { Authorization: 'Bearer ' + token } } }
  );
  const { data: { user } } = await sb.auth.getUser(token);
  if (!user) return null;
  const { data } = await adminClient()
    .from('admin_emails').select('email').eq('email', user.email).maybeSingle();
  return data ? user : null;
}

function esc(v) {
  return String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function POST(request) {
  const authHeader = request.headers.get('authorization') || '';
  const token = authHeader.replace('Bearer ', '');
  const user = await isAdmin(token);
  if (!user) return Response.json({ error: 'unauthorized' }, { status: 401 });

  let body;
  try { body = await request.json(); } catch { body = null; }
  const reportId = Number(body?.report_id);
  if (!Number.isSafeInteger(reportId) || reportId <= 0) {
    return Response.json({ error: 'invalid report_id' }, { status: 400 });
  }

  const { data: report } = await adminClient()
    .from('reports')
    .select('week_of, body, totals, photos, properties(address, owner_email)')
    .eq('id', reportId)
    .maybeSingle();
  if (!report || !report.properties) {
    return Response.json({ error: 'not found' }, { status: 404 });
  }

  const owner_email = report.properties.owner_email;
  if (!owner_email || !process.env.RESEND_API_KEY) {
    return Response.json({ ok: false, reason: 'missing config' }, { status: 200 });
  }

  // ponytail: subject is plain text (single line); everything in the HTML goes through esc()
  const address = String(report.properties.address || 'your property').replace(/[\r\n]+/g, ' ').slice(0, 200);
  const week_of = String(report.week_of || '');
  const net = report.totals?.net;
  const notes = typeof report.body?.notes === 'string' ? report.body.notes.slice(0, 5000) : '';
  const photos_count = Array.isArray(report.photos) ? report.photos.length : 0;
  const portalUrl = esc(process.env.PORTAL_URL || 'https://portal-fatcatpm.vercel.app');

  const netLine = typeof net === 'number' && Number.isFinite(net)
    ? `<p style="font-size:18px;color:#d4a853;margin:16px 0"><strong>Net this week: $${esc(net.toLocaleString())}</strong></p>`
    : '';
  const notesLine = notes ? `<p style="color:#444;line-height:1.6">${esc(notes)}</p>` : '';
  const photoLine = photos_count > 0 ? `<p style="color:#888;font-size:13px">${photos_count} photo${photos_count === 1 ? '' : 's'} attached — view in portal.</p>` : '';

  const html = `
    <div style="font-family:Georgia,serif;max-width:560px;margin:0 auto;padding:24px;background:#f5f0e6;color:#1a1a1a">
      <div style="font-size:11px;letter-spacing:3px;text-transform:uppercase;color:#9a7d2e;margin-bottom:8px">FatCat PM</div>
      <h1 style="font-weight:300;font-size:28px;margin:0 0 12px">Weekly Update: ${esc(address)}</h1>
      <p style="color:#666;margin:0 0 8px">Week of ${esc(week_of)}</p>
      ${netLine}
      ${notesLine}
      ${photoLine}
      <p style="margin-top:24px"><a href="${portalUrl}/portal" style="display:inline-block;padding:12px 24px;background:#9a7d2e;color:#fff;text-decoration:none;border-radius:6px;font-weight:600">View Full Report →</a></p>
      <p style="color:#888;font-size:12px;margin-top:24px">You're receiving this because you own a property managed by FatCat PM. <a href="${portalUrl}" style="color:#9a7d2e">Manage notifications</a></p>
    </div>`;

  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.NOTIFY_FROM || 'FatCat PM <portal@fatcatpm.com>',
      to: owner_email,
      subject: `Weekly update — ${address} · ${week_of}`,
      html,
    }),
  });
  return Response.json({ ok: r.ok });
}
