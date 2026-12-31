// D1 has a 2 MB row limit. The existing vault accepts up to 4.5 MB of ASCII.
import { createHash, randomUUID } from 'node:crypto';

export function store(db) {
  const query = (sql, ...args) => db.prepare(sql).bind(...args);
  return {
    async getWithMetadata(id) {
      const {results} = await query(
        'SELECT tag,part,content FROM qike_records LEFT JOIN qike_parts USING(id) WHERE id=? ORDER BY part', id
      ).all();
      if (!results.length) return null;
      return {etag: results[0].tag, data: JSON.parse(results.map(x=>x.content).join(''))};
    },
    async setJSON(id, data, options) {
      const tag = randomUUID();
      const expires = id.startsWith('pair/') ? (data.expires ?? Date.now()+300000) : null;
      const first = options.onlyIfNew ?
        query('INSERT INTO qike_records(id,tag,expires) VALUES(?,?,?) ON CONFLICT(id) DO NOTHING',id,tag,expires) :
        query('UPDATE qike_records SET tag=?,expires=? WHERE id=? AND tag=?',tag,expires,id,options.onlyIfMatch);
      // A losing writer cannot touch any chunks. D1 commits the entire batch atomically.
      const guard = 'EXISTS(SELECT 1 FROM qike_records WHERE id=? AND tag=?)';
      const batch = [first, query('DELETE FROM qike_parts WHERE id=? AND '+guard,id,id,tag)];
      const content = JSON.stringify(data);
      for(let i=0; i<content.length; i+=900000) {
        batch.push(query('INSERT INTO qike_parts(id,part,content) SELECT ?,?,? WHERE '+guard,
          id,i/900000,content.slice(i,i+900000),id,tag));
      }
      const [result] = await db.batch(batch);
      return {modified: result.meta.changes===1};
    }
  };
}

export async function allow(db, request) {
  const minute = Math.floor(Date.now()/60000);
  const ip = request.headers.get('CF-Connecting-IP') || 'local';
  const key = createHash('sha256').update(minute+'|'+ip).digest('hex');
  const {n} = await db.prepare(
    'INSERT INTO qike_limits(client,minute,n) VALUES(?,?,1) ON CONFLICT(client) DO UPDATE SET n=n+1 RETURNING n'
  ).bind(key,minute).first();
  if(n===1) {
    await db.batch([
      db.prepare('DELETE FROM qike_limits WHERE minute < ?').bind(minute-1),
      db.prepare('DELETE FROM qike_records WHERE expires < ?').bind(Date.now()-300000)
    ]);
  }
  return n<=90;
}
