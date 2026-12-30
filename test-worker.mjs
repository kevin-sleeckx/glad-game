import assert from 'node:assert/strict'
import worker from './dist/server/index.js'
import {readFileSync} from 'node:fs'
const html=readFileSync('./dist/index.html','utf8')
for (let v=2;v<=34;v++){
  const result=await worker.fetch(new Request('https://example.org/?v='+v))
  assert.equal(result.status,200)
  assert.equal(await result.text(),html)
}
assert.equal((await worker.fetch(new Request('https://example.org/',{method:'POST'}))).status,405)
assert.equal((await worker.fetch(new Request('https://example.org/unknown'))).status,404)
assert.equal((await (await worker.fetch(new Request('https://example.org/health'))).json()).latest,34)
console.log('Worker response checks passed')
