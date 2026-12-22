const JOBS = {"domestic-cleaning": {"n": "Domestic cleaning", "steps": [["Bedrooms", 0, 8, 3], ["Bathrooms", 1, 6, 1]], "pick": null, "tasks": ["Kitchen", "Bathrooms", "Hoovering and mopping", "Dusting", "Skirting boards and doors", "Inside the oven", "Inside the fridge", "Changing the beds"], "freq": ["One-off", "Weekly", "Fortnightly", "Monthly"]}, "window-cleaning": {"n": "Window cleaning", "steps": [], "pick": ["Building", ["House", "Flat", "Shop or office", "Something else"]], "tasks": ["Outside glass", "Inside glass", "Frames and sills", "Doors", "Conservatory"], "freq": ["One-off", "Weekly", "Fortnightly", "Monthly"]}, "office-cleaning": {"n": "Office cleaning", "steps": [], "pick": ["People in the office", ["Up to 10", "11 to 50", "More than 50"]], "tasks": ["Desks and surfaces", "Kitchen", "Toilets", "Floors", "Bins and recycling", "Meeting rooms", "Reception", "Inside windows"], "freq": ["One-off", "Weekly", "A few times a week", "Every working day"]}, "commercial-cleaning": {"n": "Commercial cleaning", "steps": [], "pick": ["Premises", ["Showroom", "Shop", "Shared areas", "Something else"]], "tasks": ["Customer areas", "Entrance and glass doors", "Floors", "Toilets", "Staff room", "Bins and recycling", "Inside windows"], "freq": ["One-off", "Weekly", "A few times a week", "Every working day"]}, "end-of-tenancy-hmo": {"n": "End of tenancy and HMO", "steps": [["Bedrooms", 0, 12, 2], ["Bathrooms", 1, 8, 1]], "pick": null, "tasks": ["Kitchen and cupboards", "Oven", "Fridge and freezer", "Bathrooms", "Floors", "Skirting boards and doors", "Inside windows", "Shared hallways"], "freq": ["One-off", "Several properties", "Regular contract"]}, "post-construction-cleaning": {"n": "Post-construction cleaning", "steps": [], "pick": ["Type of job", ["Extension or refit", "New home", "Shop or office", "Larger site"]], "tasks": ["Debris cleared", "Dust from every surface", "Windows and frames", "Floors", "Kitchens and bathrooms", "Stickers and film removed"], "freq": ["One-off", "In stages"]}};
// Optional guide prices. Leave as null until DCS supplies its rates, for example:
// {'domestic-cleaning': {base: 0, Bedrooms: 0, Bathrooms: 0}}
const RATES = null;

// Office hours in minutes after midnight, 0 = Sunday. Keep in step with the table and JSON-LD.
const W = [[510, 990]], HOURS = {0: [], 1: W, 2: W, 3: W, 4: W, 5: W, 6: []};
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
function clock(m) {
  const h = Math.floor(m / 60), min = m % 60;
  return (h % 12 || 12) + (min ? ':' + String(min).padStart(2, '0') : '') + (h < 12 ? 'am' : 'pm');
}
function openStatus(date = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {timeZone: 'Europe/London', weekday: 'long', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'}).formatToParts(date).map(x => [x.type, x.value]));
  const day = DAYS.indexOf(p.weekday), now = Number(p.hour) * 60 + Number(p.minute);
  const cur = HOURS[day].find(([a, b]) => now >= a && now < b);
  if (cur) return {open: true, text: 'Office open until ' + clock(cur[1])};
  for (let i = 0; i <= 7; i++) {
    const d = (day + i) % 7, next = HOURS[d].find(([a]) => i > 0 || a > now);
    if (next) return {open: false, text: 'Office opens ' + (i === 0 ? 'today' : i === 1 ? 'tomorrow' : DAYS[d]) + ' at ' + clock(next[0])};
  }
}
const st = openStatus();
document.querySelectorAll('.status').forEach(el => { el.classList.toggle('open', st.open); el.lastElementChild.textContent = st.text; });

// Job sheet
let uid = 0;
document.querySelectorAll('.builder').forEach(root => {
  const id = 'b' + uid++;
  let key = root.dataset.start || 'domestic-cleaning';
  const radios = (name, list, on) => list.map((x, i) => `<label class="chip"><input type="radio" name="${name}" value="${x}"${(on ? x === on : !i) ? ' checked' : ''}><span>${x}</span></label>`).join('');
  root.innerHTML = `<form>
    <fieldset><legend>The job</legend><div class="chips jobs">${Object.entries(JOBS).map(([k, v]) => `<label class="chip"><input type="radio" name="job" value="${k}"${k === key ? ' checked' : ''}><span>${v.n}</span></label>`).join('')}</div></fieldset>
    <div class="vary"></div>
    <fieldset><legend>Your details</legend><div class="fields"><div class="two"><label>Your name<input name="who" autocomplete="name" required></label><label>Postcode<input name="postcode" autocomplete="postal-code" autocapitalize="characters" required></label></div>
    <div class="two"><label>Phone number<input name="phone" type="tel" autocomplete="tel" required></label><label>Date you have in mind (optional)<input name="date" type="date"></label></div>
    <label>Anything else? (optional)<textarea name="notes"></textarea></label></div></fieldset>
  </form>
  <aside class="sheet" aria-label="Your job sheet"><div class="sheet-in"><p class="mark"><b>DCS</b><span class="caps">Job sheet</span></p><dl></dl><p class="guide" hidden></p>
    <button class="btn" type="button" data-send>Email it to DCS</button><button class="btn copy" type="button" data-copy>Copy the text</button>
    <p class="note" role="status">Opens your email app with the sheet filled in. Nothing is sent until you press send.</p></div></aside>`;
  const form = root.querySelector('form'), vary = root.querySelector('.vary'), dl = root.querySelector('.sheet dl'), note = root.querySelector('.note'), guide = root.querySelector('.guide');

  function questions() {
    const j = JOBS[key];
    vary.innerHTML = (j.steps.length ? `<fieldset><legend>How big is it?</legend><div class="steps">${j.steps.map(([n, lo, hi, v]) => `<div class="step"><span id="${id + n}">${n}</span><button type="button" data-d="-1" aria-label="Fewer ${n.toLowerCase()}">−</button><output data-n="${n}" data-lo="${lo}" data-hi="${hi}" aria-labelledby="${id + n}">${v}</output><button type="button" data-d="1" aria-label="More ${n.toLowerCase()}">+</button></div>`).join('')}</div></fieldset>` : '')
      + (j.pick ? `<fieldset><legend>${j.pick[0]}</legend><div class="chips">${radios('pick', j.pick[1])}</div></fieldset>` : '')
      + `<fieldset><legend>What would you like done?</legend><div class="ticks">${j.tasks.map(t => `<label class="tick"><input type="checkbox" name="task" value="${t}"><span>${t}</span></label>`).join('')}</div></fieldset>`
      + `<fieldset><legend>How often?</legend><div class="chips">${radios('freq', j.freq)}</div></fieldset>`;
  }
  function rows() {
    const j = JOBS[key], d = new FormData(form), out = [['Job', j.n]];
    vary.querySelectorAll('output').forEach(o => out.push([o.dataset.n, o.textContent]));
    if (j.pick) out.push([j.pick[0], d.get('pick')]);
    out.push(['To do', d.getAll('task')], ['How often', d.get('freq')]);
    if (d.get('date')) out.push(['Date', d.get('date').split('-').reverse().join('/')]);
    for (const [k, n] of [['who', 'Name'], ['postcode', 'Postcode'], ['phone', 'Phone'], ['notes', 'Notes']]) if (d.get(k).trim()) out.push([n, d.get(k).trim()]);
    return out;
  }
  function draw() {
    dl.replaceChildren(...rows().map(([k, v]) => {
      const div = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = k;
      if (Array.isArray(v)) {
        if (!v.length) dd.textContent = 'Nothing ticked yet';
        else { const ul = document.createElement('ul'); v.forEach(t => { const li = document.createElement('li'); li.textContent = t; ul.append(li); }); dd.append(ul); }
      } else dd.textContent = v;
      div.append(dt, dd); return div;
    }));
    const r = RATES && RATES[key];
    guide.hidden = !r;
    if (r) guide.textContent = 'Guide price from £' + [...vary.querySelectorAll('output')].reduce((n, o) => n + (r[o.dataset.n] || 0) * o.textContent, r.base);
  }
  const text = () => rows().map(([k, v]) => k + ': ' + (Array.isArray(v) ? (v.join(', ') || 'to discuss') : v)).join('\n');

  form.addEventListener('submit', e => e.preventDefault());
  form.addEventListener('input', e => {
    if (e.target.name === 'job') { key = e.target.value; questions(); }
    draw();
  });
  vary.addEventListener('click', e => {
    const b = e.target.closest('button[data-d]'); if (!b) return;
    const o = b.parentNode.querySelector('output');
    o.textContent = Math.min(o.dataset.hi, Math.max(o.dataset.lo, +o.textContent + +b.dataset.d));
    draw();
  });
  root.querySelector('[data-send]').addEventListener('click', () => {
    if (!form.reportValidity()) return;
    note.textContent = 'Your email app should now be open. If it isn’t, copy the text or ring us on 07971 555004.';
    location.href = 'mailto:hello@directcleaningservices.co.uk?subject=' + encodeURIComponent('Job sheet: ' + JOBS[key].n) + '&body=' + encodeURIComponent(text());
  });
  root.querySelector('[data-copy]').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(text()); note.textContent = 'Copied. Paste it into an email or a message.'; }
    catch { note.textContent = 'Your browser blocked copying. Use the email button instead.'; }
  });
  questions(); draw();
});

// Hero: a film of dust that the cloth wipes off
const film = document.querySelector('.film');
if (film && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const hero = film.parentNode, cloth = hero.querySelector('.cloth'), x = film.getContext('2d');
  const w = film.width = hero.clientWidth, h = film.height = hero.clientHeight;
  x.fillStyle = 'rgba(214,196,190,.30)'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < w * h / 260; i++) { x.fillStyle = `rgba(240,226,220,${Math.random() * .22})`; x.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); }
  const pic = hero.querySelector('.photo').getBoundingClientRect(), picTop = pic.top - hero.getBoundingClientRect().top;
  x.clearRect(0, 0, w, picTop); x.clearRect(0, picTop + pic.height, w, h); // dust lies on the photograph only
  x.globalCompositeOperation = 'destination-out'; x.lineCap = 'round'; x.lineJoin = 'round';
  hero.classList.add('dusty');
  const cw = cloth.clientWidth, ch = cloth.clientHeight, base = cloth.getBoundingClientRect(), hb = hero.getBoundingClientRect();
  const home = [base.left - hb.left + cw / 2, base.top - hb.top + ch / 2];
  let last = null, idle, done = false;
  function wipe(px, py, r) {
    x.lineWidth = r; x.strokeStyle = '#000'; x.beginPath(); x.moveTo(...(last || [px, py])); x.lineTo(px, py); x.stroke(); last = [px, py];
    cloth.style.transform = `translate(${px - home[0]}px,${py - home[1]}px)`;
  }
  function finish() {
    if (done) return; done = true; clearTimeout(idle);
    film.style.opacity = 0; cloth.style.transition = 'transform .7s cubic-bezier(.3,0,.2,1)'; cloth.style.transform = 'none';
    hero.removeEventListener('pointermove', move);
  }
  function move(e) {
    if (e.pointerType !== 'mouse') return;
    const b = hero.getBoundingClientRect(); if (e.clientY - b.top < picTop) { last = null; return; } // never over the menu
    wipe(e.clientX - b.left, e.clientY - b.top, 170);
    clearTimeout(idle); idle = setTimeout(finish, 2500);
  }
  // First pass by itself: across the photograph, line by line, ending on the rule
  const top = picTop + 30, bottom = home[1];
  const rows = Math.max(2, Math.round((bottom - top) / 130)), band = (bottom - top) / rows, path = [];
  for (let i = 0; i <= rows; i++) { const y = top + band * i, l = [w * .03, y], r = [i === rows ? home[0] : w * .97, y]; path.push(...((rows - i) % 2 ? [r, l] : [l, r])); }
  const len = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[1] - path[i][1])), total = len.reduce((a, b) => a + b);
  let t0;
  requestAnimationFrame(function step(now) {
    t0 ??= now; const q = Math.min(1, (now - t0) / 1900), e = q * q * (3 - 2 * q); let d = e * total, i = 0;
    while (i < len.length - 1 && d > len[i]) d -= len[i++];
    const f = Math.min(1, d / len[i]); wipe(path[i][0] + (path[i + 1][0] - path[i][0]) * f, path[i][1] + (path[i + 1][1] - path[i][1]) * f, band * 1.35);
    if (q < 1) return requestAnimationFrame(step);
    last = null; hero.addEventListener('pointermove', move);
    idle = setTimeout(finish, matchMedia('(hover: hover)').matches ? 6000 : 500);
  });
}

// Phone menu: close after a choice, on Escape, or on a tap elsewhere
document.addEventListener('click', e => document.querySelectorAll('.menu[open]').forEach(m => { if (!m.contains(e.target) || e.target.closest('a')) m.open = false; }));
document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('.menu[open]').forEach(m => { m.open = false; m.querySelector('summary').focus(); }); });
