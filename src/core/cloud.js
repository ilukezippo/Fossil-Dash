/* Cloud save: sign in with Google or Facebook (Firebase Auth) and keep every game's progress in Firestore.
   Web and desktop (Electron) use Firebase's popup sign-in. Android uses the phone's own Google account picker
   (@capgo/capacitor-social-login) and hands the token to Firebase, because Google blocks sign-in pages inside apps. */
const Cloud = (() => {
  const SDK = 'https://cdn.jsdelivr.net/npm/firebase@10.12.2/';
  const DASH_KEY = 'fossildash.v1';
  let fb = null, user = null, pushTimer = null, status = '', busy = false, listeners = [];
  const cfg = () => window.FOSSIL_FIREBASE || null;
  const hosted = () => /claude\.ai|claudeusercontent/.test(location.hostname);
  const available = () => !!cfg() && !hosted();
  // which sign-in buttons to show (set in cloud-config.js); Google by default
  const providers = () => window.FOSSIL_PROVIDERS || ['google'];
  const nativeApp = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  let socialReady = null;
  function social() {
    const S = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.SocialLogin; if (!S) return null;
    if (!socialReady) socialReady = S.initialize({ google: { webClientId: window.FOSSIL_GOOGLE_WEB_CLIENT_ID }, ...(window.FOSSIL_FACEBOOK_APP_ID ? { facebook: { appId: window.FOSSIL_FACEBOOK_APP_ID, clientToken: window.FOSSIL_FACEBOOK_CLIENT_TOKEN } } : {}) });
    return socialReady.then(() => S);
  }
  const emit = () => listeners.forEach(f => f());
  const loadScript = src => new Promise((ok, bad) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => bad(new Error('Could not load ' + src)); document.head.appendChild(s); });
  async function init() {
    if (fb || !available()) return !!fb;
    for (const f of ['firebase-app-compat.js', 'firebase-auth-compat.js', 'firebase-firestore-compat.js']) await loadScript(SDK + f);
    firebase.initializeApp(cfg()); fb = { auth: firebase.auth(), db: firebase.firestore() };
    fb.auth.onAuthStateChanged(u => { user = u; emit(); if (u) pull().catch(e => { status = 'Sync failed: ' + e.message; emit(); }); });
    try { await fb.auth.getRedirectResult(); } catch (e) {}
    return true;
  }
  async function signIn(provider) {
    busy = true; status = 'Signing in…'; emit();
    try {
      await init(); const S = nativeApp() ? await social() : null;
      if (S) {
        const r = await S.login({ provider, options: provider === 'google' ? { scopes: ['email', 'profile'], filterByAuthorizedAccounts: false } : { permissions: ['email', 'public_profile'] } });
        const res = r.result || {};
        const cred = provider === 'google' ? firebase.auth.GoogleAuthProvider.credential(res.idToken)
          : firebase.auth.FacebookAuthProvider.credential((res.accessToken && res.accessToken.token) || res.accessToken);
        await fb.auth.signInWithCredential(cred);
      } else {
        const P = provider === 'google' ? new firebase.auth.GoogleAuthProvider() : new firebase.auth.FacebookAuthProvider();
        try { await fb.auth.signInWithPopup(P); }
        catch (e) { if (/popup|operation-not-supported/.test(e.code || '')) await fb.auth.signInWithRedirect(P); else throw e; }
      }
      status = 'Signed in. Progress syncs automatically.';
    } catch (e) { status = /cancel/i.test(String(e.message || e)) ? 'Sign-in cancelled.' : 'Sign-in failed: ' + (e.message || e); }
    busy = false; emit();
  }
  async function signOut() { if (fb) await fb.auth.signOut(); user = null; status = 'Signed out. Progress stays on this device.'; emit(); }

  // ---- data ----
  function local() { let dash = null; try { dash = JSON.parse(localStorage.getItem(DASH_KEY) || 'null'); } catch (e) {} return { arcade: { best: Arcade.save.best, data: Arcade.save.data }, dash }; }
  const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
  function mergeMax(a, b) { // numbers: keep the higher; arrays: union (or element-wise max for numbers); objects: recurse
    if (typeof a === 'number' && typeof b === 'number') return Math.max(a, b);
    if (Array.isArray(a) && Array.isArray(b)) return a.every(x => typeof x === 'number') && b.every(x => typeof x === 'number') ? a.map((x, i) => Math.max(x, b[i] ?? x)).concat(b.slice(a.length)) : [...new Set([...a, ...b])];
    if (isObj(a) && isObj(b)) { const o = Object.assign({}, a); for (const k in b) o[k] = k in a ? mergeMax(a[k], b[k]) : b[k]; return o; }
    return b ?? a;
  }
  function apply(m) {
    Arcade.save.best = m.arcade.best || {}; Arcade.save.data = m.arcade.data || {};
    try { localStorage.setItem('fossilarcade.v1', JSON.stringify(Arcade.save)); } catch (e) {}
    if (m.dash) { try { localStorage.setItem(DASH_KEY, JSON.stringify(m.dash)); } catch (e) {} if (typeof Dash !== 'undefined' && Dash.reload) Dash.reload(); }
    if (Arcade.refreshHub) Arcade.refreshHub();
  }
  async function pull() {
    if (!fb || !user) return; const ref = fb.db.collection('players').doc(user.uid); const snap = await ref.get(); const l = local();
    let m = l; if (snap.exists) { const r = snap.data().save || {}; m = { arcade: mergeMax(r.arcade || {}, l.arcade), dash: l.dash && r.dash ? mergeMax(r.dash, l.dash) : (l.dash || r.dash) };
      // settings & choices that are not "higher is better" follow the most recent device
      if (m.dash && r.dash && l.dash) { m.dash.char = l.dash.char; m.dash.settings = l.dash.settings; m.dash.embers = (snap.data().at || 0) > (Number(localStorage.getItem('fossilarcade.syncAt')) || 0) ? r.dash.embers : l.dash.embers; } }
    apply(m); await push(); status = 'Progress synced'; emit();
  }
  async function push() {
    if (!fb || !user) return; const at = Date.now();
    await fb.db.collection('players').doc(user.uid).set({ save: JSON.parse(JSON.stringify(local())), at, name: user.displayName || '', provider: (user.providerData[0] || {}).providerId || '' });
    try { localStorage.setItem('fossilarcade.syncAt', String(at)); } catch (e) {}
  }
  function touch() { if (!user) return; clearTimeout(pushTimer); pushTimer = setTimeout(() => push().catch(() => {}), 2500); }
  // resume an existing session silently
  if (available()) setTimeout(() => init().catch(() => {}), 1500);
  return { available, hosted, providers, signIn, signOut, sync: () => pull(), touch, on: f => listeners.push(f), get user() { return user; }, get status() { return status; }, get busy() { return busy; } };
})();
