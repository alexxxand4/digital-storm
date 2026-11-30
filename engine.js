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
const marketAfter = 10;
const supplies = {
 5:{budget:650,energy:15,stock:8,facility:6},
 10:{budget:800,energy:15,stock:8,facility:6},
 15:{budget:900,energy:15,stock:8,facility:6}
};
function fundedBudget(g){return initial.budget+g.grants.reduce((sum,n)=>sum+supplies[n].budget,0);}
function optionCost(opt,budget){return opt.percent===undefined?opt.cost:Math.ceil(budget*opt.percent/100);}
function contract(g){
 const decision=g.log.find(l=>l.round===10);
 if(!decision || !decision.tier || decision.option===3)return null;
 const strong=decision.tier===2;
 return {name:rounds[10].options[decision.option].name.split(" · ")[0],round:[17,13,12][decision.option],
 change:decision.option===0?(strong?{service:8,eco:4}:{service:4}):{stock:strong?8:4,service:strong?6:3}};
}
const knowledgeMaximum = 120;
const outcomes=["Неудача","Частичный успех","Большой успех"];
function freshGame(){return {version:3,grants:[],round:0,phase:"brief",stats:{...initial},log:[],market:null,answer:null,option:null,entry:{}}}
function restoreGame(saved){
 if(!saved || ![1,2,3].includes(saved.version) || !rounds[saved.round] || !Array.isArray(saved.log) || !Object.keys(initial).every(k=>Number.isFinite(saved.stats?.[k])))return freshGame();
 if(saved.version===1){
  saved.version=2;
  saved.refilled=false;
  if(saved.market)saved.market.afterRound=3;
  if(saved.phase==="market")saved.phase="result";
  if(saved.phase==="finished")saved.legacyReport=true;
 }
 if(saved.version===2){
  saved.grants=saved.refilled?[5]:[];
  if(saved.phase==="finished")saved.legacyReport=saved.log.length;
  if(saved.phase==="market" && saved.round!==marketAfter-1)saved.phase="result";
  saved.version=3;
 }
 return saved;
}
function campaignLength(g){return g.legacyReport||rounds.length;}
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
 const cost=optionCost(opt,before.budget);
 if(cost>before.budget)throw Error("Недостаточно кредитов");
 const bonus=Number(g.answer===r.correct), loss=penalty(g.stats,opt);
 const total=Math.max(1,Math.min(6,raw+bonus-loss)),tier=Math.floor((total-1)/2);
 const payout=Math.round(cost*(opt.returns?.[tier]||0));
 apply(g.stats,{budget:payout-cost});apply(g.stats,opt.results[tier].change);
 if(g.round===14 && g.option===0 && tier>0 && contract(g)?.round===13)apply(g.stats,{it:3});
 if(before.facility<40 && opt.percent!==0)apply(g.stats,{stock:-3});
 g.log.push({round:g.round,answer:g.answer,option:g.option,raw,bonus,loss,total,tier,cost,payout,entry:{...g.entry},refill:g.refillRound===g.round,delta:difference(before,g.stats)});
 g.phase="result";
}
function nextRound(g){
 if(g.phase!=="result"&&g.phase!=="marketResult")return;
 if(marketDue(g)){g.phase="market";return;}
 if(g.round===rounds.length-1){g.phase="finished";return;}
 g.round++;
 const before={...g.stats};
 for(const [key,amount] of Object.entries(supplies)){
  const milestone=Number(key);
  if(g.round>=milestone && !g.grants.includes(milestone)){
   apply(g.stats,amount);g.grants.push(milestone);g.refillRound=g.round;
  }
 }
 const extra=(before.fleet<=3?4:0)+(before.stock<25?3:0);
 apply(g.stats,{service:-extra});apply(g.stats,rounds[g.round].crisis);
 const partner=contract(g);
 if(partner?.round===g.round+1)apply(g.stats,partner.change);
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
 const efficiency=Math.round(120*Math.min(1,s.budget/(g.legacyReport===6?initial.budget:fundedBudget(g)))+2*s.service+80*Math.min(1,s.fleet/6)+.8*(s.facility+crew+s.it+s.stock+s.eco));
 const correct=g.log.reduce((a,l)=>a+l.bonus,0);
 const knowledge=correct*knowledgeMaximum/campaignLength(g);
 const awards=[["Надёжная команда",s.staff>=10 && s.energy>=70],["Идеальный склад",s.facility>=75 && s.stock>=50],["Цифровой лидер",s.it>=75],["Клиент всегда прав",s.service>=80]].filter(x=>x[1]).map(x=>x[0]);
 return {efficiency,correct,knowledge,awards,total:efficiency+knowledge+awards.length*20};
}
