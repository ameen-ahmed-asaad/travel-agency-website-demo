// استعلامات قاعدة البيانات

const PUBLIC_SETTINGS = [
  'whatsapp', 'phone1', 'phone2', 'email', 'instagram', 'facebook_name', 'facebook_url',
  'address_ar', 'address_en', 'maps_url', 'hours_ar', 'hours_en',
  'installment_partner_ar', 'installment_partner_en', 'installment_url', 'installment_url_ios', 'hero_image', 'wa_message_ar', 'wa_message_en',
  'google_rating', 'google_reviews', 'google_place_id',
];
export const EDITABLE_SETTINGS = [...PUBLIC_SETTINGS, 'notify_email'];

export async function getSettings(env, all = false) {
  const { results } = await env.DB.prepare('SELECT key, value FROM settings').all();
  const s = {};
  for (const r of results) {
    if (all || PUBLIC_SETTINGS.includes(r.key)) s[r.key] = r.value;
  }
  return s;
}

export async function getSetting(env, key) {
  const r = await env.DB.prepare('SELECT value FROM settings WHERE key = ?').bind(key).first();
  return r ? r.value : null;
}

export async function setSetting(env, key, value) {
  await env.DB.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .bind(key, String(value ?? ''))
    .run();
}

export async function listPackages(env, { visibleOnly = true, featured = false, offers = false, category = '', limit = 100 } = {}) {
  const where = [];
  const args = [];
  if (visibleOnly) where.push('visible = 1');
  if (featured) where.push('featured = 1');
  if (offers) where.push('old_price IS NOT NULL AND old_price > price');
  if (category) { where.push('category = ?'); args.push(category); }
  const sql = `SELECT * FROM packages ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY sort ASC, id DESC LIMIT ${Number(limit) || 100}`;
  const { results } = await env.DB.prepare(sql).bind(...args).all();
  return results;
}

export async function getPackage(env, id) {
  return env.DB.prepare('SELECT * FROM packages WHERE id = ?').bind(id).first();
}

export async function listFlights(env, { visibleOnly = true, limit = 100 } = {}) {
  const { results } = await env.DB.prepare(
    `SELECT * FROM flights ${visibleOnly ? 'WHERE visible = 1' : ''} ORDER BY sort ASC, id DESC LIMIT ${Number(limit) || 100}`
  ).all();
  return results;
}

export async function listVisas(env, { visibleOnly = true, limit = 100 } = {}) {
  const { results } = await env.DB.prepare(
    `SELECT * FROM visas ${visibleOnly ? 'WHERE visible = 1' : ''} ORDER BY sort ASC, id DESC LIMIT ${Number(limit) || 100}`
  ).all();
  return results;
}

export async function listAds(env, { visibleOnly = true } = {}) {
  const { results } = await env.DB.prepare(
    `SELECT * FROM ads ${visibleOnly ? 'WHERE visible = 1' : ''} ORDER BY sort ASC, id DESC LIMIT 50`
  ).all();
  return results;
}

export async function listReviews(env, { status = 'approved', limit = 50 } = {}) {
  const { results } = await env.DB.prepare(
    `SELECT id, name, rating, comment, status, created_at FROM reviews ${status ? 'WHERE status = ?' : ''} ORDER BY id DESC LIMIT ${Number(limit) || 50}`
  ).bind(...(status ? [status] : [])).all();
  return results;
}

export async function reviewStats(env) {
  return env.DB.prepare("SELECT COUNT(*) AS n, ROUND(AVG(rating), 1) AS avg FROM reviews WHERE status = 'approved'").first();
}
