const PAGE = 500, MAX_ITEM = 1e6;

// Everything that changed after `since`. A first read (since 0) skips deleted items.
export async function list(db, owner, since) {
  const { results } = await db.prepare('SELECT id, v, rev FROM items WHERE owner = ?1 AND rev > ?2 AND (?2 > 0 OR v IS NOT NULL) ORDER BY rev LIMIT ?3').bind(owner, since, PAGE).all();
  return { items: results.map(r => [r.id, r.v && JSON.parse(r.v), r.rev]), rev: results.at(-1)?.rev ?? since, more: results.length === PAGE };
}

const NEXT = '(SELECT COALESCE(MAX(rev), 0) + 1 FROM items WHERE owner = ?1)';
const PUT = `INSERT INTO items (owner, id, v, rev) VALUES (?1, ?2, ?3, ${NEXT}) ON CONFLICT (owner, id) DO UPDATE SET rev = excluded.rev, v = `;
const SQL = {
  set: PUT + 'excluded.v RETURNING v, rev',
  // Merges only the fields that were sent, in one step, so two devices can change different fields of the same day.
  // Returns no row when the item was deleted.
  patch: PUT + 'json_patch(items.v, excluded.v) WHERE items.v IS NOT NULL RETURNING v, rev',
  del: PUT + 'NULL RETURNING v, rev',
};
const isMap = v => v !== null && typeof v === 'object' && !Array.isArray(v);

// Runs all changes in one transaction. Every change states the final value, so sending one twice does no harm.
export async function save(db, owner, ops) {
  const results = [], run = [];
  for (const o of ops) {
    const r = { id: o?.id }; results.push(r);
    const del = o?.op === 'del', v = del ? null : JSON.stringify(o?.p);
    if (typeof o?.id !== 'string' || !/^[\w-]{1,100}$/.test(o.id) || !Object.hasOwn(SQL, o.op) || !(del || isMap(o.p))) r.error = 'invalid';
    else if (v?.length > MAX_ITEM) r.error = 'too_big';
    else run.push([r, db.prepare(SQL[o.op]).bind(owner, o.id, v)]);
  }
  if (run.length) (await db.batch(run.map(x => x[1]))).forEach(({ results: [row] }, i) => {
    const r = run[i][0];
    if (row) { r.v = row.v && JSON.parse(row.v); r.rev = row.rev; } else r.error = 'gone';
  });
  return results;
}
