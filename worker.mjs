// The Python build replaces this marker with the self-contained HTML string.
const game = "__LUDUS_HTML__"
export default {
  async fetch(request) {
    const url = new URL(request.url)
    if (!['GET','HEAD'].includes(request.method)) return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}})
    if (url.pathname==='/health') return Response.json({game:'Ludus',first:2,latest:40})
    if (!['/','/index.html'].includes(url.pathname)) return new Response('Not found',{status:404})
    return new Response(request.method==='HEAD'?null:game,{headers:{
      'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-cache',
      'X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'
    }})
  }
}
