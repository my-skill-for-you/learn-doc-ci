const $ = s => document.querySelector(s), app = $('#app');
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const day = (off = 0) => { const d = new Date(); d.setDate(d.getDate() + off); return d.toLocaleDateString('en-CA'); };
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const CATS = {d:['Dockerfile Builder','Instruction order and caching'],c:['Docker Commands','Type and sequence the CLI'],y:['Compose Builder','YAML structure and compose commands'],n:['Networking Basics','Ports and service names'],g:['GitHub Actions CI','Workflow hierarchy, plus a little CD'],w:['DevOps Workflow','Code to merge to deploy'],m:['Mixed Revision','Everything together']};
const MODES = {a:'Arrange the blocks',f:'Fill the blanks',r:'Recall the command',x:'Fix the config'};
const LV = ['', 'Easy', 'Medium', 'Hard'];

const Q = [];
BANK.forEach(([c,t,d,task,code,why,tip], i) => {
  (t === 'b' ? ['a','f'] : [t]).forEach(k => Q.push({id:i+k, c, t:k, d, task, code, why, tip}));
});

const GLOSS = [
  [/^FROM/m,'FROM: the base image'],[/^WORKDIR/m,'WORKDIR: folder for later instructions'],[/^COPY/m,'COPY: files from build context into the image'],[/^RUN/m,'RUN: executes while building'],[/^EXPOSE/m,'EXPOSE: documents the listening port'],[/^ENV/m,'ENV: sets an environment variable'],[/^CMD/m,'CMD: default start command or arguments'],[/^ENTRYPOINT/m,'ENTRYPOINT: the fixed executable'],
  [/docker build/,'docker build: makes an image'],[/docker run/,'docker run: creates and starts a container'],[/ -p /,'-p host:container publishes a port'],[/ -d /,'-d: run in the background'],
  [/services:/,'services: the containers in the app'],[/build:/,'build: folder to build from'],[/image:/,'image: image name and tag'],[/volumes:/,'volumes: persistent or shared files'],[/depends_on/,'depends_on: startup order'],
  [/^on:/m,'on: events that trigger the workflow'],[/jobs:/,'jobs: the units of work'],[/runs-on/,'runs-on: the runner machine'],[/steps:/,'steps: ordered tasks in a job'],[/uses:/,'uses: run a published action'],[/with:/,'with: inputs for an action'],[/needs:/,'needs: wait for another job']
];

const fresh = {att:0,ok:0,xp:0,streak:0,best:0,last:'',seen:{},wrong:[],daily:null,runs:[],cat:{},lvl:{},pick:0};
let S = fresh;
try { S = {...fresh, ...JSON.parse(localStorage.getItem('arcade'))}; } catch {}
const save = () => { try { localStorage.setItem('arcade', JSON.stringify(S)); } catch {} };
const streakNow = () => S.last === day() || S.last === day(-1) ? S.streak : 0;
const answer = q => q.t === 'x' ? q.code[1] : q.code.replace(/[«»]/g, '').split(' || ')[0];

// Prefer unseen or long-unseen questions; the random part prevents a fixed order
function choose(pool, n, target) {
  return pool.map(q => ({q, s:(S.seen[q.id] || 0) / 1 + Math.random() * 864e5 + (target ? Math.abs(q.d - target) * 2592e5 : 0)}))
    .sort((a, b) => a.s - b.s).slice(0, n).map(o => o.q);
}
const level = c => S.pick || (S.lvl[c]?.d || 1);

let game;
function start(filter, title, cat) {
  let pool = Q.filter(filter);
  if (S.pick) pool = pool.filter(q => q.d === S.pick);
  if (!pool.length) return alert('No challenges at this level. Choose another level.');
  game = {title, ids:choose(pool, 8, level(cat)).map(q => q.id), i:0, score:0, combo:0};
  show();
}

function daily() {
  if (!S.daily || S.daily.date !== day()) {
    const used = [], take = (f, n) => choose(Q.filter(q => f(q) && !used.includes(q.id)), n).forEach(q => used.push(q.id));
    ['d','c','y','g'].forEach(c => take(q => q.c === c && q.t !== 'x', 2));
    take(q => q.t === 'x', 1); take(() => true, 1);
    S.daily = {date:day(), title:'Daily Challenge', ids:used, i:0, score:0, combo:0, daily:true};
    save();
  }
  game = S.daily;
  if (game.solved === game.i) { game.i++; save(); }
  game.i < game.ids.length ? show() : finish();
}

function home() {
  const acc = S.att ? Math.round(S.ok / S.att * 100) : 0, dl = S.daily?.date === day() ? S.daily : null;
  const stat = (v, l) => `<div><b>${v}</b><span>${l}</span></div>`;
  app.innerHTML = `<section class="daily"><div><h1>${dl && dl.i >= 10 ? 'Today’s practice is done ✓' : 'Today’s 10 challenges'}</h1><p>${dl ? dl.i + ' of 10 finished' : 'About 10–15 minutes'}</p></div><button class="main" data-go="daily">${dl ? (dl.i >= 10 ? 'View result' : 'Resume') : 'Start Daily Challenge'}</button></section>
  <div class="stats">${stat(S.att,'attempted')}${stat(S.ok,'correct')}${stat(acc+'%','accuracy')}${stat(streakNow(),'day streak')}${stat(S.best,'best streak')}${stat(S.xp,'XP')}${stat(S.last || 'Never','last practice')}</div>
  <div class="row"><label>Level <select id="pick">${['Auto','Easy','Medium','Hard'].map((l,i) => `<option value="${i}" ${S.pick == i ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
  <button data-go="review" ${S.wrong.length ? '' : 'disabled'}>Revise mistakes (${S.wrong.length})</button>
  <button data-go="reset">Reset progress</button></div>
  <h2>Practice by topic</h2><div class="cards">${Object.entries(CATS).map(([k,[n,d]]) => {
    const list = Q.filter(q => k === 'm' || q.c === k), c = S.cat[k] || [0,0];
    return `<button class="card ${k}" data-cat="${k}"><b>${n}</b><span>${d}</span><small>${list.length} challenges, ${S.pick ? LV[S.pick] : k === 'm' ? 'Easy to Hard' : 'now ' + LV[level(k)]}</small>${k !== 'm' ? `<progress max="100" value="${c[0] ? c[1]/c[0]*100 : 0}" title="accuracy"></progress>` : ''}</button>`; }).join('')}</div>
  <h2>Practice by game mode</h2><div class="row">${Object.entries(MODES).map(([k,n]) => `<button data-mode="${k}">${n}</button>`).join('')}<button data-go="flow">Complete the workflow</button></div>
  <h2>Your best sessions</h2>${S.runs.length ? '<ol>' + S.runs.map(r => `<li>${r.xp} XP, ${esc(r.title)}, ${r.date}</li>`).join('') + '</ol>' : '<p>Finish a session to set your first record.</p>'}`;
  $('#pick').onchange = e => { S.pick = +e.target.value; save(); home(); };
  hud();
}
const hud = () => $('#hud').textContent = `${S.xp} XP, ${streakNow()} day streak`;

let cur, state;
function show() {
  cur = Q.find(q => q.id === game.ids[game.i]);
  if (!cur) { game.i++; return game.i < game.ids.length ? show() : finish(); }
  state = {tried:false, hint:false, won:false};
  S.seen[cur.id] = Date.now(); save();
  let body = '';
  if (cur.t === 'a') {
    const lines = cur.code.replace(/[«»]/g,'').split('\n').filter(Boolean);
    let mix; do mix = shuffle(lines); while (mix.join() === lines.join());
    state.lines = lines;
    body = `<ul id="blocks">${mix.map(l => `<li data-v="${esc(l)}"><i title="Drag">⠿</i><code>${esc(l)}</code><button data-mv="-1" aria-label="Move up">↑</button><button data-mv="1" aria-label="Move down">↓</button></li>`).join('')}</ul>`;
  } else if (cur.t === 'f') {
    state.blanks = [];
    body = '<pre>' + cur.code.split(/«(.*?)»/).map((p,i) => i % 2 ? (state.blanks.push(p), `<input aria-label="blank" size="${p.length+2}" autocomplete="off" autocapitalize="off" spellcheck="false">`) : esc(p)).join('') + '</pre>';
  } else if (cur.t === 'r') body = '<input id="cmd" placeholder="Type your answer" autocomplete="off" autocapitalize="off" spellcheck="false">';
  else body = `<textarea id="fix" rows="${cur.code[1].split('\n').length+2}" spellcheck="false">${esc(cur.code[0])}</textarea>`;
  app.innerHTML = `<div class="row"><button data-go="home">Back</button><span>${esc(game.title)}: ${game.i+1} of ${game.ids.length}</span></div><progress max="${game.ids.length}" value="${game.i}"></progress>
  <section class="play"><small>${MODES[cur.t]}, ${LV[cur.d]}</small><h2>${esc(cur.task)}</h2>${cur.t === 'a' ? '<p>Drag by the dotted handle or use the arrows. Use the order from your notes.</p>' : ''}${body}<p id="msg" role="status"></p>
  <div class="row"><button class="main" data-go="check">Check answer</button><button data-go="hint">Hint</button><button data-go="skip">Skip</button></div></section><div id="explain"></div>`;
  app.querySelector('input,textarea')?.focus();
  hud(); scrollTo(0,0);
}

// Normalise commands: spacing, long flags, -dp, and flag order
function canon(s) {
  s = s.trim().replace(/^\$\s*/,'').replace(/\s+/g,' ').replace('docker-compose','docker compose').replace(/--detach\b/,'-d').replace(/--publish[ =]/g,'-p ').replace(/--tag[ =]/g,'-t ').replace(/--volume[ =]/g,'-v ').replace(/--force\b/,'-f').replace(/(--network|--name)=/g,'$1 ').replace(/ -dp /,' -d -p ').replace(/"/g,'');
  const w = s.split(' '), build = w[1] === 'build', flags = [], rest = [];
  if (w[0] !== 'docker' || !['run','build'].includes(w[1])) return w;
  for (let i = 2; i < w.length; i++) {
    if (w[i][0] === '-' && (build || !rest.length)) flags.push(['-p','-t','-v','-e','--name','--network'].includes(w[i]) ? w[i] + ' ' + w[++i] : w[i]);
    else rest.push(w[i]);
  }
  return [w[0], w[1], ...flags.sort(), ...rest];
}
const sameCmd = (a, b) => { const x = canon(a), y = canon(b); return x.length === y.length && y.every((t,i) => t === x[i] || /^<.*>$/.test(t) && /^[^-]/.test(x[i])); };
const tidy = s => s.split('\n').map(l => l.trimEnd()).filter(l => l && !l.trim().startsWith('#')).join('\n');

function check() {
  if (state.won) return;
  let ok;
  if (cur.t === 'a') {
    const li = [...app.querySelectorAll('#blocks li')];
    li.forEach((el,i) => el.className = el.dataset.v === state.lines[i] ? 'good' : 'bad');
    ok = li.every(el => el.className === 'good');
  } else if (cur.t === 'f') {
    const inp = [...app.querySelectorAll('pre input')];
    inp.forEach((el,i) => el.className = el.value.trim().replace(/:$/,'') === state.blanks[i] ? 'good' : 'bad');
    ok = inp.every(el => el.className === 'good');
  } else if (cur.t === 'r') ok = cur.code.split(' || ').some(a => sameCmd($('#cmd').value, a));
  else ok = tidy($('#fix').value) === tidy(cur.code[1]);

  if (!state.tried) record(ok);
  if (ok) {
    state.won = true; game.solved = game.i; game.score++; game.combo++;
    let xp = cur.d * 10 + Math.min(game.combo - 1, 5) * 5;
    if (state.tried) xp = cur.d * 5;
    if (state.hint) xp = Math.ceil(xp / 2);
    S.xp += xp; game.xp = (game.xp || 0) + xp;
    $('#msg').innerHTML = `<b class="win">Correct! +${xp} XP</b>`;
    app.querySelector('[data-go=check]').textContent = 'Solved';
    app.querySelector('[data-go=skip]').textContent = 'Next question';
  } else {
    game.combo = 0;
    $('#msg').innerHTML = `<b class="lose">Not yet.</b> ${cur.t === 'a' || cur.t === 'f' ? 'Red items are wrong. ' : ''}Study the answer below, then edit yours and check again.`;
  }
  state.tried = true; save(); hud(); explain();
}

function record(ok) {
  if (S.last !== day()) { S.streak = S.last === day(-1) ? S.streak + 1 : 1; S.last = day(); S.best = Math.max(S.best, S.streak); }
  S.att++; if (ok) S.ok++;
  const c = S.cat[cur.c] ||= [0,0]; c[0]++; if (ok) c[1]++;
  const l = S.lvl[cur.c] ||= {d:1, run:0};
  l.run = ok ? Math.max(l.run,0) + 1 : Math.min(l.run,0) - 1;
  if (l.run >= 3) { l.d = Math.min(3, l.d+1); l.run = 0; }
  if (l.run <= -2) { l.d = Math.max(1, l.d-1); l.run = 0; }
  S.wrong = S.wrong.filter(id => id !== cur.id); if (!ok) S.wrong.push(cur.id);
}

function explain() {
  const a = answer(cur), g = GLOSS.filter(([r]) => r.test(a)).map(x => `<li>${esc(x[1])}</li>`).join('');
  const ex = {d:'docker build -t my-app:1.0 .',c:'docker ps -a  # check what is running or stopped',y:'docker compose up -d  # then: docker compose ps',n:'Inside Compose: http://counter:5001',g:'Push to main, then open the Actions tab to watch the job.',w:'A red check blocks your confidence to merge: read its log first.'}[cur.c];
  $('#explain').innerHTML = `<section class="play"><h3>Correct answer</h3><pre>${esc(a)}</pre><h3>Why</h3><p>${esc(cur.why)}</p>${g ? `<h3>What each part does</h3><ul>${g}</ul>` : ''}<h3>Practical example</h3><p><code>${esc(ex)}</code></p><p class="tip">Remember: ${esc(cur.tip)}</p></section>`;
}

function hint() {
  state.hint = true;
  const a = answer(cur);
  $('#msg').textContent = cur.t === 'a' ? 'Hint: the first block is “' + state.lines[0].trim() + '”'
    : cur.t === 'f' ? 'Hint, first letters: ' + state.blanks.map(b => b[0] + '…').join('  ')
    : cur.t === 'r' ? 'Hint: starts with “' + a.split(' ').slice(0, 2).join(' ') + '” and has ' + a.split(' ').length + ' parts'
    : 'Hint: ' + cur.why.split(/[.;:]/)[0];
}

function finish() {
  if (!game.saved) {
    game.saved = true;
    S.runs = [...S.runs, {xp:game.xp || 0, title:game.title, date:day()}].sort((a,b) => b.xp - a.xp).slice(0,5);
    save();
  }
  app.innerHTML = `<section class="play"><h1 class="win">Session complete</h1><p>${game.score} of ${game.ids.length} solved, ${game.xp || 0} XP earned.</p><button class="main" data-go="home">Back to dashboard</button></section>`;
  hud();
}

const move = (li, dir) => { const o = dir < 0 ? li.previousElementSibling : li.nextElementSibling; if (o) dir < 0 ? o.before(li) : o.after(li); };
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const {go, cat, mode, mv} = b.dataset;
  if (mv) move(b.parentElement, +mv);
  if (cat) start(q => cat === 'm' || q.c === cat, CATS[cat][0], cat);
  if (mode) start(q => q.t === mode, MODES[mode]);
  if (go === 'home') home();
  if (go === 'daily') daily();
  if (go === 'flow') start(q => q.c === 'w', 'Complete the workflow', 'w');
  if (go === 'review') { game = {title:'Revise mistakes', ids:shuffle(S.wrong).slice(0,10), i:0, score:0, combo:0}; show(); }
  if (go === 'check') check();
  if (go === 'hint') hint();
  if (go === 'skip') {
    if (!state.won && !state.tried) { game.combo = 0; if (!S.wrong.includes(cur.id)) S.wrong.push(cur.id); }
    game.i++; save(); game.i < game.ids.length ? show() : finish();
  }
  if (go === 'reset' && confirm('Erase all progress?')) { S = JSON.parse(JSON.stringify({...fresh, seen:{}, wrong:[], runs:[], cat:{}, lvl:{}})); save(); home(); }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') check(); });

// Pointer-based dragging works with both mouse and touch
document.addEventListener('pointerdown', e => {
  if (!e.target.matches('#blocks i')) return;
  e.preventDefault();
  const li = e.target.parentElement; li.classList.add('drag');
  const drag = ev => {
    const over = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('#blocks li');
    if (over && over !== li) ev.clientY < over.getBoundingClientRect().top + over.offsetHeight / 2 ? over.before(li) : over.after(li);
    if (ev.clientY < 60) scrollBy(0,-12); if (ev.clientY > innerHeight - 60) scrollBy(0,12);
  };
  const drop = () => { li.classList.remove('drag'); removeEventListener('pointermove', drag); removeEventListener('pointerup', drop); removeEventListener('pointercancel', drop); };
  addEventListener('pointermove', drag); addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
});
home();
