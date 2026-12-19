import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseNumber,validateMeasurements,calculateBmi,classifyBmi,estimateCalories,activityFactors,calculateBilan} from '../dist/calculators.mjs';
import {translations} from '../dist/ui.mjs';

test('accepts French decimals, Arabic and Persian digits',()=>{
  assert.equal(parseNumber('72,5'),72.5);
  assert.equal(parseNumber('٧٢٫٥'),72.5);
  assert.equal(parseNumber('۱۷۵'),175);
  assert.equal(parseNumber(' 175.5 '),175.5);
});
test('rejects empty, non-finite and ambiguous numbers',()=>{
  for(const raw of ['',null,undefined,Infinity,'NaN','1e2','72kg','1,2.3','-10','70,5,2']) assert.ok(Number.isNaN(parseNumber(raw)),String(raw));
});
test('BMI returns a rounded value and adult category',()=>{
  assert.deepEqual(calculateBmi({weight:'72',height:'175'}),{value:23.5,category:'categoryReference'});
  assert.deepEqual(calculateBmi({weight:'١٠٠',height:'٢٠٠'}),{value:25,category:'categoryOver'});
  assert.deepEqual(calculateBmi({weight:'72,5',height:'175'}),{value:23.7,category:'categoryReference'});
});
test('BMI category thresholds follow adult reference bands',()=>{
  for(const [value,category] of [[18.4,'categoryUnder'],[18.5,'categoryReference'],[24.9,'categoryReference'],[25,'categoryOver'],[29.9,'categoryOver'],[30,'categoryObesity']]) assert.equal(classifyBmi(value),category);
});
test('measurement limits and missing fields give usable errors',()=>{
  assert.deepEqual(validateMeasurements({weight:'',height:'0'}).errors,{weight:'errorRequired',height:'errorHeight'});
  assert.equal(validateMeasurements({weight:'20',height:'100'}).valid,true);
  assert.equal(validateMeasurements({weight:'400',height:'250'}).valid,true);
  for(const raw of [{weight:'401',height:'175'},{weight:'70',height:'251'},{weight:'-1',height:'175'}]) assert.throws(()=>calculateBmi(raw),RangeError);
});
test('Mifflin–St Jeor estimates are rounded to 10 kcal',()=>{
  const common={weight:'72',height:'175',age:'30',activity:'sedentary'};
  assert.equal(estimateCalories({...common,sex:'male'}).value,2000);
  assert.equal(estimateCalories({...common,sex:'female'}).value,1800);
  assert.equal(estimateCalories({...common,sex:'male',activity:'high'}).value,2880);
  assert.equal(estimateCalories({weight:'65',height:'165',age:'35',sex:'female',activity:'moderate'}).value,2090);
});
test('calorie calculator rejects unsupported ages and activity choices',()=>{
  const raw={weight:'72',height:'175',age:'30',sex:'male',activity:'light'};
  for(const patch of [{age:'19'},{age:'101'},{age:'30.5'},{sex:''},{activity:'constructor'},{activity:'10'}]) assert.throws(()=>estimateCalories({...raw,...patch}),RangeError);
  const outputs=Object.keys(activityFactors).map(activity=>estimateCalories({...raw,activity}).value);
  assert.deepEqual([...outputs].sort((a,b)=>a-b),outputs);
});
test('every language has the same complete set of messages',async()=>{
  const keys=Object.keys(translations.fr).sort();
  for(const [language,messages] of Object.entries(translations)) {
    assert.deepEqual(Object.keys(messages).sort(),keys,language);
    assert.ok(Object.values(messages).every(value=>typeof value==='string'&&value.length>0),language);
  }
  const html=(await Promise.all(['../dist/index.html','../private/admin.html','../private/login.html'].map(file=>readFile(new URL(file,import.meta.url),'utf8')))).join('\n');
  for(const match of html.matchAll(/data-i18n(?:-aria|-alt)?="([^"]+)"/g)) assert.ok(Object.hasOwn(translations.fr,match[1]),match[1]);
  assert.match(html,/<html lang="fr" dir="ltr">/);
});

test('bilan adds optional waist ratio without altering BMI',()=>{
  const common={weight:'72',height:'175',age:'30'};
  const plain=calculateBilan(common),complete=calculateBilan({...common,waist:'85',muscular:true});
  assert.equal(plain.value,23.5);assert.equal(plain.waistRatio,null);
  assert.equal(complete.value,plain.value);assert.ok(Math.abs(complete.waistRatio-85/175)<1e-10);assert.equal(complete.muscular,true);
  assert.equal(calculateBilan({...common,age:'65'}).older,true);
  assert.equal(calculateBilan({...common,age:'64'}).older,false);
});
test('bilan respects adult scope and waist-ratio limits',()=>{
  const common={weight:'72',height:'175',age:'30'};
  assert.equal(validateMeasurements({...common,waist:'0'},'bilan').errors.waist,'errorWaist');
  assert.throws(()=>calculateBilan({...common,age:'19'}),RangeError);
  const elevated=calculateBilan({weight:'140',height:'200',age:'30',waist:'110'});
  assert.equal(elevated.value,35);assert.equal(elevated.waistRatio,null);assert.equal(elevated.waistUnavailable,true);
  assert.equal(calculateBilan({...common,waist:'٨٥٫٥'}).waistRatio,85.5/175);
});
