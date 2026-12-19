// Anon on the public web: stands in for Claude's artifact capabilities (db, user, room) using Firebase.
// index.html is unchanged: it calls window.claude.use('db' | 'user' | 'room') exactly as it does inside Claude.
// Loaded only by the public build (scripts/build-site.sh); config comes from web/firebase-config.js.
(() => {
  if (window.claude?.use) return; // inside Claude: use the real capabilities
  const V = '11.0.2', CDN = `https://www.gstatic.com/firebasejs/${V}/`;
  const cfg = window.ANON_FIREBASE;
  let ready = null;

  function overlay(signIn, msg) {
    let o = document.getElementById('fbGate');
    if (!o) {
      o = document.createElement('div'); o.id = 'fbGate';
      o.style.cssText = 'position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;background:#0a0a0a;color:#fff;font-family:Figtree,system-ui,sans-serif;padding:24px';
      document.body.append(o);
    }
    o.replaceChildren();
    const box = document.createElement('div'); box.style.cssText = 'max-width:360px;width:100%;text-align:center';
    const b = document.createElement('div'); b.textContent = 'anon'; b.style.cssText = 'font-size:46px;font-weight:800;letter-spacing:-1px;color:#ff4d5a;margin-bottom:8px';
    const h = document.createElement('h2'); h.textContent = 'Say what you really think'; h.style.cssText = 'font-size:24px;margin:8px 0';
    const p = document.createElement('p'); p.textContent = 'Group chats for your friends where anyone can post without a name.'; p.style.cssText = 'color:#aaa;margin:0 0 24px';
    const btn = document.createElement('button'); btn.id = 'fbGoogle'; btn.textContent = 'Continue with Google';
    btn.style.cssText = 'width:100%;padding:15px;border:0;border-radius:14px;font:600 16px Figtree,system-ui,sans-serif;color:#fff;background:linear-gradient(135deg,#ff4d5a,#e11d2e 60%,#a50d1c);cursor:pointer';
    btn.onclick = () => { btn.disabled = true; btn.textContent = 'Signing in…'; signIn().catch(e => overlay(signIn, e?.message || 'Sign-in failed. Try again.')); };
    const err = document.createElement('div'); err.textContent = msg || ''; err.setAttribute('role', 'alert'); err.style.cssText = 'color:#ff4d5a;margin-top:12px;font-size:14px';
    const s = document.createElement('div'); s.textContent = 'Anon messages never carry your name.'; s.style.cssText = 'color:#777;font-size:12px;margin-top:16px';
    box.append(b, h, p, btn, err, s); o.append(box);
  }

  function start() {
    if (ready) return ready;
    ready = (async () => {
      if (!cfg?.apiKey) throw new Error('Firebase config missing');
      const [{ initializeApp }, A, F] = await Promise.all([
        import(CDN + 'firebase-app.js'), import(CDN + 'firebase-auth.js'), import(CDN + 'firebase-firestore.js')]);
      const app = initializeApp(cfg);
      const auth = A.getAuth(app);
      const fs = F.initializeFirestore(app, { ignoreUndefinedProperties: true, localCache: F.memoryLocalCache() });
      const prov = new A.GoogleAuthProvider();
      const signIn = async () => {
        try { await A.signInWithPopup(auth, prov); }
        catch (e) { if (/popup/i.test(e?.code || '')) await A.signInWithRedirect(auth, prov); else throw e; }
      };
      try { await A.getRedirectResult(auth); } catch {}
      const u = await new Promise(res => {
        const off = A.onAuthStateChanged(auth, x => { if (x) { off(); document.getElementById('fbGate')?.remove(); res(x); } else overlay(signIn); });
      });

      const wd = s => ({ id: s.id, exists: s.exists(), data: () => s.data(), metadata: { fromCache: s.metadata.fromCache } });
      const wq = q => ({ docs: q.docs.map(wd), size: q.size, empty: q.empty, metadata: { fromCache: q.metadata.fromCache } });
      const ref = p => F.doc(fs, p);
      const doc = p => ({
        id: p.split('/').pop(), path: p,
        get: async () => wd(await F.getDoc(ref(p))),
        set: d => F.setDoc(ref(p), d),
        // Claude db update merges into an existing doc and fails if it is missing.
        update: async d => { const s = await F.getDoc(ref(p)); if (!s.exists()) throw new Error('not-found: ' + p); return F.setDoc(ref(p), d, { merge: true }); },
        merge: d => F.setDoc(ref(p), d, { merge: true }),
        delete: () => F.deleteDoc(ref(p)),
        onSnapshot: (next, err) => F.onSnapshot(ref(p), s => next(wd(s)), e => err && err(e)),
      });
      const coll = (p, cs = []) => {
        const q = () => F.query(F.collection(fs, p), ...cs);
        return {
          path: p,
          where: (f, op, v) => coll(p, [...cs, F.where(f, { eq: '==', ne: '!=', lt: '<', lte: '<=', gt: '>', gte: '>=' }[op] || op, v)]),
          orderBy: (f, dir = 'asc') => coll(p, [...cs, F.orderBy(f, dir)]),
          limit: n => coll(p, [...cs, F.limit(n)]),
          doc: id => doc(p + '/' + (id || F.doc(F.collection(fs, p)).id)),
          add: async d => { const r = await F.addDoc(F.collection(fs, p), d); return { id: r.id, path: r.path }; },
          get: async () => wq(await F.getDocs(q())),
          onSnapshot: (next, err) => F.onSnapshot(q(), s => next(wq(s)), e => err && err(e)),
        };
      };
      const db = Object.freeze({ doc, collection: coll });
      const user = Object.freeze({
        id: async () => u.uid, me: async () => ({ id: u.uid, name: u.displayName || '' }),
        isOwner: async () => false, canEdit: async () => false, can: async () => true,
        signOut: () => A.signOut(auth),
      });
      window.__anonSignOut = () => A.signOut(auth).then(() => location.reload());
      return { db, user };
    })();
    ready.catch(e => { console.error('Anon backend', e); ready = null; });
    return ready;
  }

  window.claude = Object.freeze({
    use: async name => {
      if (name !== 'db' && name !== 'user') return null; // 'room' (live typing) not on the public site yet
      try { return (await start())[name]; } catch { return null; }
    },
  });
})();
