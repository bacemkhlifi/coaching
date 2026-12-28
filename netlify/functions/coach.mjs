import {getStore} from '@netlify/blobs';
import {createHostedHandler} from '../../lib/hosted-app.mjs';
import {seed} from '../../.netlify/coach-seed.mjs';
const handle=createHostedHandler({getStore,seed,env:name=>Netlify.env.get(name)});
export default (request,context)=>handle(request,context);
export const config={path:['/en','/en/','/ar','/ar/','/','/index.html','/api/content','/api/admin/session','/api/admin/content','/api/admin/photo','/api/admin/logout','/admin','/admin/','/admin-assets/*','/media/*']};
