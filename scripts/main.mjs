import {FIELDS,DEFAULT_QUICK,DEFAULT_BOARD,visualStats,actorClassSummary} from "./stats.mjs";
import {LANGUAGES,translate,damageLabel,conditionLabel} from "./i18n.mjs";
const ID="arkhron-party-inspector";
const {ApplicationV2,HandlebarsApplicationMixin}=foundry.applications.api;
const Base=HandlebarsApplicationMixin(ApplicationV2);
const get=k=>game.settings.get(ID,k);
const set=(k,v)=>game.settings.set(ID,k,v);
const lang=()=>game.settings.get(ID,"language")??"pt-BR";
const tr=key=>translate(key,lang());
const isGM=()=>game.user?.isGM && game.system.id==="dnd5e";
const selected=()=>canvas?.tokens?.controlled??[];
const localize=s=>game.i18n.localize(s);
const tokenUuid=t=>t?.document?.uuid;
let quick, board, settings, refreshTimer;
class InspectorSettings extends Base {
  static DEFAULT_OPTIONS={id:"api-settings",window:{title:"Party Inspector",resizable:true},position:{width:790,height:690},classes:["api-window","api-config"]};
  get title(){return "Party Inspector — "+tr("Configuração");}
  static PARTS={main:{template:"modules/"+ID+"/templates/settings.hbs"}};
  async _prepareContext(){
    const q=get("quickFields"),b=get("boardFields");
    return {auto:get("autoOpen"),groups:[...new Set(FIELDS.map(f=>f.group))].map(group=>({group:tr(group),fields:FIELDS.filter(f=>f.group===group).map(f=>({...f,label:tr(f.label),quick:q.includes(f.id),board:b.includes(f.id)}))}))};
  }
  _onRender(context,options){
    super._onRender(context,options);
    const el=this.element;
    const updateCounts=()=>{for(const mode of ["quick","board"])el.querySelector("[data-count='"+mode+"']").textContent=el.querySelectorAll("input[data-mode='"+mode+"']:checked").length+"/"+FIELDS.length;};
    el.querySelector(".api-settings-visual").addEventListener("change",updateCounts);
    for(const button of el.querySelectorAll("[data-bulk]"))button.addEventListener("click",()=>{for(const input of el.querySelectorAll("input[data-mode='"+button.dataset.target+"']")) input.checked=button.dataset.bulk==="all";updateCounts();});
    updateCounts();
    this.element.querySelector("[data-save]").addEventListener("click",async()=>{
      const read=mode=>[...this.element.querySelectorAll("input[data-mode='"+mode+"']:checked")].map(i=>i.value);
      await set("quickFields",read("quick")); await set("boardFields",read("board")); await set("autoOpen",this.element.querySelector("[name=auto]").checked);
      refresh(); this.close(); ui.notifications.info("Party Inspector: "+tr("Preferências salvas."));
    });
    this.element.querySelector("[data-default]").addEventListener("click",()=>{
      for(const i of this.element.querySelectorAll("input[data-mode]")) i.checked=(i.dataset.mode==="quick"?DEFAULT_QUICK:DEFAULT_BOARD).includes(i.value);
      this.element.querySelector("[name=auto]").checked=true;
      updateCounts();
    });
  }
}
function card(doc,fields){
  const isActor=doc?.documentName==="Actor";
  const actor=isActor?doc:doc?.actor;
  if(!actor)return null;
  const token=isActor?(canvas.tokens?.placeables??[]).find(t=>t.actor?.uuid===actor.uuid):doc.object;
  return {uuid:doc.uuid,name:doc.name??actor.name,image:(isActor?actor.img:doc.texture?.src)??actor.img??"icons/svg/mystery-man.svg",
    classSummary:actorClassSummary(actor,tr),actorCard:isActor,canFocus:isActor?!!token:doc.parent?.id===canvas.scene?.id,
    ...visualStats(actor,fields,{...CONFIG.DND5E,damageTypes:Object.fromEntries(Object.entries(CONFIG.DND5E.damageTypes??{}).map(([k,v])=>[k,damageLabel(k,lang())??v])),conditionTypes:Object.fromEntries(Object.entries(CONFIG.DND5E.conditionTypes??CONFIG.DND5E.conditions??{}).map(([k,v])=>[k,conditionLabel(k,lang())??v]))},localize,tr)};
}
async function addDocuments(docs){
  const ids=docs.filter(d=>d&&((d.documentName==="Actor"&&!d.pack)||(d.documentName==="Token"&&d.actor))).map(d=>d.uuid);
  if(!ids.length){ui.notifications.warn(tr("Arraste uma ficha de ator do mundo ou selecione um token."));return;}
  await set("roster",[...new Set([...get("roster"),...ids])]);openBoard();
}
async function addTokens(tokens){
  const ids=tokens.map(tokenUuid).filter(Boolean);
  if(!ids.length){ui.notifications.warn(tr("Selecione pelo menos um token na cena."));return;}
  await addDocuments(tokens.map(t=>t.document));
}
async function dropActor(event){
  event.preventDefault();event.stopPropagation();
  try{
    const Editor=foundry.applications.ux.TextEditor.implementation??foundry.applications.ux.TextEditor;
    const data=Editor.getDragEventData(event);
    if(!["Actor","Token"].includes(data?.type)||!data.uuid)return ui.notifications.warn(tr("Arraste uma ficha de ator do diretório de Atores."));
    const doc=await fromUuid(data.uuid);await addDocuments([doc]);
  }catch(error){console.error(ID,error);ui.notifications.warn(tr("Não foi possível adicionar esta ficha."));}
}
const CARD_TEMPLATE="modules/"+ID+"/templates/card.hbs";
function bindCardGroups(app){
  app.closedGroups??=new Set();
  for(const group of app.element.querySelectorAll("details[data-group]")){
    const key=group.closest("[data-card-uuid]")?.dataset.cardUuid+"::"+group.dataset.group;
    group.open=!app.closedGroups.has(key);
    group.addEventListener("toggle",()=>{if(group.open)app.closedGroups.delete(key);else app.closedGroups.add(key);});
  }
}
class Quick extends Base {
  get title(){return "Party Inspector — "+tr("Token");}
  static DEFAULT_OPTIONS={id:"api-quick",window:{title:"Party Inspector",resizable:true},position:{width:345,height:520,left:92,top:110},classes:["api-window","api-quick"]};
  static PARTS={main:{template:"modules/"+ID+"/templates/quick.hbs",templates:[CARD_TEMPLATE]}};
  async _prepareContext(){return {cards:selected().map(t=>card(t.document,get("quickFields"))).filter(Boolean)};}
  _onRender(context,options){
    super._onRender(context,options);
    bindCardGroups(this);
    this.element.querySelector("[data-pin]")?.addEventListener("click",()=>addTokens(selected()));
    this.element.querySelector("[data-board]")?.addEventListener("click",openBoard);
    this.element.querySelector("[data-settings]")?.addEventListener("click",openSettings);
  }
}
class Board extends Base {
  get title(){return "Party Inspector — "+tr("Grupo");}
  static DEFAULT_OPTIONS={id:"api-board",window:{title:"Party Inspector",resizable:true},position:{width:970,height:650},classes:["api-window","api-board"]};
  static PARTS={main:{template:"modules/"+ID+"/templates/board.hbs",templates:[CARD_TEMPLATE]}};
  async _prepareContext(){
    const fields=get("boardFields");
    const cards=await Promise.all(get("roster").map(async uuid=>{
      try {const d=await fromUuid(uuid);return (d?.documentName==="Actor"||d?.documentName==="Token"&&d.actor)?card(d,fields):{uuid,name:tr("Ficha ou token indisponível"),missing:true};}
      catch{return {uuid,name:tr("Token indisponível"),missing:true};}
    }));
    return {cards,count:cards.length};
  }
  _onRender(context,options){
    super._onRender(context,options);
    bindCardGroups(this);
    const el=this.element;
    const root=el.querySelector(".api-board-body");
    root.addEventListener("dragover",event=>{event.preventDefault();event.dataTransfer.dropEffect="copy";root.classList.add("api-dragging");});
    root.addEventListener("dragleave",event=>{if(!root.contains(event.relatedTarget))root.classList.remove("api-dragging");});
    root.addEventListener("drop",event=>{root.classList.remove("api-dragging");dropActor(event);});
    const search=el.querySelector("[data-search]");
    search.value=this.searchTerm??"";
    const filter=()=>{this.searchTerm=search.value;const term=search.value.toLocaleLowerCase("pt-BR").trim();for(const c of el.querySelectorAll("[data-card-name]"))c.hidden=!c.dataset.cardName.toLocaleLowerCase("pt-BR").includes(term);};
    search.addEventListener("input",filter);filter();
    el.querySelector("[data-add]").addEventListener("click",()=>addTokens(selected()));
    el.querySelector("[data-party]").addEventListener("click",()=>addTokens((canvas.tokens?.placeables??[]).filter(t=>t.actor?.type==="character"&&t.actor.hasPlayerOwner)));
    el.querySelector("[data-clear]").addEventListener("click",async()=>{if(await foundry.applications.api.DialogV2.confirm({window:{title:tr("Limpar painel?")},content:"<p>"+tr("Remover todos os tokens do painel? As fichas não serão alteradas.")+"</p>"})){await set("roster",[]);refresh();}});
    el.querySelector("[data-settings]").addEventListener("click",openSettings);
    for(const button of el.querySelectorAll("[data-remove]"))button.addEventListener("click",async()=>{await set("roster",get("roster").filter(u=>u!==button.dataset.remove));refresh();});
    for(const button of el.querySelectorAll("[data-sheet]"))button.addEventListener("click",async()=>{const doc=await fromUuid(button.dataset.sheet);(doc?.documentName==="Actor"?doc:doc?.actor)?.sheet?.render(true);});
    for(const button of el.querySelectorAll("[data-focus]"))button.addEventListener("click",async()=>{const d=await fromUuid(button.dataset.focus);const t=d?.documentName==="Actor"?(canvas.tokens?.placeables??[]).find(p=>p.actor?.uuid===d.uuid):d?.parent?.id===canvas.scene?.id?d.object:null;if(t){await canvas.animatePan({x:t.center.x,y:t.center.y});}else ui.notifications.info(tr("Nenhum token desta ficha na cena atual."));});
  }
}
function openSettings(){if(!isGM())return; settings??=new InspectorSettings();settings.render({force:true});}
function openBoard(){if(!isGM())return; board??=new Board();board.render({force:true});}
function openQuick(){if(!isGM())return;quick??=new Quick();quick.render({force:true});}
function refresh(){
  if(!isGM())return;
  if(quick?.rendered)quick.render();
  if(board?.rendered)board.render();
}
function queueRefresh(){clearTimeout(refreshTimer);refreshTimer=setTimeout(refresh,100);}
Hooks.once("init",()=>{
  if(game.system.id!=="dnd5e")return;
  game.settings.register(ID,"language",{name:"Party Inspector — Language / Idioma / Язык",hint:"Português • English • Español • Русский",scope:"client",config:true,type:String,choices:LANGUAGES,default:"pt-BR",requiresReload:true});
  Handlebars.registerHelper("arkhronInspectorT",key=>tr(key));
  for(const [key,value] of Object.entries({quickFields:DEFAULT_QUICK,boardFields:DEFAULT_BOARD}))game.settings.register(ID,key,{scope:"client",config:false,type:Array,default:value,onChange:queueRefresh});
  game.settings.register(ID,"roster",{scope:"world",config:false,type:Array,default:[],onChange:queueRefresh});
  game.settings.register(ID,"autoOpen",{name:tr("Abrir resumo ao selecionar um token"),hint:tr("Abre o painel individual automaticamente para o mestre."),scope:"client",config:true,type:Boolean,default:true});
  game.settings.registerMenu(ID,"options",{name:tr("Campos do Party Inspector"),label:tr("Configurar campos"),hint:tr("Escolha independentemente os campos exibidos em cada painel."),icon:"fa-solid fa-sliders",type:InspectorSettings,restricted:true});
  game.keybindings.register(ID,"board",{name:tr("Abrir painel do grupo"),editable:[{key:"KeyP",modifiers:["Alt"]}],onDown:()=>{if(!isGM())return false;openBoard();return true;},restricted:true});
});
Hooks.on("getSceneControlButtons",controls=>{
  if(!isGM()||!controls.tokens?.tools)return;
  const tools=controls.tokens.tools;
  tools["api-board"]={name:"api-board",title:"Party Inspector — Grupo",icon:"fa-solid fa-people-group",order:Object.keys(tools).length,button:true,visible:true,onChange:openBoard};
  tools["api-quick"]={name:"api-quick",title:"Party Inspector — Token",icon:"fa-solid fa-address-card",order:Object.keys(tools).length+1,button:true,visible:true,onChange:openQuick};
});
Hooks.on("controlToken",(_token,controlled)=>{
  if(!isGM())return;
  if(controlled&&get("autoOpen"))openQuick();
  else queueRefresh();
});
for(const hook of ["updateActor","deleteActor","updateToken","createToken","deleteToken","createItem","updateItem","deleteItem","createActiveEffect","updateActiveEffect","deleteActiveEffect","canvasReady"])Hooks.on(hook,queueRefresh);
Hooks.once("ready",()=>{if(isGM())game.modules.get(ID).api={openBoard,openQuick,openSettings,addSelected:()=>addTokens(selected())};});
