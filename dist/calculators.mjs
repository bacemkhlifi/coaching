export const activityFactors = Object.freeze({sedentary:1.2,light:1.375,moderate:1.55,high:1.725});

export function parseNumber(input) {
  if(typeof input === 'number') return Number.isFinite(input) ? input : NaN;
  if(typeof input !== 'string') return NaN;
  const value = input.trim().replace(/[\u200e\u200f\u061c]/g,'')
    .replace(/[\u0660-\u0669]/g,d=>String(d.charCodeAt(0)-0x0660))
    .replace(/[\u06f0-\u06f9]/g,d=>String(d.charCodeAt(0)-0x06f0))
    .replace(/\u066b/g,'.').replace(',','.');
  return /^\d+(?:\.\d+)?$/.test(value) ? Number(value) : NaN;
}

export function validateMeasurements(raw, type='bmi') {
  const errors = {};
  const values = {};
  const bounds = {weight:[20,400,'errorWeight'],height:[100,250,'errorHeight'],age:[20,100,'errorAge']};
  for(const key of ['calorie','bilan'].includes(type) ? ['weight','height','age'] : ['weight','height']) {
    const input=raw[key];
    const value=parseNumber(input);
    const [min,max,message]=bounds[key];
    if(input===undefined||input===null||String(input).trim()==='') errors[key]='errorRequired';
    else if(!Number.isFinite(value)||value<min||value>max||(key==='age'&&!Number.isInteger(value))) errors[key]=message;
    else values[key]=value;
  }
  if(type==='bilan') {
    const waist=raw.waist;
    if(waist!==undefined&&waist!==null&&String(waist).trim()!=='') {
      const value=parseNumber(waist);
      if(!Number.isFinite(value)||value<40||value>200)errors.waist='errorWaist';else values.waist=value;
    }
    values.muscular=raw.muscular===true||raw.muscular==='on';
  }
  if(type==='calorie') {
    if(!['female','male'].includes(raw.sex)) errors.sex='errorSex'; else values.sex=raw.sex;
    if(!Object.hasOwn(activityFactors,raw.activity)) errors.activity='errorActivity'; else values.activity=raw.activity;
  }
  return {valid:Object.keys(errors).length===0,errors,values};
}

export function classifyBmi(value) {
  if(!Number.isFinite(value)||value<=0) throw new RangeError('A positive BMI is required.');
  if(value<18.5) return 'categoryUnder';
  if(value<25) return 'categoryReference';
  if(value<30) return 'categoryOver';
  return 'categoryObesity';
}

export function calculateBmi(raw) {
  const checked=validateMeasurements(raw);
  if(!checked.valid) throw new RangeError('Invalid BMI measurements.');
  const value=Math.round((checked.values.weight/(checked.values.height/100)**2)*10)/10;
  return {value,category:classifyBmi(value)};
}

export function estimateCalories(raw) {
  const checked=validateMeasurements(raw,'calorie');
  if(!checked.valid) throw new RangeError('Invalid calorie measurements.');
  const {weight,height,age,sex,activity}=checked.values;
  const resting=10*weight+6.25*height-5*age+(sex==='male'?5:-161);
  const value=Math.round(resting*activityFactors[activity]/10)*10;
  return {value};
}

export function calculateBilan(raw){
  const checked=validateMeasurements(raw,'bilan');if(!checked.valid)throw new RangeError('Invalid assessment measurements.');
  const {weight,height,age,waist,muscular}=checked.values,preciseBmi=weight/(height/100)**2;
  return {value:Math.round(preciseBmi*10)/10,waistRatio:waist&&preciseBmi<35?waist/height:null,waistUnavailable:!!waist&&preciseBmi>=35,older:age>=65,muscular};
}
