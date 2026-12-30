const params=new URLSearchParams(location.search)
const requested=Number(params.get('v'))
const V=releases[requested]?requested:releases.length-1
const enabled=releases.slice(2,V+1)
const practiceMode=params.get('practice')==='1'
let focusUnit=V
emit('setup')
