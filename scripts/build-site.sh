#!/usr/bin/env bash
# Builds the public web version of Anon into ./site (served by GitHub Pages from the gh-pages branch).
# index.html stays the single source; this only injects the Firebase stand-in and swaps Claude wording.
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf site && mkdir -p site
cp web/firebase-config.js web/firebase-shim.js site/
python3 - <<'PY'
s=open('index.html').read()
inj='<script src="firebase-config.js"></script>\n<script src="firebase-shim.js"></script>\n'
assert '<head>' in s; s=s.replace('<head>','<head>\n'+inj,1)
reps=[("const WEB='https://claude.ai/artifact/9S6vo5sqSKc4ayAFgsWoSQ'","const WEB=location.origin+location.pathname.replace(/index\\.html$/,'')"),
 ("Your Anon account is your Claude sign-in, so it follows you to any device.","Your Anon account is your Google sign-in, so it follows you to any device."),
 ("'Signed in with Claude'","'Signed in with Google'"),
 ("localStorage.removeItem('anon.user')}catch{}","localStorage.removeItem('anon.user')}catch{};window.__anonSignOut?.();"),
 ("Open Anon on claude.ai while signed in, then try again.","Check your connection, then try again.")]
for a,b in reps:
    n=s.count(a)
    if n==0: print('build: not found (skipped):',a[:60])
    s=s.replace(a,b)
open('site/index.html','w').write(s)
PY
touch site/.nojekyll
echo "built site/"
