import {test} from "node:test";
import assert from "node:assert/strict";
import {extractStats,fieldRows,DEFAULT_QUICK,FIELDS,visualStats,actorClassSummary} from "../scripts/stats.mjs";
import {translate,damageLabel} from "../scripts/i18n.mjs";
test("D&D 5.3: valores preparados, zero, conjuntos, unidades e CD",()=>{
  const actor={system:{attributes:{hp:{value:0,max:30,temp:3},ac:{value:17},spellcasting:"wis",spell:{dc:15,attack:{value:7}},init:{total:2},prof:3,movement:{walk:9,fly:12,units:"m"},senses:{ranges:{darkvision:18},units:"m"}},abilities:{wis:{value:18,mod:4,save:{value:7}}},skills:{prc:{passive:17},ins:{passive:14},inv:{passive:11}},traits:{di:{value:new Set(["fire"])},dr:{value:new Set(["cold"]),custom:"não mágico"},ci:{value:new Set(["poisoned"])}},spells:{spell1:{value:2,max:4}}},statuses:new Set(["prone"])};
  const s=extractStats(actor,{damageTypes:{fire:{label:"Fogo"},cold:{label:"Frio"}},conditionTypes:{poisoned:"Envenenado",prone:"Caído"}});
  assert.equal(s.hp,"0/30 (+3 temp.)");assert.equal(s.ac,"17");assert.equal(s.spellDC,"15");assert.equal(s.spellAttack,"+7");assert.match(s.movement,/Voar 12 m/);assert.match(s.senses,/18 m/);assert.equal(s.immunities,"Fogo");assert.equal(s.resistances,"Frio; não mágico");assert.equal(s.conditionImmunities,"Envenenado");assert.equal(s.conditions,"Caído");assert.match(s.passives,/Percepção 17/);assert.equal(s.slots,"1º 2/4");
});
test("dados ausentes não inventam valores; campos independentes",()=>{
  const s=extractStats({system:{attributes:{movement:{walk:0,units:"ft"}}}});
  assert.equal(s.movement,"Caminhar 0 pés");assert.equal(s.hp,"—");assert.equal(s.spellDC,"—");
  assert.deepEqual(fieldRows({},["ac","hp"]).map(x=>x.id),["hp","ac"]);
  assert.ok(DEFAULT_QUICK.every(id=>FIELDS.some(f=>f.id===id)));
});
test("cartões visuais respeitam os campos selecionados e destacam vida",()=>{
  const actor={system:{attributes:{hp:{value:18,max:31},ac:{value:18},movement:{walk:30,units:"ft"}},skills:{prc:{passive:13},ins:{passive:15},inv:{passive:14}}}};
  const v=visualStats(actor,["hp","ac","movement","passives"]);
  assert.equal(v.hp.percent,58);assert.equal(v.hp.level,"healthy");assert.equal(v.hero[0].value,"18");
  assert.deepEqual(v.groups.flatMap(g=>g.rows).find(r=>r.id==="passives").parts,[{label:"Percepção",value:"13"},{label:"Intuição",value:"15"},{label:"Investigação",value:"14"}]);
  assert.equal(visualStats(actor,["ac"]).hp,null);
  assert.equal(visualStats(actor,[]).hasFields,false);
});
test("classes, multiclasses e idioma",()=>{
  const actor={items:[{type:"class",name:"Rogue",system:{levels:3}},{type:"class",name:"Fighter",system:{levels:2}}]};
  assert.equal(actorClassSummary(actor),"Rogue Nv. 3 / Fighter Nv. 2 · Nível 5");
  assert.equal(actorClassSummary(actor,key=>translate(key,"en")),"Rogue Lv. 3 / Fighter Lv. 2 · Level 5");
  assert.equal(actorClassSummary({type:"npc",system:{details:{cr:2}}}),"ND 2");
  assert.equal(damageLabel("necrotic","ru"),"Некротическая энергия");
  assert.equal(extractStats({system:{skills:{prc:{passive:13}}}}, {}, x=>x, x=>translate(x,"es")).passives,"Percepción 13");
  assert.equal(visualStats({system:{attributes:{hp:{value:1,max:30}}}},["hp"]).hp.level,"healthy");
});
test("atributos aparecem no bloco principal, sem duplicação em perícias",()=>{
  const actor={system:{abilities:{str:{value:11,mod:0},dex:{value:12,mod:1},wis:{value:18,mod:4}}}};
  const v=visualStats(actor,["abilities","ac","passives"]);
  assert.deepEqual(v.abilityTiles.map(x=>[x.label,x.score,x.modifier]),[["FOR","11","+0"],["DES","12","+1"],["SAB","18","+4"]]);
  assert.ok(!v.groups.flatMap(g=>g.rows).some(r=>r.id==="abilities"));
  assert.equal(visualStats(actor,["ac"]).abilityTiles.length,0);
});
