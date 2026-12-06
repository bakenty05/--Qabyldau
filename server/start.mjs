import { createApp } from './app.mjs'
import { openStore } from './store.mjs'
import { createOperations } from './operations.mjs'
const db = openStore()
// Enable the existing one-time first-admin registration on this Render service.
const setupExpiresAt = Date.parse('2026-12-06T19:33:04.716Z')
if (process.env.RENDER_EXTERNAL_URL === 'https://qabyldau.onrender.com' && Date.now() < setupExpiresAt) {
  db.prepare(`INSERT OR IGNORE INTO bootstrap_keys (token_hash,expires_at)
    SELECT ?, ? WHERE NOT EXISTS (SELECT 1 FROM users WHERE role='admin')`)
    .run('f451a8263462f0efb47ec7a0c959e921c1c452e7acd0b8ab7df52b0f7d0c6a20',setupExpiresAt)
}
const operations = createOperations(db)
const { server } = createApp({db,operations})
const port = Number(process.env.PORT || 3001)
operations.start()
server.listen(port,process.env.HOST || '127.0.0.1',()=>console.log(`Е-Qabyldau: http://${process.env.HOST || '127.0.0.1'}:${port}`))
for (const signal of ['SIGINT','SIGTERM']) process.on(signal,()=>{operations.stop();server.close(()=>{ db.close(); process.exit(0) })})
