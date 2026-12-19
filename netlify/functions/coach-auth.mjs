import {getStore} from '@netlify/blobs';
import {createHostedHandler} from '../../lib/hosted-app.mjs';
import {seed} from '../../.netlify/coach-seed.mjs';
const handle=createHostedHandler({getStore,seed,env:name=>Netlify.env.get(name),authentication:true});
export default (request,context)=>handle(request,context);
export const config={path:['/api/admin/login','/api/admin/setup'],method:'POST',rateLimit:{action:'rate_limit',aggregateBy:'ip',windowSize:60,windowLimit:8}};
