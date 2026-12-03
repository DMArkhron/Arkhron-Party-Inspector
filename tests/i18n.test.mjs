import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {LANGUAGES,translate,translationKeys,hasTranslation} from "../scripts/i18n.mjs";
test("all seven locales have a value for every declared key",()=>{
 assert.deepEqual(Object.keys(LANGUAGES),["pt-BR","en","es","ru","de","fr","it"]);
 for(const key of translationKeys)for(const language of Object.keys(LANGUAGES))assert.ok(hasTranslation(key,language),key+" "+language);
 assert.equal(translate("Custom user content","ru"),"Custom user content");
 assert.equal(translate(translationKeys[0],"pt-BR"),translationKeys[0]);
});
test("template translation keys are registered",()=>{
 for(const name of ["board.hbs","card.hbs","quick.hbs","settings.hbs"]){const source=readFileSync(new URL("../templates/"+name,import.meta.url),"utf8");const matches=[...source.matchAll(/\{\{arkhronInspectorT "([^"]+)"/g)];assert.ok(matches.length>0,name);for(const match of matches)assert.ok(translationKeys.includes(match[1]),match[1]);}
});

test("new locales render distinct translated labels",()=>{assert.equal(translate("Grupo","de"),"Gruppe");assert.equal(translate("Grupo","fr"),"Groupe");assert.equal(translate("Grupo","it"),"Gruppo");});

test("new languages cover damage and condition labels",async()=>{const {damageLabel,conditionLabel}=await import("../scripts/i18n.mjs");assert.equal(damageLabel("fire","de"),"Feuer");assert.equal(conditionLabel("blinded","fr"),"Aveuglé");assert.equal(conditionLabel("blinded","it"),"Accecato");});
