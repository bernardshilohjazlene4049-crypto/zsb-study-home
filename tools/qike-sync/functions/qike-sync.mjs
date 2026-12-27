import { getStore } from '@netlify/blobs';
import { handle } from '../lib/service.mjs';

export default request => handle(request, () => getStore({name:'qike-sync-v1',consistency:'strong'}));
export const config = {
  rateLimit: {action:'rate_limit', aggregateBy:['ip','domain'], windowSize:60, windowLimit:90}
};
