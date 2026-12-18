// SPDX-FileCopyrightText: Copyright (c) 2026 Wataru Ashihara <wataash0607@gmail.com>
// SPDX-License-Identifier: Apache-2.0
import {test,expect,openDeckSettings} from './fixtures';
import {CHORD_TONE_DECKS} from '../src/lib/chord-tone-selection';
import {DIATONIC_DIRECTIONS,DIATONIC_VARIANTS,parseDiatonicSelections} from '../src/lib/diatonic-selection';
import {preferDiatonicVariant} from './diatonic-fixture';
import type {Page} from '@playwright/test';
const showAll=async(page:Page)=>{await page.addInitScript(()=>{if(window===window.top)localStorage.setItem('music-flashcards:hidden-decks','[]');});};
async function ready(page:Page){await page.goto('/');await expect(page.locator('[data-deck="Guitar Fretboard"]')).toBeVisible({timeout:30000});}
async function study(page:Page,name:string){const row=page.locator(`[data-deck="${name}"]`);await expect(row).toBeVisible({timeout:30000});await row.locator('.deck-study').click({position:{x:20,y:20}});await expect(page.locator('.count.new')).not.toHaveText('0');}
async function preferChord(page:Page,chord:string){const count=await page.evaluate(async chord=>{const path='/src/lib/db.ts';const{db}=await import(path);const ids=(await db.notes.toArray()).filter(n=>n.tags==='chord-tones'&&n.fields[4]===chord).map(n=>n.id);return db.cards.filter(c=>ids.includes(c.nid)).modify({newOrder:-1});},chord);expect(count).toBeGreaterThan(0);}

test('shows triads by default and remembers custom chord deck visibility', async ({ page }) => {
  await ready(page);
  const { triads, fourNote } = CHORD_TONE_DECKS;
  await page.getByRole('button', { name: 'CHOOSE DECKS', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Decks', exact: true });
  const three = dialog.getByRole('checkbox', { name: triads, exact: true });
  const four = dialog.getByRole('checkbox', { name: `(Experimental) ${fourNote}`, exact: true });
  await expect(three).toBeChecked();
  await expect(four).not.toBeChecked();
  await expect(dialog.getByRole('checkbox', { name: 'Chord → Notes', exact: true })).toHaveCount(0);
  await three.uncheck();
  await four.check();
  await dialog.getByRole('button', { name: 'APPLY', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await page.reload();
  await expect(page.locator(`[data-deck="${fourNote}"]`)).toBeVisible();
  await expect(page.locator(`[data-deck="${triads}"]`)).toHaveCount(0);
});
for(const [kind,chords,tones] of [['triads',['C','F','B♭'],['C','E','G']],['fourNote',['C7','G7','B♭7'],['C','E','G','B♭']]] as const)test(`${kind} introduces basic chords in Jazz 1460 frequency order independently of key ranges`,async({page})=>{
 await showAll(page);await page.addInitScript(value=>{if(window===window.top)localStorage.setItem('music-flashcards:diatonic-selections',JSON.stringify(value));},Object.fromEntries(DIATONIC_DIRECTIONS.map(d=>[d,{majorKeys:[],minorKeys:[]}])));await ready(page);await study(page,CHORD_TONE_DECKS[kind]);const frame=page.frameLocator('iframe[title="card"]');
 for(const [i,chord] of chords.entries()){const question=frame.locator('.diatonic-question');await expect(question).toHaveText(chord);await expect(question.locator('.chord-symbol')).toHaveCSS('font-family',/Flashcard Chords/);await question.evaluate(()=>document.fonts.ready);const before=await question.boundingBox();await page.getByRole('button',{name:'SHOW ANSWER',exact:true}).click();if(i===0)await expect(frame.locator('.diatonic-notes > span')).toHaveText([...tones]);expect(await question.boundingBox()).toEqual(before);if(i<2)await page.getByRole('button',{name:'GOOD'}).click();}
});

test('shares chord notation with the independent decks and previews triad choices without a seventh',async({page})=>{
 await showAll(page);await ready(page);const row=page.locator(`[data-deck="${CHORD_TONE_DECKS.triads}"]`);await openDeckSettings(row,"Appearance");const dialog=page.getByRole('dialog',{name:'Appearance',exact:true});await expect(dialog.locator('.wheel')).toHaveCount(0);await expect(dialog.getByRole('radiogroup',{name:'Major seventh',exact:true})).toHaveCount(0);await expect(dialog.getByRole('radiogroup',{name:'Minor degree',exact:true})).toHaveCount(0);await dialog.getByRole('radio',{name:'-',exact:true}).check();await expect(dialog.getByRole('radiogroup',{name:'Minor chord',exact:true}).locator('.choice-preview')).toHaveText(['Am','A-','Amin','Ami']);await dialog.getByRole('button',{name:'APPLY',exact:true}).click();await preferChord(page,'Em7');await study(page,CHORD_TONE_DECKS.fourNote);await expect(page.frameLocator('iframe[title="card"]').locator('.diatonic-question')).toHaveText('E-7');await page.getByRole('button',{name:'SHOW ANSWER',exact:true}).click();await expect(page.frameLocator('iframe[title="card"]').locator('.diatonic-notes > span')).toHaveText(['E','G','B','D']);
});

for(const [variantId,origin] of [['minor-2-2-ø7',''],['minor-5-7-7','Harmonic / melodic minor'],['minor-7-11-°7','Harmonic minor'],['minor-4-5-7','Melodic minor']] as const)test(`shows the correct readable origin for ${variantId} on both sides`,async({page})=>{
 await page.setViewportSize({width:411,height:841});await showAll(page);const defaults=parseDiatonicSelections(null);const settings={...defaults,'degree-chord':{...defaults['degree-chord'],majorKeys:[],minorKeys:[0],relativeMajor:true,showCircle:false,minorChords:[variantId]}};await page.addInitScript(value=>{if(window===window.top)localStorage.setItem('music-flashcards:diatonic-selections',JSON.stringify(value));},settings);await ready(page);await preferDiatonicVariant(page,variantId,0);await study(page,'Diatonic Chords');const frame=page.frameLocator('iframe[title="card"]');const question=frame.locator('.diatonic-question');await question.evaluate(()=>document.fonts.ready);if(origin)await expect(frame.locator('.diatonic-source')).toHaveText(origin);else await expect(frame.locator('.diatonic-source')).toHaveCount(0);const metrics=await question.evaluate(el=>({main:parseFloat(getComputedStyle(el).fontSize),key:parseFloat(getComputedStyle(el.querySelector('.diatonic-key')!).fontSize),relative:parseFloat(getComputedStyle(el.querySelector('.diatonic-relative')!).fontSize)}));expect(metrics.main).toBeCloseTo(61.65,1);expect(metrics.key).toBeGreaterThan(39);expect(metrics.relative).toBeGreaterThan(33);const before=await question.boundingBox();await page.getByRole('button',{name:'SHOW ANSWER',exact:true}).click();expect(await question.boundingBox()).toEqual(before);if(origin)await expect(frame.locator('.diatonic-source')).toHaveText(origin);
});

test('retains old chord-to-notes review state when importing the split packages',async({page})=>{
 await ready(page);const result=await page.evaluate(async()=>{const p='/src/lib/db.ts';const{db,importDeckData}=await import(p);const chords=(await(await fetch('/__dev_deck/chord-tones')).json()).deck;const diatonic=(await(await fetch('/__dev_deck/diatonic-chords')).json()).deck;const note=chords.notes.find(n=>n.guid==='diatonic-chord-notes-Em7');const card=chords.cards.find(c=>c.nid===note.id);const model=chords.models.find(m=>m.mid===note.mid);const key=note.guid+'#0';await importDeckData({...chords,rootDeckNames:['Diatonic Chords'],decks:[{did:card.did,name:'Diatonic Chords::Chord → Notes'}],notes:[note],cards:[card],models:[model]});const state={key,fsrs:{state:2,reps:9,due:Date.now()+86400000},due:Date.now()+86400000,stateKind:'review',introducedDay:1,updatedAt:1234,updatedBy:'test'};await db.states.put(state);await importDeckData(diatonic);await importDeckData(chords);const kept=await db.states.get(key);const moved=await db.cards.where('key').equals(key).first();const deck=await db.decks.get(moved.did);return{state,kept,name:deck.name,old:(await db.decks.toArray()).some(d=>d.name==='Diatonic Chords::Chord → Notes')};});expect(result.kept).toEqual(result.state);expect(result.name).toBe(CHORD_TONE_DECKS.fourNote);expect(result.old).toBe(false);
});

for(const width of [320,411])test(`enlarged harmony text fits narrow cards at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:841});await showAll(page);await ready(page);await preferChord(page,'B♭°7');await study(page,CHORD_TONE_DECKS.fourNote);await page.getByRole('button',{name:'SHOW ANSWER',exact:true}).click();const frame=page.frameLocator('iframe[title="card"]');expect(await frame.locator('body').evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await page.getByRole('button',{name:'Back',exact:true}).click();await study(page,'II–V–I Progressions');await page.getByRole('button',{name:'SHOW ANSWER',exact:true}).click();expect(await frame.locator('body').evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
