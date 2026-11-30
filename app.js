"use strict";
const $=selector=>document.querySelector(selector);
const icon=name=>`<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
const pad=n=>String(n).padStart(2,"0");
const num=n=>n.toLocaleString("ru-RU");
const unit=k=>metrics[k][1];
const signed=n=>n>0?"+"+n:"−"+Math.abs(n);
const key="digital-storm:campaign:v1";
const tones=["#b4e78b","#88d4c3","#bcaff0","#f3bd85"];
const r=()=>rounds[game.round];
let game=freshGame(),page="home",modal="",busy=false;
try{game=restoreGame(JSON.parse(localStorage.getItem(key)));}catch{}
function save(){try{localStorage.setItem(key,JSON.stringify(game));}catch{$("#system-msg").textContent="Браузер не смог сохранить игру. Оставьте вкладку открытой до конца партии.";}}
function cta(action,label,symbol="dices",secondary=false){return `<button class="${secondary?"secondary":"primary"}" data-action="${action}">${icon(symbol)}${label}</button>`;}
function statlines(changes,delta=false){const keys=Object.keys(changes);return keys.length?keys.map(k=>`<div class="statline"><span class="row">${icon(metrics[k][2])}${metrics[k][0]}</span><b class="${delta?(changes[k]>0?"positive":"negative"):""}">${delta?signed(changes[k]):num(changes[k])} ${delta&&unit(k)==="%"?"п.":unit(k)}</b></div>`).join(""):'<p class="note">Показатели остались на прежнем уровне.</p>';}
function progress(){return `<div class="progressBox"><div class="roundlabel">Прогресс игры <span><b>${pad(game.round+1)}</b><i> / ${pad(campaignLength(game))}</i></span></div><div class="segments">${rounds.slice(0,campaignLength(game)).map((_,i)=>`<span class="${i<=game.round?"lit":""}"></span>`).join("")}</div></div>`;}
function heading(title,sub){return `<div class="page-intro"><div><div class="eyebrow">Симулятор логистики</div><h1>${title}</h1><p class="sub">${sub}</p></div>${progress()}</div>`;}
function cards(){return `<div class="cards">${["budget","fleet","staff","service"].map((k,i)=>`<article class="metric" style="--tone:${tones[i]}"><div class="metriclabel"><span class="metricicon">${icon(metrics[k][2])}</span>${metrics[k][0]}</div><div class="metricvalue">${num(game.stats[k])}<small>${unit(k)}</small></div><div class="meter"><b style="width:${Math.min(100,game.stats[k]/(k==="service"?100:k==="budget"?fundedBudget(game):initial[k])*100)}%"></b></div></article>`).join("")}</div>`;}
function monitor(){return `<section class="monitor"><img class="facility-art" src="./center.webp" alt="Изометрическая модель склада с погрузочными доками и грузовиками"><div class="monitor-top"><span class="monitor-meta">${icon("scan")} ОБЗОР ОБЪЕКТА</span><span class="live"><i class="dot"></i> ONLINE</span></div><div class="monitor-bottom"><div><span class="kicker">ОБЪЕКТ ЛЦ–01</span><h2>Логистический центр</h2></div><button class="monitor-control" data-action="map" aria-label="Увеличить изображение склада">${icon("maximize")}</button></div></section>`;}
function crisisCard(){
 if(game.atDesk){
  const wheel=marketDue(game),final=game.round===rounds.length-1;
  const heading=game.phase==="marketResult"?"Событие рынка учтено":`Раунд ${game.round+1} завершён`;
  const label=final?"Открыть итоговый отчёт":wheel?"Открыть колесо фортуны":`Начать раунд ${game.round+2}`;
  const detail=final?"Все решения сохранены. Итоговый отчёт можно показать преподавателю.":wheel?"Перед второй половиной игры вас ждёт событие рынка.":`Следующая ситуация — «${rounds[game.round+1].name}».`;
  return `<article class="crisis"><div class="crisis-head"><span class="chip">${icon("check")} Ход завершён</span></div><h2>${heading}</h2><p>${detail}</p>${cta("advance",label,final?"trophy":wheel?"compass":"flag")}</article>`;
 }
 const market=game.phase.startsWith("market");
 const label={brief:"Начать раунд",quiz:"Ответить на вопрос",strategy:"Выбрать стратегию",roll:"Бросить кубик",result:"Посмотреть результат",market:"Крутить колесо",marketResult:"Посмотреть событие"};
 const signal=market?["Секторов на колесе","8"]:r().signal;
 return `<article class="crisis"><div class="crisis-head"><span class="chip">${icon(market?"compass":"triangle-alert")}${market?"Событие рынка":"Кризисное событие"}</span><span class="index">РАУНД ${pad(game.round+1)}</span></div><h2>${market?"Непредсказуемый рынок":r().name}</h2><p>${market?"Рынок меняет условия игры. Вращайте колесо, чтобы узнать, что ждёт ваш логистический центр.":r().intro}</p><div class="impact">${icon(market?"compass":"activity").replace('aria-hidden','class="trend" aria-hidden')}<span>${signal[0]}</span><strong>${signal[1]}</strong></div>${cta("play",label[game.phase],market?"compass":"dices")}</article>`;
}
function contractPanel(){
 const p=contract(game);
 if(!p)return "";
 const status=game.round+1<p.round?"Помощь в раунде "+p.round:"Помощь учтена в раунде "+p.round;
 return `<section class="case-brief"><div class="case-label">Партнёрский договор</div><h3>${p.name}</h3><p>${status} · ${Object.entries(p.change).map(([k,v])=>metrics[k][0]+" +"+v).join(", ")}</p></section>`;
}
function dashboard(){return heading("Пульт управления","Проведите свой логистический центр через двадцать кризисов.")+`<div class="topgrid">${monitor()}${crisisCard()}</div>${contractPanel()}<div class="section-title"><h2>${icon("activity")}Ресурсы центра</h2><button class="link" data-action="stats">${icon("sliders-horizontal")}Все показатели</button></div>${cards()}<div class="section-title"><h2>${icon("layers")}Этапы игры</h2></div><div class="route">${rounds.map((rd,i)=>`<div class="routeItem ${i===game.round?"current":i<game.round?"done":""}"><span>${i<game.round?icon("check"):pad(i+1)}</span>${rd.label}${i+1===marketAfter?icon("compass"):""}</div>`).join("")}</div>`;}
function changesBlock(log){
 const heading=Object.keys(log.entry).length?`<h3>В начале раунда</h3>${log.refill?'<p class="note">Плановое пополнение учтено вместе с последствиями кризиса.</p>':""}${statlines(log.entry,true)}`:"";
 return heading+`<h3>После решения</h3>${statlines(log.delta,true)}`;
}
function formula(l){return `Выпало <b>${l.raw}</b> · Бонус за ответ <b>+${l.bonus}</b> · Штраф <b>${l.loss?"−1":"0"}</b><br>Итоговый бросок <b>${l.total} из 6</b>`;}
function records(open=false){
 return game.log.map(l=>{
 const rd=rounds[l.round],o=rd.options[l.option],result=o.results[l.tier];
 let item=`<details class="logrow" ${open?"open":""}><summary><strong>Раунд ${l.round+1}. ${rd.name}</strong> · ${outcomes[l.tier]}</summary><p>Ответ команды — ${rd.answers[l.answer]}. ${l.bonus?"Верно.":"Правильный ответ — "+rd.answers[rd.correct]+"."}</p><p>${o.name} · ${l.cost??o.cost} ЛК</p>${o.percent!==undefined?`<p>Возврат фонда: ${l.payout} ЛК.</p>`:""}<p>${formula(l)}</p><h3>${result.title}</h3><p class="note">${result.story}</p>${changesBlock(l)}</details>`;
 if(game.market?.afterRound===l.round+1)item+=`<details class="logrow" ${open?"open":""}><summary><strong>Колесо фортуны</strong> · ${marketEvents[game.market.index][0]}</summary>${statlines(game.market.delta,true)}</details>`;
 return item;
 }).join("");
}
function journal(){return heading("Журнал решений","Броски, стратегии и последствия вашей партии.")+(game.log.length?`<section class="panel">${records()}</section>`:`<section class="panel empty">${icon("book-open")}<h2>Первый ход ещё впереди</h2><p class="note">После броска здесь появятся ваше решение и его результат.</p>${cta("home","К пульту","layout-dashboard",true)}</section>`);}
function report(){const s=score(game);return heading("Итоговый отчёт",game.legacyReport?`Сохранённый отчёт за ${game.legacyReport} раундов.`:"Все двадцать кризисов пройдены. Покажите результат преподавателю.")+`<section class="panel"><div class="kicker">Результат вашего центра</div><div class="reportScore">${s.total} <small>/ 1 000</small></div><div class="statline">Эффективность склада<b>${s.efficiency} / 800</b></div><div class="statline">Знания · ${s.correct} из ${campaignLength(game)} верно<b>${s.knowledge} / 120</b></div><div class="statline">Достижения<b>${s.awards.length*20} / 80</b></div><p class="note">${s.awards.join(" · ") || "В этой партии достижений нет."}</p><div class="actions">${game.legacyReport?cta("extend",`Продолжить с раунда ${game.round+2}`,"flag"):""}${cta("print","Печать или PDF","printer")}${cta("reset","Новая игра","rotate-ccw",true)}</div></section><div class="section-title"><h2>Состояние центра</h2></div><div class="panel">${statlines(game.stats)}</div><div class="section-title"><h2>История партии</h2></div><div class="panel">${records()}</div>`;}
function render(){
 $("#homeTab").classList.toggle("active",page==="home");$("#journalTab").classList.toggle("active",page==="journal");
 $("#app").innerHTML=page==="journal"?journal():game.phase==="finished"?report():dashboard();
}
function die(n){const dots=[[5],[1,9],[1,5,9],[1,3,7,9],[1,3,5,7,9],[1,3,4,6,7,9]][n-1];return `<div class="die" aria-label="Кубик: ${n}">${Array.from({length:9},(_,i)=>`<i class="${dots.includes(i+1)?"pip":""}"></i>`).join("")}</div>`;}
function picker(items,kind,chosen){
 return items.map((s,i)=>`<button class="pick ${i===chosen?"selected":""}" aria-pressed="${i===chosen}" data-action="${kind}" data-index="${i}" ${typeof s==="object"&&(optionCost(s,game.stats.budget)>game.stats.budget || (s.percent>0 && !game.stats.budget))?"disabled":""}><span class="letter">${"АБВГ"[i]}</span><span>${typeof s==="string"?s:s.name}${typeof s==="object"?`<small><span class="cost-tag">${optionCost(s,game.stats.budget)} ЛК${s.percent!==undefined?` · ${s.percent}% бюджета`:""}</span><span class="risk-tag">Риск: ${s.risk.toLowerCase()}</span>${(optionCost(s,game.stats.budget)>game.stats.budget || (s.percent>0 && !game.stats.budget))?" · Недостаточно средств":""}</small>`:""}</span></button>`).join("");
}
function partnerPicker(rd){
 const profiles=[
  ["truck","Транспорт","15 машин · 97% доставок вовремя","Раунд 17 · городской транспорт","Сервис +4 или +8. При большом успехе также экология +4."],
  ["activity","Холодовая логистика","9 рефрижераторов · точность мониторинга 98%","Раунд 13 · контроль груза","Запасы +4 и сервис +3 либо запасы +8 и сервис +6."],
  ["warehouse","Хранение","450 палетомест · точность учёта 96%","Раунд 12 · переполнение склада","Запасы +4 и сервис +3 либо запасы +8 и сервис +6."],
  ["users","Собственные ресурсы","Работа силами своей команды","Без договора","Сохраняете бюджет. Помощь партнёра в будущих кризисах недоступна."]
 ];
 return `<div class="partners">${rd.options.map((o,i)=>{
  const [symbol,category,capacity,when,effect]=profiles[i];
  const selected=game.option===i,disabled=o.cost>game.stats.budget;
  return `<button type="button" class="partner" aria-pressed="${selected}" data-action="option" data-index="${i}" ${disabled?"disabled":""}>
   <span class="partner-top"><span class="partner-icon">${icon(symbol)}</span><span>${category}</span><span class="partner-check">${selected?icon("check"):""}</span></span>
   <strong>${o.name.split(" · ")[0]}</strong><span class="partner-cap">${capacity}</span>
   <span class="partner-price">${o.cost} ЛК · Риск: ${o.risk.toLowerCase()}</span>
   <b>${when}</b><span>${effect}</span>${disabled?"<small>Недостаточно средств</small>":""}</button>`;
 }).join("")}</div>`;
}
function modalBox(title,content,overline=""){return `<div class="dialog-inner"><div class="dialog-head"><div>${overline?`<span class="kicker">${overline}</span>`:""}<h2 id="modal-title" tabindex="-1">${title}</h2></div><button class="iconbtn" data-action="close" aria-label="Закрыть">${icon("x")}</button></div>${content}</div>`;}
function playContent(){
 const rd=r(),step=`Раунд ${pad(game.round+1)} / ${pad(campaignLength(game))}`;
 if(game.phase==="quiz")return modalBox("Вопрос на знания",`<p>${rd.question}</p>${picker(rd.answers,"answer",game.answer)}<p class="note">Правильный ответ даёт +1 к броску и ${knowledgeMaximum/rounds.length} баллов в отчёте.</p><button class="primary" data-action="confirmAnswer" ${game.answer===null?"disabled":""}>Подтвердить ответ</button>`,step);
 if(game.phase==="strategy"){
 const yes=game.answer===rd.correct;
 return modalBox(game.round===10?"Выберите партнёра":"Выберите стратегию",`<p class="feedback ${yes?"correct":"neutral"}"><b>${yes?"Верно! Бонус к броску +1.":"Без бонуса к броску."}</b> ${rd.explanation}</p><section class="case-brief" aria-label="Ситуация раунда"><div class="case-label">${icon("clipboard-list")} Ситуация</div><h3>${rd.name}</h3><p>${rd.intro}</p></section><div class="option-head"><strong>Варианты действий</strong><span>${icon("coins")}${num(game.stats.budget)} ЛК</span></div>${game.round===10?partnerPicker(rd):picker(rd.options,"option",game.option)}<button class="primary" data-action="confirmOption" ${game.option===null?"disabled":""}>Перейти к броску</button>`,step);}
 if(game.phase==="roll"){
 const o=rd.options[game.option];
 return modalBox("Бросок кубика",`<p>${o.name}</p>${o.percent===0?'<p class="note">Выбрано сохранение бюджета. При любом броске вложение и возврат равны нулю.</p>':""}<div class="dicewrap">${die(5)}</div><div class="statline">Стоимость решения<b>${optionCost(o,game.stats.budget)} ЛК</b></div><div class="statline">Бонус за ответ<b>+${Number(game.answer===rd.correct)}</b></div><div class="statline">Штраф за состояние центра<b>${penalty(game.stats,o)?"−1":"0"}</b></div>${cta("roll","Бросить кубик")}`,step);}
 if(game.phase==="result"){
 const l=game.log.at(-1),res=rd.options[l.option].results[l.tier];
 return modalBox(outcomes[l.tier],`<div class="resultbox">${die(l.raw)}${formula(l)}</div><h3>${res.title}</h3><p>${res.story}</p>${rd.options[l.option].percent!==undefined?`<p>Вложено ${l.cost} ЛК. Возврат фонда — ${l.payout} ЛК.</p>`:""}${changesBlock(l)}${cta("desk","На пульт управления","layout-dashboard")}`,step);}
 if(game.phase==="market")return modalBox("Колесо фортуны",`<p>Один из восьми секторов изменит состояние вашего центра перед одиннадцатым раундом.</p><div class="wheelbox"><div class="wheel"><b>ϟ</b></div></div>${cta("spin","Крутить колесо","compass")}`,"Непредсказуемый рынок");
 return modalBox(marketEvents[game.market.index][0],`<p>Событие рынка учтено. С этими ресурсами вы начинаете следующий раунд.</p>${statlines(game.market.delta,true)}${cta("desk","На пульт управления","layout-dashboard")}`,"Колесо фортуны");
}
function show(kind,focus=true){
 modal=kind;const d=$("#dialog");let html="";
 if(kind==="play")html=playContent();
 if(kind==="map")html=modalBox("Логистический центр",'<img class="fullart" src="./center.webp" alt="Склад, зона погрузки и автопарк">',"Объект ЛЦ–01");
 if(kind==="stats")html=modalBox("Показатели центра",statlines(game.stats),"Текущее состояние");
 if(kind==="rules")html=modalBox("Правила игры",`<div class="stack"><p>Вы управляете одним логистическим центром. Можно играть самостоятельно или обсуждать решения командой за одним устройством.</p><div class="divider"><b>1. Ответьте на вопрос</b><p>Верный ответ приносит ${knowledgeMaximum/rounds.length} баллов и добавляет 1 к броску.</p></div><div class="divider"><b>2. Выберите решение</b><p>Сопоставьте стоимость, риск и доступные ресурсы. Состояние центра переходит в следующий раунд.</p></div><div class="divider"><b>3. Бросьте виртуальный кубик</b><p>Итог 1–2 означает неудачу, 3–4 — частичный успех, 5–6 — большой успех. Слабая ИТ-система или усталая команда могут дать штраф. Итог всегда от 1 до 6.</p></div><p>Начальный бюджет — 1 000 ЛК. После 5-го, 10-го и 15-го раундов центр получает соответственно 650, 800 и 900 ЛК. Каждая поставка также даёт до 15 пунктов энергии, 8 запасов и 6 состояния склада. Колесо фортуны вращается один раз после 10-го раунда.</p><p>В 11-м раунде можно заключить договор. Успех даст помощь в раунде 12, 13 или 17 в зависимости от партнёра. В финале вы решаете, вложить ли 0%, 15%, 45% или 80% остатка бюджета. При неудаче вложение теряется, при частичном успехе фонд возвращает 1,5 суммы, при большом — 2 суммы (3 для вложения 80%). После 20-го раунда получите до 1 000 баллов за эффективность (800), знания (120) и достижения (80).</p><p class="note">Партия сохраняется в этом браузере. Результат можно показать на экране или сохранить через печать в PDF.</p></div>${cta("close","Всё понятно","check")}`);
 if(kind==="reset")html=modalBox("Начать новую игру?",`<p>Текущий отчёт будет заменён новой партией. При необходимости сначала сохраните его в PDF.</p>${cta("newGame","Начать заново","rotate-ccw")}${cta("close","Вернуться к отчёту","clipboard-list",true)}`);
 $("#dialog-body").innerHTML=html;d.setAttribute("aria-labelledby","modal-title");if(!d.open)d.showModal();
 if(focus){d.scrollTop=0;$("#modal-title").focus({preventScroll:true});}
}
function closeDialog(){if($("#dialog").open)$("#dialog").close();modal="";}
function randomFace(size){return Math.floor(Math.random()*size)+1;}
function animateRoll(isMarket){
 if(busy || game.phase!==(isMarket?"market":"roll"))return;
 busy=true;const face=randomFace(isMarket?8:6);
 if(isMarket)spinMarket(game,face-1);else resolveTurn(game,face);
 save();render();
 const target=$(isMarket?".wheel":".die");if(target){target.style.setProperty("--rotation",(1080-(face-1)*45)+"deg");target.classList.add(isMarket?"spinning":"rolling");}
 $("#dialog .primary").disabled=true;
 setTimeout(()=>{busy=false;if($("#dialog").open&&modal==="play")show("play");},matchMedia("(prefers-reduced-motion: reduce)").matches?0:isMarket?1050:580);
}
document.addEventListener("click",event=>{
 const b=event.target.closest("[data-action]");if(!b||b.disabled||busy)return;
 const action=b.dataset.action,idx=Number(b.dataset.index);
 if(action==="desk" || (action==="close" && modal==="play" && ["result","marketResult"].includes(game.phase))){
  game.atDesk=true;save();closeDialog();page="home";render();window.scrollTo(0,0);
  $('[data-action="advance"]').focus({preventScroll:true});return;
 }
 if(action==="close")return closeDialog();
 if(["home","journal"].includes(action)){page=action;render();window.scrollTo(0,0);return;}
 if(["rules","stats","map","reset"].includes(action))return show(action);
 if(action==="print")return window.print();
 if(action==="newGame"){game=freshGame();save();closeDialog();render();window.scrollTo(0,0);return;}
 if(action==="play"){if(game.phase==="brief"){game.phase="quiz";save();render();}return show("play");}
 if(action==="answer"||action==="option"){
  game[action]=idx;save();show("play",false);$(`[data-action="${action}"][data-index="${idx}"]`).focus({preventScroll:true});return;
 }
 if(action==="confirmAnswer"&&game.phase==="quiz"&&game.answer!==null)game.phase="strategy";
 if(action==="confirmOption"&&game.phase==="strategy"&&game.option!==null)game.phase="roll";
 if(action==="roll"||action==="spin")return animateRoll(action==="spin");
 if((action==="advance" && game.atDesk) || (action==="extend" && game.legacyReport)){
  if(action==="extend"){delete game.legacyReport;game.phase="result";}
  delete game.atDesk;nextRound(game);save();render();
  if(game.phase==="market")show("play");else{closeDialog();window.scrollTo(0,0);if(game.phase==="brief" && !Object.keys(game.entry).length){game.phase="quiz";save();render();show("play");}else if(Object.keys(game.entry).length && game.phase==="brief"){show("stats");$("#dialog-body").innerHTML=modalBox("Состояние к началу раунда",`<p>${r().intro}</p>${game.refillRound===game.round?`<p class="feedback">Плановое пополнение: +${supplies[game.grants.at(-1)].budget} ЛК, до +15 энергии, +8 запасов и +6 состояния склада.</p>`:""}${statlines(game.entry,true)}${cta("play","Начать раунд","dices")}`,`Раунд ${pad(game.round+1)} · ${r().name}`);}}
  return;
 }
 save();render();show("play");
});
$("#dialog").addEventListener("cancel",e=>{if(busy)e.preventDefault();else if(modal==="play" && ["result","marketResult"].includes(game.phase)){e.preventDefault();$('[data-action="desk"]').click();}});
$("#dialog").addEventListener("click",e=>{if(!busy&&e.target===$("#dialog")){const box=e.target.getBoundingClientRect();if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)$("#dialog [data-action=close]").click();}});
let previouslyOpen=[];
window.addEventListener("beforeprint",()=>{previouslyOpen=[...document.querySelectorAll("details:not([open])")];previouslyOpen.forEach(el=>el.open=true);});
window.addEventListener("afterprint",()=>previouslyOpen.forEach(el=>el.open=false));
render();
