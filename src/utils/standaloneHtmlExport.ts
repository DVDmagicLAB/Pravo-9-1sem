/**
 * © 2026 ПравоДіагностика 9 (dvdaydenko@gmail.com). Усі права захищено.
 *
 * Генератор автономного однофайлового HTML-додатка (pravo9_diagnostic_offline.html)
 * для роботи без інтернету чи серверів (Архівний режим).
 */

import { LICENSE_INFO } from '../data/licenseInfo';
import { VARIANTS_DATA } from '../data/variantsData';

export function buildStandaloneHtmlDocument(): string {
  const serializedVariants = JSON.stringify(VARIANTS_DATA);
  return `<!DOCTYPE html>
<html lang="uk">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${LICENSE_INFO.fullTitle} — Автономна офлайн-версія</title>
  <style>
    :root { --bg:#F6F7FB; --surface:#FFFFFF; --text:#0F172A; --muted:#475569; --border:#E2E8F0; --primary:#4338CA; --green:#059669; --red:#DC2626; }
    * { box-sizing:border-box; }
    body { margin:0; font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif; background:var(--bg); color:var(--text); line-height:1.6; }
    header { background:var(--surface); border-bottom:1px solid var(--border); padding:12px 20px; position:sticky; top:0; z-index:20; }
    .wrap { max-width:960px; margin:0 auto; padding:0 16px; }
    .hdr { display:flex; align-items:center; justify-content:space-between; gap:12px; flex-wrap:wrap; }
    .card { background:var(--surface); border:1px solid var(--border); border-radius:12px; padding:22px; margin:18px 0; }
    .btn { padding:10px 16px; border-radius:8px; border:1px solid var(--border); font-weight:600; cursor:pointer; background:#fff; color:var(--text); }
    .btn-primary { background:var(--primary); color:#fff; border-color:var(--primary); }
    .btn-success { background:var(--green); color:#fff; border-color:var(--green); }
    input, select, textarea { width:100%; padding:10px 12px; border:1px solid var(--border); border-radius:8px; font:inherit; }
    textarea { min-height:92px; }
    .grid2 { display:grid; grid-template-columns:repeat(auto-fit,minmax(240px,1fr)); gap:12px; }
    .q { border:1px solid var(--border); border-radius:10px; padding:14px; margin:12px 0; }
    .opt { display:flex; gap:8px; align-items:flex-start; padding:8px; border:1px solid var(--border); border-radius:8px; margin-top:6px; cursor:pointer; }
    .hidden { display:none !important; }
    .hint { font-size:13px; color:var(--muted); margin-top:10px; }
    footer { text-align:center; font-size:12px; color:var(--muted); padding:24px 16px; }
  </style>
</head>
<body>
  <header>
    <div class="wrap hdr">
      <strong>${LICENSE_INFO.fullTitle} (Автономна версія)</strong>
      <div style="display:flex;gap:8px;align-items:center;">
        <span id="timer" class="hidden" style="font-weight:700;color:var(--primary);"></span>
        <button class="btn" onclick="show('start')">Учень</button>
      </div>
    </div>
  </header>
  <main class="wrap">
    <section id="view-start" class="card">
      <h1>Семестрова діагностична робота з правознавства (9 клас)</h1>
      <p>${LICENSE_INFO.sectionTitle} · ${LICENSE_INFO.academicYear}. Автозбереження в localStorage працює повністю без інтернету.</p>
      <div class="grid2">
        <div><label>ПІБ учня *</label><input id="sName" placeholder="Коваленко Софія Олегівна" /></div>
        <div><label>Клас</label><select id="sClass"><option value="9-А">9-А</option><option value="9-Б">9-Б</option><option value="9-В">9-В</option><option value="9-Г">9-Г</option><option value="9-Д">9-Д</option></select></div>
        <div><label>Форма навчання</label><select id="sForm" onchange="updateHint()"><option value="Змішана">Змішана</option><option value="Екстернат">Екстернат</option><option value="Сімейна">Сімейна</option></select></div>
      </div>
      <p id="autoHint" class="hint">Таймер: 45 хв (автоматично) · Варіант (1–5) призначається випадково на початку роботи.</p>
      <p id="errMsg" class="hidden" style="color:var(--red);font-weight:600;font-size:14px;"></p>
      <div style="margin-top:16px;"><button class="btn btn-primary" onclick="startOffline()">Почати роботу</button></div>
    </section>
    <section id="view-exam" class="hidden">
      <div id="examBody"></div>
      <div class="card"><button class="btn btn-success" onclick="exportOffline()">Завершити та завантажити .json для вчителя</button></div>
    </section>
  </main>
  <footer>${LICENSE_INFO.shortFooterNotice}</footer>
  <script>
    const VARIANTS = ${serializedVariants};
    const DRAFT_KEY = 'pravo9_standalone_draft_v1';
    let state = null;
    let timerId = null;
    function show(id){ ['start','exam'].forEach(k=>document.getElementById('view-'+k).classList.toggle('hidden', k!==id)); }
    function getTimerForForm(form){ return form === 'Змішана' ? 45 : 60; }
    function saveDraft(){ try { if (state) localStorage.setItem(DRAFT_KEY, JSON.stringify(state)); } catch(e){} }
    function updateHint(){
      const mins = getTimerForForm(document.getElementById('sForm').value);
      document.getElementById('autoHint').textContent = 'Таймер: ' + mins + ' хв (автоматично) · Варіант (1–5) призначається випадково на початку роботи.';
    }
    function startTimer(){
      const el = document.getElementById('timer');
      el.classList.remove('hidden');
      if (timerId) clearInterval(timerId);
      const tick = () => {
        if (!state) return;
        const m = Math.floor(Math.max(0, state.secondsLeft) / 60);
        const s = Math.max(0, state.secondsLeft) % 60;
        el.textContent = String(m).padStart(2,'0') + ':' + String(s).padStart(2,'0');
        if (state.secondsLeft <= 0) { clearInterval(timerId); return; }
        state.secondsLeft -= 1;
        saveDraft();
      };
      tick();
      timerId = setInterval(tick, 1000);
    }
    function startOffline(){
      const errEl = document.getElementById('errMsg');
      const name = document.getElementById('sName').value.trim();
      if(!name){ errEl.textContent = 'Введіть прізвище, ім’я та по батькові учня.'; errEl.classList.remove('hidden'); return; }
      errEl.classList.add('hidden');
      const studyForm = document.getElementById('sForm').value;
      const mins = getTimerForForm(studyForm);
      const vid = Math.floor(Math.random() * 5) + 1;
      state = { studentName:name, studentClass:document.getElementById('sClass').value, studyForm:studyForm, variantId:vid, timerMinutes:mins, secondsLeft:mins*60, startedAt:new Date().toISOString(), finishedAt:null, tabSwitches:0, answers:{ mcq:{}, tf:{}, matching:{}, irac:{issue:'',rule:'',analysis:'',conclusion:''}, open:'' } };
      saveDraft(); renderOffline(); startTimer(); show('exam');
    }
    function renderOffline(){
      const v = VARIANTS[state.variantId];
      let html = '<div class="card"><h2>Варіант '+v.id+' · '+state.studentClass+' · '+state.studyForm+' ('+state.timerMinutes+' хв) — Блок I (Тести, 12 б.)</h2>';
      v.mcq.forEach(q=>{
        html += '<div class="q"><strong>'+q.n+'. '+q.t+'</strong>';
        ['А','Б','В','Г'].forEach((l,i)=>{
          html += '<label class="opt"><input type="radio" name="m'+q.n+'" onchange="state.answers.mcq['+q.n+']=\\''+l+'\\'" /><span>'+l+'. '+q.opts[i]+'</span></label>';
        });
        html += '</div>';
      });
      html += '</div><div class="card"><h2>Блок II (Так / Ні, 6 б.)</h2>';
      v.tf.forEach(q=>{
        html += '<div class="q"><strong>'+q.n+'. '+q.t+'</strong><div style="display:flex;gap:12px;margin-top:8px;"><label><input type="radio" name="t'+q.n+'" onchange="state.answers.tf['+q.n+']=\\'Так\\'"/> Так</label><label><input type="radio" name="t'+q.n+'" onchange="state.answers.tf['+q.n+']=\\'Ні\\'"/> Ні</label></div></div>';
      });
      html += '</div><div class="card"><h2>Блок III (Відповідності, 12 б.)</h2>';
      v.matching.forEach(q=>{
        html += '<div class="q"><strong>'+q.n+'. '+q.title+'</strong><div class="grid2"><div>';
        q.left.forEach((l,i)=>{
          const k=i+1;
          html += '<div style="margin:6px 0;">'+l+' <select style="width:76px;" onchange="(state.answers.matching['+q.n+']=state.answers.matching['+q.n+']||{})['+k+']=this.value"><option value="">—</option><option>А</option><option>Б</option><option>В</option><option>Г</option><option>Д</option></select></div>';
        });
        html += '</div><div>'+q.right.map(r=>'<div>'+r+'</div>').join('')+'</div></div></div>';
      });
      html += '</div><div class="card"><h2>Блок IV — Кейс IRAC (10 б.)</h2><p>'+v.irac.text+'</p><label>I (Issue)</label><textarea oninput="state.answers.irac.issue=this.value"></textarea><label>R (Rule)</label><textarea oninput="state.answers.irac.rule=this.value"></textarea><label>A (Analysis)</label><textarea oninput="state.answers.irac.analysis=this.value"></textarea><label>C (Conclusion)</label><textarea oninput="state.answers.irac.conclusion=this.value"></textarea></div>';
      html += '<div class="card"><h2>Блок V — Відкрите питання (8 б.)</h2><p>'+v.open.text+'</p><textarea oninput="state.answers.open=this.value"></textarea></div>';
      document.getElementById('examBody').innerHTML = html;
    }
    function exportOffline(){
      state.finishedAt = new Date().toISOString();
      const blob = new Blob([JSON.stringify(state, null, 2)], {type:'application/json;charset=utf-8'});
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'Pravo9_V'+state.variantId+'_'+state.studentClass+'.json';
      a.click();
    }
  </script>
</body>
</html>`;
}
