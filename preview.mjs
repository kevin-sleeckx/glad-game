import http from 'node:http'
import worker from './dist/server/index.js'
function option(flag,fallback){
  const pos=process.argv.indexOf(flag)
  return pos===-1?fallback:process.argv[pos+1]
}
http.createServer(async (req,res)=>{
  const response=await worker.fetch(new Request('http://localhost'+req.url,{method:req.method}))
  res.writeHead(response.status,Object.fromEntries(response.headers))
  res.end(Buffer.from(await response.arrayBuffer()))
}).listen(Number(option('--port',3000)),option('--host','127.0.0.1'))
