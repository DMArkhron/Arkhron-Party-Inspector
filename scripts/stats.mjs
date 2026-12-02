const dash = "—";
const num = v => v !== null && v !== undefined && v !== "" && Number.isFinite(Number(v));
const val = v => num(v) ? String(v) : dash;
const signed = v => num(v) ? (Number(v)>=0 ? "+" : "")+Number(v) : dash;
const abilityLabels = {str:"FOR",dex:"DES",con:"CON",int:"INT",wis:"SAB",cha:"CAR"};
const movementLabels = {walk:"Caminhar",fly:"Voar",swim:"Nadar",climb:"Escalar",burrow:"Escavar"};
const senseLabels = {darkvision:"Visão no escuro",blindsight:"Visão às cegas",tremorsense:"Sentido sísmico",truesight:"Visão verdadeira"};
const skillLabels = {acr:"Acrobacia",ani:"Adestrar Animais",arc:"Arcanismo",ath:"Atletismo",dec:"Enganação",his:"História",ins:"Intuição",itm:"Intimidação",inv:"Investigação",med:"Medicina",nat:"Natureza",prc:"Percepção",prf:"Atuação",per:"Persuasão",rel:"Religião",slt:"Prestidigitação",ste:"Furtividade",sur:"Sobrevivência"};
export const FIELDS = [
  ["hp","Pontos de vida","Defesas"],["ac","Classe de armadura","Defesas"],["spellDC","CD de magia","Magia"],["spellAttack","Ataque mágico","Magia"],
  ["initiative","Iniciativa","Combate"],["prof","Proficiência","Combate"],["passives","Percepção, Intuição e Investigação passivas","Perícias"],["allPassives","Todas as perícias passivas","Perícias"],
  ["abilities","Atributos e modificadores","Perícias"],["saves","Salvaguardas","Defesas"],["movement","Deslocamentos","Exploração"],["senses","Sentidos","Exploração"],
  ["immunities","Imunidades a dano","Defesas"],["resistances","Resistências a dano","Defesas"],["vulnerabilities","Vulnerabilidades","Defesas"],["conditionImmunities","Imunidades a condições","Defesas"],
  ["conditions","Condições atuais","Combate"],["slots","Espaços de magia","Magia"],["exhaustion","Exaustão","Combate"],["languages","Idiomas","Exploração"],["size","Tamanho","Exploração"]
].map(([id,label,group])=>({id,label,group}));
export const DEFAULT_QUICK=["hp","ac","spellDC","passives","movement","immunities","resistances","vulnerabilities","conditionImmunities","conditions"];
export const DEFAULT_BOARD=["hp","ac","spellDC","passives","saves","movement","immunities","resistances","vulnerabilities","conditionImmunities"];
const arr=v=>Array.isArray(v)?v:v instanceof Set?[...v]:typeof v==="string"&&v?[v]:[];
function label(map,key,localize) { const d=map?.[key]; return d ? localize(typeof d==="string"?d:d.label??key) : key==="ALL"?"Todos":key; }
function trait(t,map,localize,bypassMap) {
  if(!t) return dash;
  const a=arr(t.value).map(k=>label(map,k,localize));
  if(t.custom) a.push(String(t.custom));
  if(a.length&&arr(t.bypasses).length) a.push("Exceto: "+arr(t.bypasses).map(k=>label(bypassMap,k,localize)).join(", "));
  return a.join("; ")||dash;
}
function speeds(source,labels,units,includeZero=false) {
  if(!source) return dash;
  const data=source.speeds??source.ranges??source;
  const values=Object.entries(labels).filter(([k])=>num(data[k])&&(Number(data[k])>0||(includeZero&&k==="walk"))).map(([k,l])=>l+" "+data[k]+" "+units);
  if(source.hover) values.push("Pairar");
  if(source.special) values.push(String(source.special));
  return values.join(" · ")||dash;
}
export function extractStats(actor, config={}, localize=x=>x) {
  const s=actor?.system??{}, a=s.attributes??{}, hp=a.hp??{}, t=s.traits??{}, abilities=s.abilities??{}, skills=s.skills??{};
  const units=u=>({ft:"pés",m:"m",mi:"mi",km:"km"}[u]??u??"");
  const passive=keys=>keys.filter(k=>skills[k]).map(k=>skillLabels[k]+" "+val(skills[k].passive)).join(" · ")||dash;
  const slotList=Object.entries(s.spells??{}).filter(([k,v])=>(/^spell[1-9]$/.test(k)||k==="pact")&&num(v?.max)&&Number(v.max)>0).map(([k,v])=>(k==="pact"?"Pacto":k.slice(5)+"º")+" "+val(v.value)+"/"+val(v.max));
  const hasSpell=a.spellcasting||arr(actor?.items?.contents??actor?.items).some(i=>i?.type==="spell")||slotList.length;
  const dc=hasSpell?(a.spell?.dc??a.spelldc??abilities[a.spellcasting]?.dc):null;
  const attack=a.spell?.attack?.value??a.spell?.attack?.total??a.spell?.attack;
  return {
    hp:num(hp.value)?val(hp.value)+"/"+val(hp.effectiveMax??hp.max)+(Number(hp.temp)>0?" (+"+hp.temp+" temp.)":""):dash,
    ac:val(a.ac?.value??a.ac),spellDC:val(dc),spellAttack:hasSpell?signed(attack):dash,initiative:signed(a.init?.total??a.init?.mod),prof:signed(a.prof),
    passives:passive(["prc","ins","inv"]),allPassives:passive(Object.keys(skillLabels)),
    abilities:Object.entries(abilityLabels).filter(([k])=>abilities[k]).map(([k,l])=>l+" "+val(abilities[k].value)+" ("+signed(abilities[k].mod)+")").join(" · ")||dash,
    saves:Object.entries(abilityLabels).filter(([k])=>abilities[k]).map(([k,l])=>l+" "+signed(abilities[k].save?.value??abilities[k].save)).join(" · ")||dash,
    movement:speeds(a.movement,movementLabels,units(a.movement?.units),true),senses:speeds(a.senses,senseLabels,units(a.senses?.units)),
    immunities:trait(t.di,config.damageTypes,localize,config.itemProperties),resistances:trait(t.dr,config.damageTypes,localize,config.itemProperties),vulnerabilities:trait(t.dv,config.damageTypes,localize,config.itemProperties),conditionImmunities:trait(t.ci,config.conditionTypes??config.conditions,localize),
    conditions:arr(actor?.statuses).map(k=>label(config.conditionTypes??config.conditions,k,localize)).join(", ")||dash,
    slots:slotList.join(" · ")||dash,exhaustion:val(a.exhaustion),languages:[...arr(t.languages?.labels?.languages),...arr(t.languages?.labels?.ranged)].join("; ")||trait(t.languages,config.languages,localize),size:label(config.actorSizes,t.size??dash,localize)
  };
}
export function fieldRows(actor,selected,config,localize) {
  const stats=extractStats(actor,config,localize);
  return FIELDS.filter(f=>selected.includes(f.id)).map(f=>({...f,value:stats[f.id]}));
}
const VISUAL = {
  hp:["PV","fa-heart-pulse"],ac:["CA","fa-shield-halved"],spellDC:["CD de magia","fa-wand-sparkles"],spellAttack:["Ataque mágico","fa-wand-magic"],
  initiative:["Iniciativa","fa-bolt"],prof:["Proficiência","fa-star"],passives:["Passivas","fa-eye"],allPassives:["Todas as passivas","fa-eye"],
  abilities:["Atributos","fa-dice-d20"],saves:["Salvaguardas","fa-shield"],movement:["Deslocamento","fa-shoe-prints"],senses:["Sentidos","fa-eye"],
  immunities:["Imunidades","fa-shield"],resistances:["Resistências","fa-shield-halved"],vulnerabilities:["Vulnerabilidades","fa-heart-crack"],conditionImmunities:["Imunidades a condições","fa-ban"],
  conditions:["Condições","fa-circle-exclamation"],slots:["Espaços de magia","fa-wand-sparkles"],exhaustion:["Exaustão","fa-hourglass-half"],languages:["Idiomas","fa-language"],size:["Tamanho","fa-expand"]
};
export function visualStats(actor, selected, config, localize) {
  const rows=fieldRows(actor,selected,config,localize).map(r=>{
    const [short,icon]=VISUAL[r.id]??[r.label,"fa-circle-info"];
    const split=["passives","allPassives","abilities","saves","movement","senses","slots"].includes(r.id);
    const tags=["immunities","resistances","vulnerabilities","conditionImmunities","conditions","languages"].includes(r.id);
    const parts=(r.value==="—"?[]:split?r.value.split(" · "):tags?r.value.split(/;\s+|,\s+/):[]).map(str=>{
      const m=split?str.match(/^(.*?)\s+([+-]?\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?(?:\s+\([^)]*\))?(?:\s+(?:pés|m|km|mi))?)$/):null;
      return m?{label:m[1],value:m[2]}:{label:str};
    });
    return {...r,short,icon,parts,hasParts:parts.length>0,empty:r.value==="—"};
  });
  const hpRow=rows.find(r=>r.id==="hp"), hp=actor?.system?.attributes?.hp??{};
  const max=Number(hp.effectiveMax??hp.max),current=Number(hp.value);
  const percent=Number.isFinite(max)&&max>0&&Number.isFinite(current)?Math.round(Math.max(0,Math.min(1,current/max))*100):0;
  const heroIds=["ac","spellDC","spellAttack","initiative","prof"];
  const hero=rows.filter(r=>heroIds.includes(r.id));
  const rest=rows.filter(r=>r.id!=="hp"&&!heroIds.includes(r.id));
  const groups=[...new Set(rest.map(r=>r.group))].map(label=>({label,rows:rest.filter(r=>r.group===label)}));
  return {hp:hpRow?{value:hpRow.value,percent,level:percent>65?"healthy":percent>30?"wounded":"critical"}:null,hero,groups,hasFields:rows.length>0};
}
