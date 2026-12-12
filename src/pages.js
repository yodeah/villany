import { conceptIds, exam, labInfo, lessons, pair } from './data.js';
import { answerFeedback, caseTitle, choiceMarkup, conceptTitle, pendingCount, reviewTitle, studyLabels, studyStats } from './review.jsx';
import { finished, label, lessonsPassed, number, passed, save, say, state, tr } from './state.js';
import { button, card, head } from './ui.js';
import { houseTitle } from './workshop/model.js';
import { skillTitle } from './skills.jsx';

function notice() {
  return `<div class="notice"><span aria-hidden="true" class="notice-mark">!</span><p><b>${say("Electrical safety","Villamos biztonság")}</b><br>${label('scope')}</p></div>`;
}
function home() {
  const nextLesson = lessons.findIndex((_, i) => !passed('lesson-' + i));
  const target = nextLesson < 0 ? 'final' : 'lesson-' + nextLesson;
  const action = finished() ? label('completed') : nextLesson === 0 && !state.drafts['lesson-0'] ? label('start') : label('resume');
  return `<section class="hero"><div class="hero-copy"><div class="eyebrow">${say("Home electricity course","Háztartási villamosság")}</div>
    <h1>${say("Electricity <br>from scratch","Villamosság az alapoktól")}</h1>
    <p>${say("Learn how electricity works at home, practice in virtual circuits, and test what you know.","Ismerd meg az otthoni villamosságot, gyakorolj virtuális áramkörökön, és tedd próbára a tudásod.")}</p>
    ${button(target,action)}<div class="house-home">${button('house',houseTitle(),true)}</div></div>
    <div class="hero-art" aria-hidden="true"><div class="art-frame"><div class="art-bulb">ϟ</div><i class="terminal"></i><i class="terminal"></i><i class="terminal"></i><i class="terminal"></i><span class="art-label volts">ΔV</span><span class="art-label ohms">Ω</span></div></div>
  </section>
  <section class="section"><div class="cards">
    ${card('skills','◎',skillTitle(),say("New here or know some of it already? Map what you need to learn in a few minutes.","Új vagy itt, vagy már tudsz valamennyit? Néhány perc alatt feltérképezheted, mit kell megtanulnod."),Object.keys(state.skillCheck.answers).length && state.skillCheck.done ? say('Mapped','Felmérve') : '')}
    ${card('review','↻',reviewTitle(),say("Revisit missed and due questions.","Ismételd át az elhibázott és esedékes kérdéseket."),pendingCount() ? String(pendingCount()) : '')}
    ${card('concepts','◫',conceptTitle(),say("See which ideas you remember and which need practice.","Nézd meg, mely fogalmakra emlékszel, és melyeket kell gyakorolnod."))}
    ${card('trade','⚡',say('Trade track','Szakmai képzés'),say("Go further: mains, three-phase, cable sizing, protection, earthing, testing and motor control, with labs and games.","Lépj tovább: hálózat, háromfázis, keresztmetszet, védelmek, földelés, mérés és motorvezérlés, laborokkal és játékokkal."),state.trade.xp ? state.trade.xp+' XP' : '')}
    ${card('cases','◈',caseTitle(),say("Practice decisions in realistic household situations.","Gyakorold a döntéseket életszerű otthoni helyzetekben."))}
  </div></section>${notice()}
  <section class="section"><div class="section-heading"><h2>${label('lessons')}</h2><p class="muted">${say("8 lessons · 4 simulations · 45 questions","8 lecke · 4 szimuláció · 45 kérdés")}</p></div>
  <div class="cards">${lessons.map((lesson,i) => card('lesson-'+i,String(i+1).padStart(2,'0'),tr(lesson.title),tr(lesson.summary),passed('lesson-'+i) ? label('passed') : '')).join('')}</div></section>`;
}
function lessonPage(index) {
  const lesson = lessons[index];
  return `${head(`${label('lesson')} ${index+1} / ${lessons.length}`,tr(lesson.title),tr(lesson.summary))}
  <div class="lesson-grid">${lesson.concepts.map((item,i) => {
    const id = conceptIds[index][i];
    const {status} = studyStats(id);
    return `<section class="panel concept-panel"><span class="badge ${status}">${tr(studyLabels[status])}</span><h2>${tr(item.title)}</h2><p>${tr(item.body)}</p><button class="btn secondary" type="button" data-start-review="${id}">${say('Practice this concept','Fogalom gyakorlása')}</button></section>`;
  }).join('')}</div>
  <section class="panel section example"><h2>${label('example')}</h2><p>${tr(lesson.example)}</p>${lesson.lab ? `<div class="toolbar">${button(lesson.lab,label('openLab'),true)}${index === 1 ? button('energy',tr(labInfo.energy[0]),true) : ''}${index === 2 ? button('house',houseTitle(),true) : ''}</div>` : ''}</section>
  ${quiz('lesson-'+index,lesson.questions,label('quiz'))}
  ${passed('lesson-'+index) ? `<div class="toolbar">${button(index+1<lessons.length?'lesson-'+(index+1):'final',index+1<lessons.length?label('next'):label('assessment'))}</div>` : ''}`;
}
function quiz(key, items, title) {
  const draft = state.drafts[key] || [];
  const result = state.results[key];
  const hasResult = Array.isArray(result) && result.length === items.length;
  const score = hasResult ? items.filter((q,i) => result[i] === q.answer).length : 0;
  return `<section class="panel quiz"><h2>${title}</h2><p class="muted">${say("Answer all questions correctly to pass. You can retry any time.","A sikeres teljesítéshez minden kérdésre válaszolj helyesen. Bármikor újrapróbálhatod.")}</p>
  <form data-quiz="${key}">${items.map((q,i) =>
    `<fieldset><legend>${i+1}. ${tr(q.prompt)}</legend>${choiceMarkup(q,'q'+i,draft[i],hasResult)}
    ${hasResult ? answerFeedback(q,result[i]) : ''}</fieldset>`
  ).join('')}
  ${hasResult ? `<p class="result" tabindex="-1" id="quiz-result"><strong>${score} / ${items.length}</strong> · ${score === items.length ? label('passed') : say('Keep practicing','Gyakorolj tovább')}</p>` : ''}
  <div class="toolbar">${hasResult ? `<button type="button" class="btn secondary" data-retry="${key}">${label('retry')}</button>` : `<button type="submit" class="btn">${label('submit')}</button>`}
  ${hasResult && score < items.length ? button('review',reviewTitle(),true) : ''}
  ${passed(key) ? `<span class="status">✓ ${say("Pass saved","Sikeres eredmény mentve")}</span>` : ''}</div></form></section>`;
}
function finalPage() {
  const remaining = lessons.length - lessonsPassed();
  return `${head(label('course'),label('assessment'),say("Apply what you learned to eight household scenarios.","Alkalmazd a tanultakat nyolc háztartási helyzetben."))}
  ${finished() ? `<section class="panel"><h2>✓ ${label('completed')}</h2><p>${say("You passed all eight lesson checks and the final assessment.","Mind a nyolc lecketesztet és a zárótesztet teljesítetted.")}</p></section>` : ''}
  ${remaining ? `<p class="notice">${say(`Course completion also requires passing the remaining ${remaining} lesson checks.`,`A tanfolyam teljesítéséhez még ${remaining} lecketesztet kell sikeresen megoldanod.`)}</p>` : ''}
  ${quiz('final',exam,label('quiz'))}${notice()}`;
}
function labsPage() {
  const icons = ['Ω','⎍','kWh','W'];
  return `${head(label('practice'),label('labs'),say("Explore four virtual models and check a challenge in each one.","Fedezz fel négy virtuális modellt, és mindegyikben oldj meg egy feladatot."))}
  <div class="cards">${card('house','⌂',houseTitle(),say('Place parts, connect wires, and test circuits on a house plan.','Helyezz el alkatrészeket, köss össze vezetékeket, és próbáld ki az áramköröket egy ház alaprajzán.'))}${Object.entries(labInfo).map(([key,[name,description]],i) => card(key,icons[i],tr(name),tr(description),state.labGoals[key] ? say('Challenge solved','Feladat megoldva') : '')).join('')}</div>`;
}
function slider(id,name,value,min,max,unit,step = 1) {
  return `<div><label for="${id}">${name}<output id="${id}-value" for="${id}">${value} ${unit}</output></label><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}" data-lab="${id}"></div>`;
}
function labPage(id) {
  const [title, description] = labInfo[id];
  let exercise, back, tip;
  if (id === 'ohm') {
    back = 1;
    tip = say("Set 6 V, then find the resistance that gives 0.25 A.", "Állíts be 6 V-ot, majd keresd meg azt az ellenállást, amelynél 0,25 A folyik.");
    exercise = `<div class="lab-layout"><section class="panel controls">${slider('voltage',say('Voltage','Feszültség'),labState.voltage,1,12,'V')}${slider('resistance',say('Resistance','Ellenállás'),labState.resistance,2,30,'Ω')}</section>
    <section class="panel"><h2>${say('Measurements','Mért értékek')}</h2><div class="readout" aria-live="polite" id="ohm-output"></div></section></div>`;
  } else if (id === 'circuit') {
    back = 2;
    tip = say("Set up the circuit so lamp B stays lit with switch A open.", "Állítsd be az áramkört úgy, hogy a B lámpa világítson nyitott A kapcsoló mellett.");
    exercise = `<section class="panel"><div class="controls"><fieldset class="devices"><legend>${say('Connection type','Kapcsolás típusa')}</legend>
      <label><input type="radio" name="edge" data-lab="parallel" value="false" ${labState.parallel ? '' : 'checked'}>${say('Series','Soros')}</label>
      <label><input type="radio" name="edge" data-lab="parallel" value="true" ${labState.parallel ? 'checked' : ''}>${say('Parallel','Párhuzamos')}</label></fieldset>
      <div class="devices"><label><input type="checkbox" data-lab="a" ${labState.a ? 'checked' : ''}>${say('Switch A closed','A kapcsoló zárva')}</label><label><input type="checkbox" data-lab="b" ${labState.b ? 'checked' : ''}>${say('Switch B closed','B kapcsoló zárva')}</label></div>
      <canvas class="diagram" width="640" height="240" id="circuit-diagram" aria-hidden="true"></canvas>
      <div class="diagram-output" id="circuit-output" aria-live="polite"></div></div></section>`;
  } else if (id === 'energy') {
    back = 1;
    tip = say("Set a 500 W load and find how long it takes to use 1.5 kWh.", "Állíts be 500 W teljesítményt, és keresd meg, mennyi idő alatt használ el 1,5 kWh energiát.");
    exercise = `<div class="lab-layout"><section class="panel controls">${slider('watts',say('Power','Teljesítmény'),labState.watts,50,3000,'W',50)}${slider('hours',say('Runtime','Üzemidő'),labState.hours,0.5,8,'h',0.5)}</section>
    <section class="panel"><h2>${say('Energy used','Felhasznált energia')}</h2><div class="readout" aria-live="polite" id="energy-output"></div></section></div>`;
  } else {
    back = 4;
    tip = say("Find two appliances that add up to 2,700 W in the model.", "Keress két olyan készüléket, amely összesen 2700 W teljesítményt vesz fel a modellben.");
    exercise = `<div class="lab-layout"><section class="panel"><h2>${say('Appliances','Készülékek')}</h2><div class="controls devices">
      ${devices.map(([name,watts],i) => `<label><input type="checkbox" data-device="${i}" ${labState.devices[i]?'checked':''}>${tr(name)} · ${number(watts)} W</label>`).join('')}</div></section>
      <section class="panel"><h2>${say('Estimated load','Becsült terhelés')}</h2><div class="readout" id="load-output" aria-live="polite"></div></section></div>`;
  }
  return `${head(label('lab'),tr(title),tr(description))}${exercise}<section class="panel challenge"><h2>${say('Lab challenge','Szimulációs feladat')}</h2><p>${tip}</p>
    <div class="toolbar"><button type="button" class="btn" data-check-lab>${say('Check setup','Beállítás ellenőrzése')}</button>${state.labGoals[id] ? `<span class="status">${say('Solved before','Már megoldottad')}</span>` : ''}</div>
    <p class="feedback" id="lab-feedback" role="status"></p></section><div class="toolbar">${button('lesson-'+back,say('Back to lesson','Vissza a leckéhez'),true)}${button('labs',label('labs'),true)}</div>`;
}
function loadWatts() {
  return devices.reduce((sum,device,i) => sum + (labState.devices[i] ? device[1] : 0),0);
}
function checkLab() {
  const {voltage,resistance,parallel,a,b,watts,hours} = labState;
  const id = state.page;
  const correct = {
    ohm:voltage === 6 && resistance === 24,
    circuit:parallel && !a && b,
    energy:watts === 500 && hours === 3,
    load:loadWatts() === 2700 && labState.devices.filter(Boolean).length === 2
  }[id];
  const hints = {
    ohm:pair("Keep voltage at 6 V. Increasing resistance lowers current.","Tartsd a feszültséget 6 V-on. Nagyobb ellenállásnál kisebb az áramerősség."),
    circuit:pair("When one switch interrupts the only path, both lamps go out. Try separate branches.","Ha egy kapcsoló megszakítja az egyetlen áramutat, mindkét lámpa kialszik. Próbáld ki a külön ágakat."),
    energy:pair("500 W is 0.5 kW. Multiply by hours to get kWh.","500 W = 0,5 kW. Szorozd meg az órák számával, hogy kWh-t kapj."),
    load:pair("Start with the kettle, then add up the power ratings on the labels.","Kezdd a vízforralóval, majd add össze a címkéken megadott teljesítményeket.")
  };
  if (correct) { state.labGoals[id] = true; save(); }
  const feedback = document.getElementById('lab-feedback');
  feedback.textContent = correct ? say('Challenge solved. Your result was recorded.','Megoldottad a feladatot. Az eredményt rögzítettük.') : tr(hints[id]);
  feedback.className = 'feedback ' + (correct ? 'good' : 'bad');
}
function drawCircuit(lamps, parallel, a, b) {
  const canvas = document.getElementById('circuit-diagram');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0,0,640,240);
  ctx.font = 'bold 20px system-ui';
  ctx.textAlign = 'center';
  function line(points, color = '#a8c4af') {
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.beginPath();
    points.forEach(([x,y],i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
    ctx.stroke();
  }
  function component(x,y,closed,on,letter) {
    const wire = on ? '#f4de64' : '#a8c4af';
    line([[x-70,y],[x-42,y]],wire);
    line([[x-42,y],[x-15,closed ? y : y-16]],wire);
    line([[x-12,y],[x+9,y]],wire);
    line([[x+45,y],[x+70,y]],wire);
    ctx.strokeStyle = wire;
    ctx.fillStyle = '#20392d';
    ctx.beginPath();
    ctx.arc(x+27,y,18,0,2*Math.PI);
    ctx.fill();
    ctx.stroke();
    line([[x+18,y-9],[x+36,y+9]],wire);
    line([[x+18,y+9],[x+36,y-9]],wire);
    ctx.fillStyle = '#fffefa';
    ctx.fillText(letter,x+27,y-26);
  }
  const y = 62;
  const lowerRail = 202;
  line([[305,lowerRail],[64,lowerRail],[64,y],[parallel ? 250 : 140,y]]);
  line([[parallel ? 390 : 500,y],[576,y],[576,lowerRail],[332,lowerRail]]);
  line([[305,lowerRail-17],[305,lowerRail+17]],'#f4de64');
  line([[332,lowerRail-10],[332,lowerRail+10]],'#f4de64');
  ctx.fillStyle = '#f4de64';
  ctx.fillText('6 V',318,232);
  if (parallel) {
    line([[64,133],[250,133]],lamps[1] ? '#f4de64' : undefined);
    line([[390,133],[576,133]],lamps[1] ? '#f4de64' : undefined);
    component(320,y,a,lamps[0],'A');
    component(320,133,b,lamps[1],'B');
  } else {
    line([[280,y],[360,y]],lamps[0] ? '#f4de64' : undefined);
    component(210,y,a,lamps[0],'A');
    component(430,y,b,lamps[1],'B');
  }
}
function updateLab() {
  const {voltage,resistance,parallel,a,b,watts,hours} = labState;
  document.getElementById('lab-feedback').textContent = '';
  if (state.page === 'ohm') {
    document.getElementById('voltage-value').textContent = voltage + ' V';
    document.getElementById('resistance-value').textContent = resistance + ' Ω';
    const current = voltage / resistance;
    document.getElementById('ohm-output').innerHTML = `<span>${say('Current','Áramerősség')} · I = ${say('V','U')} ÷ R</span><strong>${number(current,3)} A</strong><span>${say('Power','Teljesítmény')} · P = ${say('V','U')} × I</span><strong>${number(voltage * current,3)} W</strong>`;
  } else if (state.page === 'circuit') {
    const lamps = parallel ? [a,b] : [a && b,a && b];
    drawCircuit(lamps,parallel,a,b);
    document.getElementById('circuit-output').innerHTML = lamps.map((on,i) => `<span>${say('Lamp','Lámpa')} ${i === 0 ? 'A' : 'B'} · ${on ? say('on','világít') : say('off','nem világít')}</span>`).join('');
  } else if (state.page === 'energy') {
    document.getElementById('watts-value').textContent = number(watts) + ' W';
    document.getElementById('hours-value').textContent = number(hours,1) + ' h';
    document.getElementById('energy-output').innerHTML = `<span>${number(watts / 1000,3)} kW × ${number(hours,1)} h</span><strong>${number(watts / 1000 * hours,3)} kWh</strong>`;
  } else if (state.page === 'load') {
    const watts = loadWatts();
    document.getElementById('load-output').innerHTML = `<span>${say('Combined power','Összteljesítmény')}</span><strong>${number(watts)} W</strong><span>${say('Ideal current at 230 V','Ideális áramerősség 230 V-on')}</span><strong>${number(watts / 230,2)} A</strong>`;
  }
}
const glossary = [
  [pair("Voltage (V)","Feszültség (V)"),pair("Electric potential difference between two points.","Két pont villamos potenciáljának különbsége.")],
  [pair("Current (A)","Áramerősség (A)"),pair("Charge passing a point per unit time.","Egy ponton időegység alatt áthaladó töltés.")],
  [pair("Resistance (Ω)","Ellenállás (Ω)"),pair("Opposition to electric current in a resistive element.","Az áramfolyás akadályozása egy ellenállás jellegű elemben.")],
  [pair("Energy (kWh)","Energia (kWh)"),pair("One kilowatt of power sustained for one hour transfers one kilowatt-hour of energy.","Egy kilowatt egy órán át egy kilowattóra energiaátadást jelent.")],
  [pair("Protective earth (PE)","Védővezető (PE)"),pair("A conductor used for protective earthing where required.","A védőföldeléshez használt vezető azokon a helyeken, ahol előírás.")],
  [pair("Breaker","Kismegszakító"),pair("A resettable protective device that opens a circuit when specified overcurrent conditions occur.","Visszakapcsolható védelmi eszköz, amely meghatározott túláram esetén megszakítja az áramkört.")],
  [pair("RCD","Áram-védőkapcsoló (ÁVK)"),pair("A protective device that opens the circuit when it detects sufficient residual current.","Védelmi eszköz, amely elegendő nagyságú különbözeti áram érzékelésekor megszakítja az áramkört.")],
  [pair("Isolation","Leválasztás"),pair("Separating equipment from applicable energy sources so electrical work can be made safe according to professional procedures.","A berendezés elválasztása az érintett energiaforrásoktól, hogy szakmai eljárással biztonságossá tehessék a villamos munkát.")]
];
function referencePage() {
  return `${head(label('course'),label('refs'),say("Look up terms from the course. Source links require an internet connection.","Keresd meg a tanfolyam szakkifejezéseit. A források megnyitásához internetkapcsolat kell."))}
    ${glossary.map(([term,definition]) => `<details class="panel reference"><summary>${tr(term)}</summary><p>${tr(definition)}</p></details>`).join('')}
    <section class="panel"><h2>${say('Sources','Források')}</h2><ul class="source-links">
    <li><a href="https://phet.colorado.edu/en/activities/3121" target="_blank" rel="noopener noreferrer">${say('PhET · Circuit construction and inquiry activities','PhET · Áramkörépítési és felfedező feladatok (angol)')}</a></li>
    <li><a href="https://www.tinkercad.com/circuits" target="_blank" rel="noopener noreferrer">${say('Autodesk Tinkercad · Circuit placement and wiring','Autodesk Tinkercad · Alkatrészek elhelyezése és vezetékezés (angol)')}</a></li>
    <li><a href="https://falstad.com/circuit/" target="_blank" rel="noopener noreferrer">${say('Falstad · Interactive circuit simulation','Falstad · Interaktív áramkör-szimuláció (angol)')}</a></li>
    <li><a href="https://openstax.org/books/physics/pages/19-section-summary" target="_blank" rel="noopener noreferrer">${say('OpenStax Physics · Ohm’s law, circuits and power','OpenStax Physics · Ohm törvénye, áramkörök és teljesítmény (angol)')}</a></li>
    <li><a href="https://www.hse.gov.uk/electricity/faq.htm" target="_blank" rel="noopener noreferrer">${say('HSE · Electrical safety and RCDs','HSE · Villamos biztonság és áram-védőkapcsolók (angol)')}</a></li>
    <li><a href="https://www.hse.gov.uk/electricity/electricequip.htm" target="_blank" rel="noopener noreferrer">${say('HSE · Using electrical equipment','HSE · Elektromos berendezések használata (angol)')}</a></li>
    <li><a href="https://njt.jog.gov.hu/jogszabaly/2017-40-20-2X" target="_blank" rel="noopener noreferrer">${say('Hungary · 40/2017 (XII. 4.) NGM decree (Hungarian)','Nemzeti Jogszabálytár · 40/2017. (XII. 4.) NGM rendelet')}</a></li></ul></section>`;
}

const labState = {voltage:6, resistance:12, watts:500, hours:1, parallel:false, a:true, b:true, devices:[false,false,false,false]};
const devices = [
  [pair("Space heater","Fűtőtest"),2000],[pair("Kettle","Vízforraló"),1800],
  [pair("Toaster","Kenyérpirító"),900],[pair("Incandescent lamp","Hagyományos izzó"),60]
];

export { checkLab, finalPage, home, labPage, labState, labsPage, lessonPage, referencePage, updateLab };
