"use strict";
const initial = {budget:1000,fleet:6,staff:12,service:80,facility:100,it:100,stock:100,energy:100,eco:70};
const metrics = {
 budget:["Бюджет","ЛК","coins"],fleet:["Автопарк","маш.","truck"],staff:["Персонал","чел.","users"],service:["Сервис","%","headset"],
 facility:["Состояние склада","%","warehouse"],it:["Надёжность ИТ","%","cpu"],stock:["Товарные запасы","%","boxes"],energy:["Энергия команды","%","battery-charging"],eco:["Экологичность","%","leaf"]
};
const marketEvents = [
 ["Государственная субсидия",{budget:100}],["Поставщик-спасатель",{stock:10,service:4}],
 ["Бесплатное обучение",{energy:10}],["Зелёный транспортный коридор",{eco:12,service:2}],
 ["Подорожание топлива",{budget:-120,eco:-5}],["Сбой сканеров",{it:-12,stock:-4}],
 ["Поломка оборудования",{facility:-10}],["Сотрудник пропустил смену",{staff:-1,energy:-10}]
];
const marketAfter = 5;
const reserve = {budget:650, energy:15, stock:8, facility:6};
const reserveNote = "Центр получил ещё 650 ЛК. Новая смена восстановила до 15 пунктов энергии, поставка пополнила запасы максимум на 8 пунктов, техобслуживание вернуло складу до 6 пунктов состояния.";
const knowledgeMaximum = 120;
const outcomes=["Неудача","Частичный успех","Большой успех"];
function freshGame(){return {version:2,refilled:false,round:0,phase:"brief",stats:{...initial},log:[],market:null,answer:null,option:null,entry:{}}}
function restoreGame(saved){
 if(!saved || ![1,2].includes(saved.version) || !rounds[saved.round] || !Array.isArray(saved.log) || !Object.keys(initial).every(k=>Number.isFinite(saved.stats?.[k])))return freshGame();
 if(saved.version===1){
  saved.version=2;
  saved.refilled=false;
  if(saved.market)saved.market.afterRound=3;
  if(saved.phase==="market")saved.phase="result";
  if(saved.phase==="finished")saved.legacyReport=true;
 }
 return saved;
}
function campaignLength(g){return g.legacyReport?6:rounds.length;}
function marketDue(g){return g.round+1===marketAfter && !g.market;}
function difference(before,after){
 return Object.fromEntries(Object.keys(initial).filter(k=>before[k]!==after[k]).map(k=>[k,after[k]-before[k]]));
}
function apply(stats,changes){
 for(const [k,v] of Object.entries(changes))stats[k]=Math.max(0,Math.min(metrics[k][1]==="%"?100:Infinity,stats[k]+v));
}
function penalty(stats,opt){
 return Number((opt.type==="d" && stats.it<40) || (opt.type==="m" && (stats.energy<35 || stats.staff<8)));
}
function resolveTurn(g,raw){
 if(g.phase!=="roll")return;
 const r=rounds[g.round], opt=r.options[g.option], before={...g.stats};
 if(opt.cost>before.budget)throw Error("Недостаточно кредитов");
 const bonus=Number(g.answer===r.correct), loss=penalty(g.stats,opt);
 const total=Math.max(1,Math.min(6,raw+bonus-loss)),tier=Math.floor((total-1)/2);
 apply(g.stats,{budget:-opt.cost});apply(g.stats,opt.results[tier].change);
 if(before.facility<40)apply(g.stats,{stock:-3});
 g.log.push({round:g.round,answer:g.answer,option:g.option,raw,bonus,loss,total,tier,entry:{...g.entry},refill:g.refillRound===g.round,delta:difference(before,g.stats)});
 g.phase="result";
}
function nextRound(g){
 if(g.phase!=="result"&&g.phase!=="marketResult")return;
 if(marketDue(g)){g.phase="market";return;}
 if(g.round===rounds.length-1){g.phase="finished";return;}
 g.round++;
 const before={...g.stats};
 if(g.round>=marketAfter && !g.refilled){
  apply(g.stats,reserve);
  g.refilled=true;
  g.refillRound=g.round;
 }
 const extra=(before.fleet<=3?4:0)+(before.stock<25?3:0);
 apply(g.stats,{service:-extra});apply(g.stats,rounds[g.round].crisis);
 g.entry=difference(before,g.stats);
 g.answer=null;g.option=null;g.phase="brief";
}
function spinMarket(g,index){
 if(g.phase!=="market")return;
 const before={...g.stats};apply(g.stats,marketEvents[index][1]);
 g.market={index,afterRound:g.round+1,delta:difference(before,g.stats)};g.phase="marketResult";
}
function score(g){
 const s=g.stats, crew=.6*s.energy+40*Math.min(1,s.staff/12);
 const efficiency=Math.round(120*Math.min(1,s.budget/(g.legacyReport?initial.budget:initial.budget+reserve.budget))+2*s.service+80*Math.min(1,s.fleet/6)+.8*(s.facility+crew+s.it+s.stock+s.eco));
 const correct=g.log.reduce((a,l)=>a+l.bonus,0);
 const knowledge=correct*knowledgeMaximum/campaignLength(g);
 const awards=[["Надёжная команда",s.staff>=10 && s.energy>=70],["Идеальный склад",s.facility>=75 && s.stock>=50],["Цифровой лидер",s.it>=75],["Клиент всегда прав",s.service>=80]].filter(x=>x[1]).map(x=>x[0]);
 return {efficiency,correct,knowledge,awards,total:efficiency+knowledge+awards.length*20};
}
