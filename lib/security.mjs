import {randomBytes,scrypt,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
const derive=promisify(scrypt);
export async function passwordRecord(password){const salt=randomBytes(16).toString('hex');const hash=await derive(password,salt,64);return {salt,hash:hash.toString('hex')};}
export async function verifyPassword(password,record){if(typeof password!=='string'||password.length>128||!record)return false;const actual=await derive(password,record.salt,64),expected=Buffer.from(record.hash,'hex');return expected.length===actual.length&&timingSafeEqual(expected,actual);}
export function equalSecret(left,right){if(typeof left!=='string'||typeof right!=='string')return false;const a=Buffer.from(left),b=Buffer.from(right);return a.length===b.length&&timingSafeEqual(a,b);}
export function imageExtension(buffer){
  if(!buffer.length||buffer.length>4*1024*1024)throw new Error('imageSize');
  if(buffer.length>4&&buffer[0]===0xff&&buffer[1]===0xd8&&buffer[2]===0xff)return 'jpg';
  if(buffer.length>8&&buffer.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))return 'png';
  if(buffer.length>12&&buffer.subarray(0,4).toString()==='RIFF'&&buffer.subarray(8,12).toString()==='WEBP')return 'webp';
  throw new Error('imageType');
}
