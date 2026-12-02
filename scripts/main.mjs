import {FIELDS,DEFAULT_QUICK,DEFAULT_BOARD,fieldRows} from "./stats.mjs";
const ID="arkhron-party-inspector";
const {ApplicationV2,HandlebarsApplicationMixin}=foundry.applications.api;
const Base=HandlebarsApplicationMixin(ApplicationV2);
const get=k=>game.settings.get(ID,k);
const set=(k,v)=>game.settings.set(ID,k,v);
const isGM=()=>game.user?.isGM && game.system.id==="dnd5e";
const selected=()=>canvas?.tokens?.controlled??[];
const localize=s=>game.i18n.localize(s);
const tokenUuid=t=>t?.document?.uuid;
let quick, board, settings, refreshTimer;
class InspectorSettings extends Base {
  static DEFAULT_OPTIONS={id:"api-settings",window:{title:"Party Inspector — Configuração",resizable:true},position:{width:620,height:650},classes:["api-window"]};
  static PARTS={main:{template:"modules/"+ID+"/templates/settings.hbs"}};
  async _prepareContext(){
    const q=get("quickFields"),b=get("boardFields");
    return {auto:get("autoOpen"),groups:[...new Set(FIELDS.map(f=>f.group))].map(group=>({group,fields:FIELDS.filter(f=>f.group===group).map(f=>({...f,quick:q.includes(f.id),board:b.includes(f.id)}))}))};
  }
  _onRender(context,options){
    super._onRender(context,options);
    this.element.querySelector("[data-save]").addEventListener("click",async()=>{
      const read=mode=>[...this.element.querySelectorAll("input[data-mode='"+mode+"']:checked")].map(i=>i.value);
      await set("quickFields",read("quick")); await set("boardFields",read("board")); await set("autoOpen",this.element.querySelector("[name=auto]").checked);
      refresh(); this.close(); ui.notifications.info("Party Inspector: preferências salvas.");
    });
    this.element.querySelector("[data-default]").addEventListener("click",()=>{
      for(const i of this.element.querySelectorAll("input[data-mode]")) i.checked=(i.dataset.mode==="quick"?DEFAULT_QUICK:DEFAULT_BOARD).includes(i.value);
      this.element.querySelector("[name=auto]").checked=true;
    });
  }
}
function card(doc,fields){
  const actor=doc?.actor;
  if(!actor)return null;
  return {uuid:doc.uuid,name:doc.name??actor.name,image:doc.texture?.src??actor.img,scene:doc.parent?.name??"",rows:fieldRows(actor,fields,CONFIG.DND5E,localize)};
}
async function addTokens(tokens){
  const ids=tokens.map(tokenUuid).filter(Boolean);
  if(!ids.length){ui.notifications.warn("Selecione pelo menos um token na cena.");return;}
  await set("roster",[...new Set([...get("roster"),...ids])]);
  openBoard();
}
class Quick extends Base {
  static DEFAULT_OPTIONS={id:"api-quick",window:{title:"Party Inspector — Token",resizable:true},position:{width:345,height:520,left:92,top:110},classes:["api-window","api-quick"]};
  static PARTS={main:{template:"modules/"+ID+"/templates/quick.hbs"}};
  async _prepareContext(){return {cards:selected().map(t=>card(t.document,get("quickFields"))).filter(Boolean)};}
  _onRender(context,options){
    super._onRender(context,options);
    this.element.querySelector("[data-pin]")?.addEventListener("click",()=>addTokens(selected()));
    this.element.querySelector("[data-board]")?.addEventListener("click",openBoard);
    this.element.querySelector("[data-settings]")?.addEventListener("click",openSettings);
  }
}
class Board extends Base {
  static DEFAULT_OPTIONS={id:"api-board",window:{title:"Party Inspector — Grupo",resizable:true},position:{width:850,height:580},classes:["api-window","api-board"]};
  static PARTS={main:{template:"modules/"+ID+"/templates/board.hbs"}};
  async _prepareContext(){
    const fields=get("boardFields");
    const cards=await Promise.all(get("roster").map(async uuid=>{
      try {const d=await fromUuid(uuid);return d?.documentName==="Token"&&d.actor?card(d,fields):{uuid,name:"Token indisponível",missing:true};}
      catch{return {uuid,name:"Token indisponível",missing:true};}
    }));
    return {cards};
  }
  _onRender(context,options){
    super._onRender(context,options);
    const el=this.element;
    el.querySelector("[data-add]").addEventListener("click",()=>addTokens(selected()));
    el.querySelector("[data-party]").addEventListener("click",()=>addTokens((canvas.tokens?.placeables??[]).filter(t=>t.actor?.type==="character"&&t.actor.hasPlayerOwner)));
    el.querySelector("[data-clear]").addEventListener("click",async()=>{if(await foundry.applications.api.DialogV2.confirm({window:{title:"Limpar painel?"},content:"<p>Remover todos os tokens do painel? As fichas não serão alteradas.</p>"})){await set("roster",[]);refresh();}});
    el.querySelector("[data-settings]").addEventListener("click",openSettings);
    for(const button of el.querySelectorAll("[data-remove]"))button.addEventListener("click",async()=>{await set("roster",get("roster").filter(u=>u!==button.dataset.remove));refresh();});
    for(const button of el.querySelectorAll("[data-sheet]"))button.addEventListener("click",async()=>{const doc=await fromUuid(button.dataset.sheet);doc?.actor?.sheet?.render(true);});
    for(const button of el.querySelectorAll("[data-focus]"))button.addEventListener("click",async()=>{const d=await fromUuid(button.dataset.focus);if(d?.parent?.id!==canvas.scene?.id){ui.notifications.info("O token está em outra cena.");return;}const t=d.object;if(t){await canvas.animatePan({x:t.center.x,y:t.center.y});}});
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
  for(const [key,value] of Object.entries({quickFields:DEFAULT_QUICK,boardFields:DEFAULT_BOARD}))game.settings.register(ID,key,{scope:"client",config:false,type:Array,default:value,onChange:queueRefresh});
  game.settings.register(ID,"roster",{scope:"world",config:false,type:Array,default:[],onChange:queueRefresh});
  game.settings.register(ID,"autoOpen",{name:"Abrir ao selecionar token",hint:"Abre o painel individual automaticamente para o mestre.",scope:"client",config:true,type:Boolean,default:true});
  game.settings.registerMenu(ID,"options",{name:"Campos do Party Inspector",label:"Configurar campos",hint:"Escolha independentemente os campos exibidos em cada painel.",icon:"fa-solid fa-sliders",type:InspectorSettings,restricted:true});
  game.keybindings.register(ID,"board",{name:"Abrir painel do grupo",editable:[{key:"KeyP",modifiers:["Alt"]}],onDown:()=>{if(!isGM())return false;openBoard();return true;},restricted:true});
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
for(const hook of ["updateActor","updateToken","createToken","deleteToken","createItem","updateItem","deleteItem","createActiveEffect","updateActiveEffect","deleteActiveEffect","canvasReady"])Hooks.on(hook,queueRefresh);
Hooks.once("ready",()=>{if(isGM())game.modules.get(ID).api={openBoard,openQuick,openSettings,addSelected:()=>addTokens(selected())};});
