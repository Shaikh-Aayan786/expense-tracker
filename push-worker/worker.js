// Sends "something was added to the shopping list" to the other phones in a family,
// even when the app is closed. Runs as a free Cloudflare Worker.
//
// It holds one secret, SERVICE_ACCOUNT: the Firebase service account key (the whole JSON file).
// Set it in the Cloudflare dashboard. Never put it in this file or in the repository.
//
// The app sends only { familyId, itemId } and the sender's sign-in token. The words of the
// notification are read from the database here, so nobody can send their own text.

const PROJECT = 'expense-trcker-715fd';
const API_KEY = 'AIzaSyC_jc0Cx9nk0NlN-c8sxkL0q_HQnrcO8u8'; // the same public apiKey as in the app's firebase-config.js
const DOCS = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Authorization, Content-Type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

const reply = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const value = (doc, key) => (doc.fields && doc.fields[key] && (doc.fields[key].stringValue ?? doc.fields[key].integerValue ?? doc.fields[key].doubleValue)) ?? '';
const idOf = (doc) => doc.name.split('/').pop();

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
    if (request.method !== 'POST') return reply(405, { error: 'post only' });
    const token = (request.headers.get('Authorization') || '').replace(/^Bearer /, '');
    let body;
    try { body = await request.json(); } catch (e) { return reply(400, { error: 'bad request' }); }
    const { familyId, itemId } = body || {};
    const ok = (s) => typeof s === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(s);
    if (!token || !ok(familyId) || !ok(itemId)) return reply(400, { error: 'bad request' });

    // Who is asking?
    const who = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${API_KEY}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: token })
    });
    if (!who.ok) return reply(401, { error: 'not signed in' });
    const uid = (await who.json()).users[0].localId;

    // Read with the sender's own sign-in, so the database rules decide what they may see
    const read = async (path) => {
      const r = await fetch(`${DOCS}/${path}`, { headers: { Authorization: `Bearer ${token}` } });
      return r.ok ? r.json() : null;
    };
    const item = await read(`families/${familyId}/shopping/${itemId}`);
    if (!item) return reply(403, { error: 'not allowed' });
    // Only for something this person has only just added
    if (value(item, 'by') !== uid || Math.abs(Date.now() - Number(value(item, 'createdAt'))) > 5 * 60000) return reply(403, { error: 'not allowed' });

    const [members, phones] = await Promise.all([
      read(`families/${familyId}/members?pageSize=50`),
      read(`families/${familyId}/pushTokens?pageSize=50`)
    ]);
    // Someone who has left the family gets nothing
    const family = new Set([familyId, ...((members && members.documents) || []).map(idOf)]);
    const targets = ((phones && phones.documents) || [])
      .filter((d) => idOf(d) !== uid && family.has(idOf(d)))
      .map((d) => value(d, 'token')).filter(Boolean);
    if (!targets.length) return reply(200, { sent: 0 });

    const sender = String(value(item, 'byName') || 'Someone').split('@')[0];
    const buyer = value(item, 'buyer');
    const text = `${sender} added ${value(item, 'name')} to the shopping list. ${buyer ? buyer + ' has to buy it' : 'We have to buy it'}`;

    const access = await googleToken(JSON.parse(env.SERVICE_ACCOUNT));
    const results = await Promise.all(targets.map((to) => fetch(`https://fcm.googleapis.com/v1/projects/${PROJECT}/messages:send`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${access}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: { token: to, notification: { title: 'Shopping list', body: text }, android: { priority: 'high' } } })
    })));
    return reply(200, { sent: results.filter((r) => r.ok).length });
  }
};

// Swaps the service account key for a one hour pass that may send notifications
async function googleToken(account) {
  const b64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const part = (o) => b64(new TextEncoder().encode(JSON.stringify(o)));
  const now = Math.floor(Date.now() / 1000);
  const unsigned = part({ alg: 'RS256', typ: 'JWT' }) + '.' + part({
    iss: account.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging',
    aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600
  });
  const pem = account.private_key.replace(/-----[^-]+-----|\s/g, '');
  const key = await crypto.subtle.importKey('pkcs8', Uint8Array.from(atob(pem), (c) => c.charCodeAt(0)),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const signed = unsigned + '.' + b64(await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(unsigned)));
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: signed })
  });
  if (!r.ok) throw new Error('could not sign in to Google');
  return (await r.json()).access_token;
}
