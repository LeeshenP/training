const GRADES = ['3','4','4+','5','5+','6A','6A+','6B','6B+','6C','6C+','7A','7A+','7B'];
const LIFTS = ['Back squat','Deadlift','Bench press','Bulgarian split squat','Weighted pull-up','Weighted dip','Row','Calf raise','Hanging leg raise','Core'];
const SKILLS = ['Wall handstand','Wall-facing handstand','Kick-ups','Freestanding handstand','Assisted pistol','Box pistol','Full pistol'];
const PLAN = ['Lower + pistols','Easy run + technique','Rest','Upper + handstand','Rest','Long / quality run','Projecting'];
const TYPES = { strength:'Strength', run:'Run', climb:'Boulder', skill:'Skill', rest:'Rest day', skip:'Skipped' };
const $ = s => document.querySelector(s), view = $('#view');
const esc = v => String(v ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const iso = d => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const today = () => iso(new Date());
const monday = s => { const d = new Date(s + 'T12:00'); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return iso(d); };
const secs = t => /^\d+(:[0-5]?\d){1,2}$/.test(t) ? t.split(':').reduce((a, b) => a * 60 + +b, 0) : 0;
const mmss = s => `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`;
let data = [], tab = 'Home', draft;

// "100x5x3" = 3 sets of 5; "100x5,5,4" = reps per set; ";" separates weights
function sets(text) {
  return text.split(';').filter(p => p.trim()).flatMap(p => {
    const m = p.trim().match(/^(\d+(?:\.\d+)?)\s*x\s*(\d+(?:\s*,\s*\d+)*)(?:\s*x\s*(\d+))?$/i);
    if (!m || +m[3] > 30) throw Error(`Can't read "${p}". Try 100x5x3 or 100x5,5,4`);
    let r = m[2].split(',').map(Number);
    if (m[3]) r = Array(+m[3]).fill(r[0]);
    return r.map(reps => ({ w: +m[1], r: reps }));
  });
}
const lifts = name => data.filter(s => s.type === 'strength').flatMap(s => s.ex.filter(e => e.name.toLowerCase() === name.toLowerCase()).map(e => ({ date: s.date, text: e.sets, all: sets(e.sets) })));
const heavy = l => Math.max(0, ...l.all.filter(x => x.r).map(x => x.w));
const e1rm = l => Math.round(Math.max(0, ...l.all.filter(x => x.r && x.r <= 10).map(x => x.r === 1 ? x.w : x.w * (1 + x.r / 30))));
const of = t => data.filter(s => s.type === t);
const tries = () => of('climb').flatMap(s => s.probs.map(p => ({ ...p, date: s.date, gym: s.gym })));
const rank = g => GRADES.indexOf(g);
const bestGrade = list => list.reduce((a, p) => rank(p.grade) > rank(a) ? p.grade : a, '');

function chart(title, pts, fmt = v => v) {
  if (!pts.length) return `<div class="card">${title}<br><small>No entries yet</small></div>`;
  pts = pts.slice(-26);
  const v = pts.map(p => p[1]), lo = Math.min(...v), range = Math.max(...v) - lo || 1;
  const xy = pts.map((p, i) => [pts.length < 2 ? 150 : i * 300 / (pts.length - 1), 70 - (p[1] - lo) / range * 60]);
  return `<div class="card">${title}: <b>${fmt(v.at(-1))}</b><svg viewBox="0 0 300 80"><polyline fill="none" stroke="var(--blue)" stroke-width="2" points="${xy.join(' ')}"/>${xy.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="var(--blue)"/>`).join('')}</svg><small>${pts[0][0]} to ${pts.at(-1)[0]}. Range ${fmt(lo)} to ${fmt(Math.max(...v))}</small></div>`;
}
const group = (list, key, val) => Object.entries(list.reduce((o, s) => (o[key(s)] = (o[key(s)] || 0) + val(s), o), {})).sort();

function goals() {
  const runs = of('run'), best5 = Math.min(...runs.filter(r => r.km >= 4.95 && r.km <= 5.2).map(r => secs(r.time)));
  const long = Math.max(0, ...runs.map(r => r.km)), kg = n => Math.max(0, ...lifts(n).map(heavy));
  const sent = tries().filter(p => p.sent && rank(p.grade) >= rank('6B')).length;
  const hard = tries().filter(p => rank(p.grade) >= rank('6C')).length;
  const sk = (n, f) => Math.max(0, ...of('skill').filter(s => s.skill === n).map(s => s[f] || 0));
  const hs = sk('Freestanding handstand', 'hold'), pistol = sk('Full pistol', 'reps');
  return [['Half marathon', long / 21.1, `longest ${long} km`], ['5 km under 25:00', 1499 / best5, isFinite(best5) ? `best ${mmss(best5)}` : 'no 5 km yet'],
    ...[['Deadlift', 160], ['Back squat', 120], ['Bench press', 80]].map(([n, t]) => [`${n} ${t} kg`, kg(n) / t, `${kg(n)} kg`]),
    ['V4 comfortably (10 sends at 6B+ or near)', sent / 10, `${sent} sends at 6B or harder`], ['Attempt V5/V6', hard ? 1 : 0, `${hard} problems logged at 6C or harder`],
    ['Freestanding handstand (30 s)', hs / 30, `${hs} s`], ['Full pistol (5 reps)', pistol / 5, `${pistol} reps`]];
}

const views = {
  Home() {
    const start = monday(today()), wk = data.filter(s => monday(s.date) === start), real = wk.filter(s => TYPES[s.type] && !['rest','skip'].includes(s.type));
    const n = t => wk.filter(s => s.type === t).length, now = (new Date().getDay() + 6) % 7;
    const days = 'MTWTFSS'.split('').map((d, i) => { const x = new Date(start + 'T12:00'); x.setDate(x.getDate() + i); return `<div class="${real.some(s => s.date === iso(x)) ? 'done' : ''} ${i === now ? 'today' : ''}">${d}<br>${x.getDate()}</div>`; }).join('');
    const prs = ['Back squat','Deadlift','Bench press','Weighted pull-up','Weighted dip'].flatMap(name => { let b = 0, last; lifts(name).sort((a, c) => a.date.localeCompare(c.date)).forEach(l => { if (heavy(l) > b) { b = heavy(l); last = [l.date, `${name} ${b} kg`]; } }); return last ? [last] : []; });
    const sends = tries().filter(p => p.sent), g = bestGrade(sends); if (g) prs.push([sends.filter(p => p.grade === g).map(p => p.date).sort()[0], `First ${g} send`]);
    return `<h1>Week of ${start.slice(5)}</h1><div class="week">${days}</div><div class="card">Today: <b>${PLAN[now]}</b><br><small>${PLAN.map((p, i) => 'Mon Tue Wed Thu Fri Sat Sun'.split(' ')[i] + ' ' + p).join('<br>')}</small></div>
    <div class="card">${real.length} sessions, ${wk.reduce((a, s) => a + (s.type === 'run' ? s.km : 0), 0).toFixed(1)} km run, ${n('strength')} strength, ${n('climb')} climbing</div><button data-go="Log">Log a session</button>
    <h2>2027 goals</h2>${goals().map(([a, p, t]) => `<div class="card">${a}<progress value="${Math.min(1, p || 0)}"></progress><small>${t}</small></div>`).join('')}
    <h2>Recent records</h2>${prs.sort().reverse().slice(0, 4).map(p => `<div class="card">${p[1]} <small>${p[0]}</small></div>`).join('') || '<small>Log a session to see records.</small>'}`;
  },
  Log() {
    const d = draft ||= { type: 'strength', date: today() };
    const f = (n, label, v = d[n], mode = 'text') => `<label><small>${label}</small><input name="${n}" inputmode="${mode}" value="${esc(v)}"></label>`;
    const pick = (n, list, v) => `<select name="${n}">${list.map(o => `<option ${o === v ? 'selected' : ''}>${o}</option>`).join('')}</select>`;
    let body = '';
    if (d.type === 'strength') body = `<datalist id="lifts">${[...new Set([...LIFTS, ...of('strength').flatMap(s => s.ex.map(e => e.name))])].map(n => `<option value="${esc(n)}">`).join('')}</datalist>` +
      (d.ex ||= [{}]).map(e => `<div class="card ex"><input list="lifts" name="name" placeholder="Exercise (or type a new one)" value="${esc(e.name)}"><input name="sets" placeholder="kg x reps x sets: 100x5x3" value="${esc(e.sets)}"><input name="rpe" placeholder="RPE or RIR (optional)" value="${esc(e.rpe)}"></div>`).join('') + '<button class="alt" data-add="ex">Add exercise</button>';
    if (d.type === 'run') body = pick('kind', ['Easy','Long','Tempo','Intervals','Recovery'], d.kind) + f('km', 'Distance (km)', d.km, 'decimal') + f('time', 'Duration (mm:ss or h:mm:ss)') + `<div class="row">${f('hr', 'Avg HR', d.hr, 'numeric')}${f('maxhr', 'Max HR', d.maxhr, 'numeric')}</div><div class="row">${f('elev', 'Climb (m)', d.elev, 'numeric')}${f('effort', 'Effort 1–10', d.effort, 'numeric')}</div>`;
    if (d.type === 'climb') body = f('gym', 'Gym', d.gym ?? of('climb').at(-1)?.gym) + f('mins', 'Minutes', d.mins, 'numeric') +
      `<datalist id="probs">${[...new Set(tries().map(p => p.name).filter(Boolean))].map(n => `<option value="${esc(n)}">`).join('')}</datalist>` +
      (d.probs ||= [{}]).map(p => `<div class="card pr"><input list="probs" name="name" placeholder="Problem name (reuse to track it)" value="${esc(p.name)}"><div class="row">${pick('grade', GRADES, p.grade || '5')}<input name="tries" inputmode="numeric" placeholder="Attempts" value="${esc(p.tries || 1)}">${pick('state', ['Sent','Project','Not sent'], p.state)}</div><input name="beta" placeholder="Hard moves, beta" value="${esc(p.beta)}"></div>`).join('') + '<button class="alt" data-add="probs">Add problem</button>';
    if (d.type === 'skill') body = pick('skill', SKILLS, d.skill) + `<div class="row">${f('nsets', 'Sets', d.nsets, 'numeric')}${f('reps', 'Best reps', d.reps, 'numeric')}${f('hold', 'Best hold (s)', d.hold, 'numeric')}</div>` + f('help', 'Assistance (band, wall, box height)');
    return `<h1>${d.id ? 'Edit session' : 'Log'}</h1><select name="type">${Object.entries(TYPES).map(([k, v]) => `<option value="${k}" ${k === d.type ? 'selected' : ''}>${v}</option>`).join('')}</select><input type="date" name="date" value="${d.date}">${body}<textarea name="notes" placeholder="Notes and technique observations">${esc(d.notes)}</textarea><button data-save>Save session</button><button class="alt" data-new>Clear form</button>`;
  },
  History() {
    const line = s => s.type === 'strength' ? s.ex.map(e => `${e.name} ${e.sets}`).join('; ') : s.type === 'run' ? `${s.kind} ${s.km} km in ${s.time}, ${mmss(secs(s.time) / s.km)}/km` : s.type === 'climb' ? s.probs.map(p => `${p.grade} ${p.name} (${p.state}, ${p.tries})`).join('; ') : s.type === 'skill' ? `${s.skill}: ${s.reps || 0} reps, ${s.hold || 0} s` : '';
    const byName = {}; tries().filter(p => p.name).sort((a, b) => a.date.localeCompare(b.date)).forEach(p => (byName[`${p.name} (${p.gym || 'gym'})`] ||= []).push(p));
    const proj = Object.entries(byName).filter(([, l]) => l.some(p => p.state === 'Project'));
    return `<h1>History</h1><h2>Projects</h2>${proj.map(([n, l]) => `<details class="card"><summary>${esc(n)} ${l.at(-1).grade}, ${l.at(-1).state}, ${l.reduce((a, p) => a + p.tries, 0)} attempts</summary>${l.map(p => `<p><small>${p.date}: ${p.tries} tries, ${p.state}. ${esc(p.beta)}</small></p>`).join('')}</details>`).join('') || '<small>Mark a named problem as Project to track it.</small>'}
    <h2>Sessions</h2>${[...data].sort((a, b) => b.date.localeCompare(a.date)).map(s => `<div class="card"><b>${TYPES[s.type]}</b> <small>${s.date}</small><br>${esc(line(s))}<br><small>${esc(s.notes)}</small><div class="row">${['Edit','Copy','Delete'].map(a => `<button class="alt" data-act="${a}" data-id="${esc(s.id)}">${a}</button>`).join('')}</div></div>`).join('')}`;
  },
  Progress() {
    const by = [...data].sort((a, b) => a.date.localeCompare(b.date)), runs = by.filter(s => s.type === 'run'), done = by.filter(s => ['strength','run','climb'].includes(s.type));
    const lift = n => lifts(n).sort((a, b) => a.date.localeCompare(b.date));
    const names = [...new Set([...LIFTS.slice(0, 3), ...of('strength').flatMap(s => s.ex.map(e => e.name))])];
    const sent = tries().filter(p => p.sent);
    return `<h1>Progress</h1><h2>Running</h2>${chart('Weekly km', group(runs, s => monday(s.date), s => s.km), v => v.toFixed(1))}${chart('5 km time', runs.filter(r => r.km >= 4.95 && r.km <= 5.2).map(r => [r.date, secs(r.time)]), mmss)}${chart('Longest run per week (km)', Object.entries(runs.reduce((o, r) => (o[monday(r.date)] = Math.max(o[monday(r.date)] || 0, r.km), o), {})))}${chart('Pace per km (lower is faster)', runs.map(r => [r.date, secs(r.time) / r.km]), mmss)}
    <h2>Strength</h2>${names.map(n => /pull-up|dip/i.test(n) ? chart(esc(n) + ' added kg', lift(n).map(l => [l.date, heavy(l)])) : lift(n).length ? chart(esc(n) + ' estimated 1RM', lift(n).map(l => [l.date, e1rm(l)])) : '').join('')}
    <h2>Climbing</h2><div class="card">Highest send: <b>${bestGrade(sent) || 'none yet'}</b><br><small>${GRADES.map(g => [g, sent.filter(p => p.grade === g).length]).filter(x => x[1]).map(([g, n]) => `${g}: ${n} sent`).join('<br>')}</small></div>${chart('Sessions per month', group(by.filter(s => s.type === 'climb'), s => s.date.slice(0, 7), () => 1))}
    <div class="card">Completed projects<br><small>${sent.filter(p => tries().some(q => q.name && q.name === p.name && q.gym === p.gym && q.state === 'Project')).map(p => `${p.date} ${esc(p.name)} ${p.grade}`).join('<br>') || 'None yet'}</small></div>
    <h2>Skills</h2>${chart('Freestanding hold (s)', by.filter(s => s.skill === 'Freestanding handstand' && s.type === 'skill').map(s => [s.date, s.hold || 0]))}${chart('Pistol stage (1 assisted, 2 box, 3 full)', by.filter(s => s.type === 'skill' && /pistol/i.test(s.skill)).map(s => [s.date, SKILLS.indexOf(s.skill) - 3]))}
    <h2>Consistency</h2>${chart('Sessions per week (6 planned)', group(done, s => monday(s.date), () => 1))}${chart('Sessions per month', group(done, s => s.date.slice(0, 7), () => 1))}`;
  },
  Data() {
    const last = localStorage.getItem('backup');
    return `<h1>Your data</h1><div class="card">${data.length} sessions on this device.<br><small>Last backup: ${last || 'never'}</small></div><button data-json>Back up (JSON)</button><button class="alt" data-csv>Export CSV</button><label class="card" style="display:block">Restore from a backup<input type="file" id="file" accept=".json,application/json"></label><small>Restore adds and updates sessions. It never deletes any.</small>`;
  }
};

function render() {
  view.innerHTML = views[tab]();
  $('#nav').innerHTML = Object.keys(views).map(t => `<button data-go="${t}" class="${t === tab ? 'on' : ''}">${t}</button>`).join('');
}
function read() {
  view.querySelectorAll(':scope > [name], :scope > label > [name], :scope > .row [name]').forEach(el => draft[el.name] = el.value);
  const cards = c => [...view.querySelectorAll(c)].map(card => Object.fromEntries([...card.querySelectorAll('[name]')].map(el => [el.name, el.value.trim()])));
  if (view.querySelector('.ex')) draft.ex = cards('.ex');
  if (view.querySelector('.pr')) draft.probs = cards('.pr');
}
// Used by both Save and Restore, so bad data never reaches the database
function clean(d) {
  const s = { id: String(d.id || Date.now() + '-' + Math.random().toString(36).slice(2)), type: d.type, date: d.date, notes: String(d.notes || '') };
  const num = (v, label) => { const n = Number(v || 0); if (!(n >= 0 && n < 100000)) throw Error(label + ' must be a positive number'); return n; };
  if (!TYPES[s.type] || !/^\d{4}-\d\d-\d\d$/.test(s.date)) throw Error('Choose a type and date');
  if (s.type === 'strength') { s.ex = (d.ex || []).filter(e => e.name || e.sets).map(e => { if (!e.name || !sets(e.sets || '').length) throw Error('Each exercise needs a name and sets'); return { name: String(e.name), sets: String(e.sets), rpe: String(e.rpe || '') }; }); if (!s.ex.length) throw Error('Add an exercise'); }
  if (s.type === 'run') { Object.assign(s, { kind: esc(d.kind), km: num(d.km, 'Distance'), time: String(d.time) }); ['hr','maxhr','elev','effort'].forEach(k => s[k] = num(d[k], k)); if (!s.km || !secs(s.time)) throw Error('Enter distance and duration (mm:ss)'); }
  if (s.type === 'climb') Object.assign(s, { gym: String(d.gym || ''), mins: num(d.mins, 'Minutes'), probs: (d.probs || []).map(p => { if (rank(p.grade) < 0) throw Error('Unknown grade'); const state = ['Sent','Project'].includes(p.state) ? p.state : 'Not sent'; return { name: String(p.name || ''), grade: p.grade, tries: num(p.tries, 'Attempts'), state, sent: state === 'Sent', beta: String(p.beta || '') }; }) });
  if (s.type === 'skill') { if (!SKILLS.includes(d.skill)) throw Error('Choose a skill'); Object.assign(s, { skill: d.skill, help: String(d.help || '') }); ['nsets','reps','hold'].forEach(k => s[k] = num(d[k], k)); }
  return s;
}
async function give(name, text, type) {
  const file = new File([text], name, { type });
  if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] });
  else { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click(); }
}
function csv() {
  const rows = [['date','type','item','weight_kg','reps','rpe_rir','km','duration','avg_hr','max_hr','elev_m','effort','grade','attempts','result','hold_s','sets','assistance','gym','minutes','detail','notes']];
  data.forEach(s => {
    const add = o => rows.push(rows[0].map(k => ({ date: s.date, type: s.type, notes: s.notes, ...o })[k] ?? ''));
    if (s.type === 'strength') s.ex.forEach(e => sets(e.sets).forEach(x => add({ item: e.name, weight_kg: x.w, reps: x.r, rpe_rir: e.rpe })));
    else if (s.type === 'climb') (s.probs.length ? s.probs : [{}]).forEach(p => add({ item: p.name, grade: p.grade, attempts: p.tries, result: p.state, detail: p.beta, gym: s.gym, minutes: s.mins }));
    else add({ item: s.kind || s.skill, km: s.km, duration: s.time, avg_hr: s.hr, max_hr: s.maxhr, elev_m: s.elev, effort: s.effort, reps: s.reps, hold_s: s.hold, sets: s.nsets, assistance: s.help });
  });
  return rows.map(r => r.map(v => `"${String(v).replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`).join(',')).join('\r\n');
}
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  const x = b.dataset;
  try {
    if (tab === 'Log') read();
    if (x.go) tab = x.go;
    else if ('add' in x) draft[x.add].push({});
    else if ('new' in x) { if (!confirm('Clear this form?')) return; draft = null; }
    else if ('save' in x) { await DB.put([clean(draft)]); data = await DB.all(); draft = null; tab = 'History'; }
    else if (x.act) {
      const s = data.find(i => i.id === x.id);
      if (x.act === 'Delete') { if (!confirm(`Permanently delete ${TYPES[s.type]} on ${s.date}?`)) return; await DB.del(s.id); data = await DB.all(); }
      else { draft = structuredClone(s); if (x.act === 'Copy') { delete draft.id; draft.date = today(); } tab = 'Log'; }
    }
    else if ('json' in x) { await give(`training-${today()}.json`, JSON.stringify({ app: 'training', version: 1, sessions: data }), 'application/json'); localStorage.setItem('backup', today()); }
    else if ('csv' in x) await give(`training-${today()}.csv`, csv(), 'text/csv');
    render(); if (x.go) scrollTo(0, 0);
  } catch (err) { if (err.name !== 'AbortError') alert(err.message); }
});
view.addEventListener('change', async e => {
  if (e.target.name === 'type') { read(); render(); }
  if (e.target.id !== 'file') return;
  try {
    const j = JSON.parse(await e.target.files[0].text());
    if (j.app !== 'training' || !Array.isArray(j.sessions)) throw Error('This is not a training backup');
    const list = j.sessions.map(clean);
    if (!confirm(`Restore ${list.length} sessions? Matching sessions will be overwritten.`)) return;
    await DB.put(list); data = await DB.all(); render(); alert('Restored');
  } catch (err) { alert('Nothing restored: ' + err.message); }
});
DB.all().then(d => { data = d; render(); }).catch(err => view.textContent = 'Could not open the database: ' + err);
navigator.storage?.persist?.();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
