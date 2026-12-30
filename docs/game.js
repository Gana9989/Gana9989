'use strict'
const $ = id => document.getElementById(id)
const canvas = $('sky'), ctx = canvas.getContext('2d')
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const powerButtons = [...$('powers').children]
const powers = [
  ['Magnet','Collect tiles up to one lane away.','#54a9ff'],
  ['Shield','Recover the first three tiles you miss.','#ff5a95'],
  ['Slow time','Fly 25% slower for more time to steer.','#f4aa32'],
  ['Autopilot','Collect every third tile automatically.','#ffe843']
]
const source = 'https://raw.githubusercontent.com/Gana9989/Gana9989/refs/heads/main/assets/signal-run.svg'
const months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
const clamp = (x, a, b) => Math.max(a, Math.min(b,x))
const pad = (x,len=2) => String(x).padStart(len,'0')
function dateLabel(day) {
  const [y,m,d] = day.split('-')
  return `${months[+m-1]} ${+d}, ${y}`
}

// Draw a crisp pixel wordmark with offset shadows.
function logo() {
  const alphabet={
    S:[31,16,16,31,1,1,31],I:[31,4,4,4,4,4,31],
    G:[31,16,16,23,17,17,31],N:[17,25,25,21,19,19,17],
    A:[14,17,17,31,17,17,17],L:[16,16,16,16,16,16,31],
    R:[30,17,17,30,20,18,17],U:[17,17,17,17,17,17,14]
  }
  let html=''
  for (const [word,start,fill,shadow] of [['SIGNAL',0,'#f1f7ff','#546080'],['RUN',40,'#35ecf7','#086480']]) {
    let d=''
    Array.from(word).forEach((ch,i)=>alphabet[ch].forEach((row,y)=>{
      for(let x=0;x<5;x++) if(row & (16>>x)) d+=`M${i*6+x+start} ${y}h1v1h-1z`
    }))
    html+=`<path transform="translate(0 .85)" d="${d}" fill="${shadow}"/><path d="${d}" fill="${fill}"/>`
  }
  $('logo').innerHTML=`<g transform="translate(1.7 .45) skewX(-10)" shape-rendering="crispEdges">${html}</g>`
}
logo()

let state='ready', pilot=0, route=[], maxScore=0, best=0, score=0, combo=0
let hits=0, next=0, elapsed=0, targetLane=3, lane=3, shields=3, personalKey=''
let boardW=0, boardH=0, row=0, px=0, lastFrame=0, particles=[], popups=[], trail=[]
let flash=0, flashColor='', held=0, holdLeft=0, pointer=null, levelYear
function setLevel(data) {
  const {days,today}=data
  if (!days?.length || state!=='ready' || !/^\d{4}-\d\d-\d\d$/.test(today)) return
  if (days.some(([d,n])=>!/^\d{4}-\d\d-\d\d$/.test(d) || !Number.isSafeInteger(n) || n<1)) return
  levelYear=today.slice(0,4)
  maxScore=days.reduce((sum,[,n])=>sum+n,0)
  const start=new Date(today+'T00:00:00Z')
  start.setUTCFullYear(start.getUTCFullYear()-1)
  $('season').textContent=`Level ${levelYear} · GitHub activity`
  $('range').textContent=`${dateLabel(start.toISOString().slice(0,10))} — ${dateLabel(today)}`
  // One pickup per active day, always in calendar order. Long lane jumps
  // add steering time so a perfect run is possible even with arrow keys.
  let arrival=2.35, previous=3
  route=days.map(([date,value],i)=>{
    const y = new Date(date+'T00:00:00Z').getUTCDay()
    if(i) arrival+=1.21-.36*(i/days.length)+Math.max(0,Math.abs(y-previous)-1)*.125
    previous=y
    return {date,value,y,arrival}
  })
  personalKey=`signalRun:${levelYear}:${maxScore}:${days.length}`
  try {best=clamp(Number(localStorage.getItem(personalKey))||0,0,maxScore)} catch {best=0}
  updateScore()
}
setLevel(JSON.parse($('snapshot').textContent))
// The bundled level stays playable even if the public calendar is unavailable.
async function refresh() {
  try {
    const r=await fetch(source,{cache:'no-cache',credentials:'omit',signal:AbortSignal.timeout(5500)})
    if(!r.ok) return
    const match=(await r.text()).match(/<metadata id="level">([^<]+)<\/metadata>/)
    if (match) setLevel(JSON.parse(match[1]))
  } catch { /* Use the included contribution calendar. */ }
}
refresh()

function updateScore(){
  $('score').textContent=pad(score,3)
  $('target').textContent='/'+maxScore
  $('caught').textContent=pad(hits)
  $('count').textContent='/'+route.length
  $('chain').textContent=pad(combo)
  $('best').textContent=pad(best,3)
}
function selectPower(index){
  pilot=index
  powerButtons.forEach((el,i)=>el.setAttribute('aria-pressed', String(i===pilot)))
  const [name,description,color]=powers[pilot]
  $('explain').innerHTML=`<b style="color:${color}">${name}</b> · ${description}`
}
powerButtons.forEach((el,i)=>el.addEventListener('click',()=>selectPower(i)))
selectPower(0)
function controls(){
  const playing=state==='running', idle=state==='ready', paused=state==='paused', done=state==='complete'
  $('start').innerHTML=playing?'Ⅱ Pause':paused?'▶ Resume':done?'↻ Play again':'<span class="triangle"></span>Start run'
  $('overlay').hidden=!(paused||done)
  $('reset').hidden=idle||done
  $('again').textContent=paused?'Resume':'Play again'
  $('start').hidden=paused||done
  powerButtons.forEach(el=>el.disabled=playing||paused)
  if(paused||done) {
    $('summary').textContent=paused?'Flight paused':score===maxScore?'Perfect flight':'Run complete'
    $('result').textContent=paused?'On standby':`${score} / ${maxScore} points`
    $('detail').textContent=`${hits} of ${route.length} active days collected`
    $('status').textContent=$('summary').textContent+'. '+$('detail').textContent
    $('again').focus({preventScroll:true})
  }
  if(done) $('goal').innerHTML='<b>Try another power-up</b> or fly the same route again.'
  else if(!idle) updateNext()
}
function updateNext(){
  const tile=route[next]
  if (!tile) return
  const label=pilot===1?` · ${shields} ${shields===1?'save':'saves'} left`:pilot===3&&(next+1)%3===0?' · Auto catch':''
  $('goal').innerHTML=`<b>${dateLabel(tile.date)}</b> · ${tile.value} ${tile.value===1?'point':'points'}${label}`
}
function begin(){
  if (!route.length) return
  elapsed=hits=combo=score=next=flash=0
  targetLane=lane=3
  shields=3
  particles=[]; popups=[]; trail=[]
  state='running'
  controls();updateScore()
  $('status').textContent='Run started. Steer with the arrow keys or drag on the grid.'
  canvas.focus({preventScroll:true})
  lastFrame=performance.now()
}
function pause(){
  if(state!=='running') return
  held=0;pointer=null
  state='paused';controls()
}
function toggle(){
  if(state==='running') pause()
  else if(state==='paused') {
    state='running';controls()
    canvas.focus({preventScroll:true})
    lastFrame=performance.now()
  } else begin()
}
function finish(){
  state='complete';held=0;pointer=null
  if(score>best){
    best=score
    try {localStorage.setItem(personalKey,String(best))} catch {}
  }
  controls();updateScore()
}
$('start').onclick=toggle
$('reset').onclick=begin
$('again').onclick=toggle
window.addEventListener('blur',pause)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
function steer(step){
  targetLane=clamp(targetLane+step,0,6)
}
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey) return
  const dir=({ArrowUp:-1,KeyW:-1,ArrowDown:1,KeyS:1})[e.code]
  if(dir){
    e.preventDefault()
    if(e.repeat || state==='paused'||state==='complete') return
    if(state==='ready') begin()
    held=dir;holdLeft=.22;steer(dir)
  } else if (e.code==='Space' || e.code==='KeyP'){
    if(e.code==='Space' && e.target.closest('button') && state!=='running') return
    e.preventDefault()
    if(!e.repeat)toggle()
  } else if(e.code==='KeyR'&&!e.repeat) begin()
  else if(e.code==='Escape') pause()
  else if(e.code==='Enter'&&!e.target.closest('button,a')&&!e.repeat)toggle()
})
window.addEventListener('keyup',e=>{
  const dir=({ArrowUp:-1,KeyW:-1,ArrowDown:1,KeyS:1})[e.code]
  if(dir===held) held=0
})
function point(e){
  if(pointer!==e.pointerId || state!=='running')return
  targetLane=clamp(Math.floor((e.clientY-canvas.getBoundingClientRect().top)/row),0,6)
}
canvas.addEventListener('pointerdown',e=>{
  if(!e.isPrimary||e.button!==0)return
  if(state==='ready')begin()
  if(state!=='running')return
  pointer=e.pointerId;canvas.setPointerCapture(pointer);point(e)
})
canvas.addEventListener('pointermove',point)
canvas.addEventListener('lostpointercapture',()=>{pointer=null})

function resolvePickup(tile) {
  const diff=Math.abs(lane-tile.y)
  const auto=pilot===3 && (next+1)%3===0
  let hit=diff<.68 || (pilot===0&&diff<1.68)|| auto
  const saved=!hit&&pilot===1&&shields>0
  if(saved){shields--;hit=true}
  const assisted=diff>=.68 && hit
  const color=hit?(assisted?powers[pilot][2]:'#56ffc0'):'#ff6687'
  if(hit){score+=tile.value;hits++;combo++} else combo=0
  const y=row*(tile.y+.5)
  popups.push({y,life:.72,color,label:hit?(saved?'SAVE ':auto?'AUTO ':'')+'+'+tile.value:'MISS'})
  if(!reduced){
    flash=.28; flashColor=color
    for(let j=0;j<(hit?14:5);j++){
      const angle=Math.random()*Math.PI*2, speed=40+Math.random()*155
      particles.push({x:px,y,vx:Math.cos(angle)*speed,vy:Math.sin(angle)*speed,life:.26+Math.random()*.24,color})
    }
  }
  next++;updateScore();updateNext()
}
function tick(dt){
  if(held){
    holdLeft-=dt
    if(holdLeft<=0){steer(held);holdLeft=.095}
  }
  lane+=clamp(targetLane-lane,-dt*16,dt*16)
  elapsed+=dt*(pilot===2?.75:1)
  while(next<route.length && elapsed>=route[next].arrival) resolvePickup(route[next])
  if(next===route.length && elapsed>route.at(-1).arrival+.78)finish()
  flash=Math.max(0,flash-dt)
  for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt}
  for(const p of popups)p.life-=dt
  particles=particles.filter(p=>p.life>0)
  popups=popups.filter(p=>p.life>0)
  if(!reduced){
    for(const p of trail)p.x-=dt*255
    trail=trail.filter(p=>p.x>px-126)
    trail.push({x:px,y:(lane+.5)*row})
  }
}
function resize(){
  const ratio=Math.min(devicePixelRatio||1,2)
  boardW=canvas.clientWidth;boardH=canvas.clientHeight
  canvas.width=Math.round(boardW*ratio);canvas.height=Math.round(boardH*ratio)
  ctx.setTransform(ratio,0,0,ratio,0,0)
  row=boardH/7;px=Math.max(63,boardW*.17)
  trail=[]
}
new ResizeObserver(resize).observe(canvas)
resize()
function box(x,y,w,h,r,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()
}
function poly(coords, color){
  ctx.fillStyle=color;ctx.beginPath()
  coords.forEach(([x,y])=>ctx.lineTo(x,y))
  ctx.closePath();ctx.fill()
}
function disk(x,y,r,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()
}
function write(str,x,y,size,color,align='center'){
  ctx.font=`bold ${size}px Consolas,monospace`
  ctx.textBaseline='middle';ctx.fillStyle=color;ctx.textAlign=align
  ctx.fillText(str,x,y)
}
function backdrop(t){
  const step=clamp(row*.84,19,44)
  const offset=(state==='ready'?t*12:elapsed*62)%step
  ctx.fillStyle='#050a14'
  ctx.fillRect(0,0,boardW,boardH)
  for(let j=0;j<7;j++){
    const selected=Math.round(lane)===j
    const y=j*row
    for(let i=-1;i*step<boardW+step;i++){
      const x=i*step-offset+2
      box(x,y+2,step-4,row-4,4,selected?'#112a3c':'#0d1626')
    }
    if(selected) {
      const g=ctx.createLinearGradient(0,0,boardW,0)
      g.addColorStop(0,'#11def606');g.addColorStop(.18,'#11def61d');g.addColorStop(1,'#11def600')
      ctx.fillStyle=g;ctx.fillRect(0,y,boardW,row)
      ctx.fillStyle='#26efff';ctx.fillRect(0,y+2,3,row-4)
    }
  }
  const color=powers[pilot][2]
  const height=pilot===0?3:1, armX=px+Math.min(33,row*.78), armH=height*row/2-5, mid=(lane+.5)*row
  ctx.save()
  ctx.fillStyle=color+'0e';ctx.fillRect(px-row*.76,mid-armH,row*1.52,armH*2)
  ctx.strokeStyle=color;ctx.lineWidth=2
  ctx.beginPath()
  for(const sign of [1,-1]){
    const edge=mid+sign*armH
    ctx.moveTo(armX-8,edge)
    ctx.lineTo(armX,edge);ctx.lineTo(armX,edge-sign*9)
  }
  ctx.stroke();ctx.restore()
  if(flash>0){
    ctx.globalAlpha=flash*.25;ctx.fillStyle=flashColor;ctx.fillRect(0,0,boardW,boardH);ctx.globalAlpha=1
  }
  const end=state==='ready'?0:Math.round(boardW*next/route.length)
  if(end)box(0,boardH-3,end,3,0,'#3ce5eb')
}
function ship(y,t){
  const s=clamp(row/46,.58,1.22)
  const wobble=Math.sin(t*14)*4
  ctx.save()
  if (trail.length>1) {
    ctx.lineWidth=s*3;ctx.strokeStyle='#22c7e83d';ctx.beginPath()
    for(const p of trail)ctx.lineTo(p.x,p.y)
    ctx.stroke()
  }
  ctx.translate(px,y);ctx.scale(s,s)
  ctx.rotate(clamp((targetLane-lane)*.1,-.24,.24))
  ctx.shadowColor='#24edff';ctx.shadowBlur=7
  for(const sign of [-1,1])box(-76+wobble,sign*6-1.5,44-wobble,3,1.5,'#00ecff')
  box(-96-wobble, -1,58+wobble,2,1,'#008fec')
  ctx.shadowBlur=0
  poly([[-36,0],[-12,-18],[25,0],[-12,18]],'#af46ff')
  poly([[-36,0],[13,0],[-12,18]],'#6e39e4')
  poly([[6,-8],[29,0],[6,8]],'#31ecff')
  disk(0,0,20,'#21efff');disk(0,0,17.5,'#1d1328')
  const img=$('avatar')
  if (img.complete && img.naturalWidth) {
    ctx.beginPath();ctx.arc(0,0,17,0,Math.PI*2);ctx.clip();ctx.drawImage(img,-17,-17,34,34)
  }
  ctx.restore()
}
function pickup(x,y,value,auto){
  const size=Math.min(38,row*.78)
  const color=auto?'#ffe664':value>12?'#59f495':value>4?'#33de80':'#31c47f'
  ctx.save()
  ctx.translate(x,y)
  ctx.shadowColor=color+'6b';ctx.shadowBlur=15
  box(-size/2,-size/2,size,size,6,color)
  ctx.shadowBlur=0
  box(-size/2+3,-size/2+2,size-6,2,1,'#ffffff75')
  write(value,0,1,Math.min(17,size*(value>99?.39:.53)),'#062a20')
  ctx.restore()
}
function paint(now){
  const dt=Math.min(.05,Math.max(0,(now-lastFrame)/1000))
  lastFrame=now
  if(state==='running')tick(dt)
  const idle=state==='ready'
  const t=reduced||state==='paused'||state==='complete'?0:idle?now*.001:elapsed
  backdrop(t)
  if(idle){
    const count=boardW<550?4:7
    for(let i=0;i<Math.min(count,route.length);i++){
      const x=px+(boardW-px)*(.23+i*.70/(count-1))
      const d=route[i]
      pickup(x, (d.y+.5)*row+2*Math.sin(t*2+i*.9), d.value,pilot===3&&(i+1)%3===0)
    }
  } else {
    const speed=(boardW-px)/(boardW<550?3.4:5.4)
    for(let i=next;i<route.length;i++){
      const tile=route[i], x=px+((tile.arrival-elapsed)*speed)
      if(x>boardW+40)break
      pickup(x,(tile.y+.5)*row,tile.value,pilot===3&&(i+1)%3===0)
    }
  }
  ship((lane+.5)*row+(idle?Math.sin(t*2.5)*3:0),t)
  for (const p of particles){
    ctx.globalAlpha=clamp(p.life*3.8,0,1)
    box(p.x,p.y,4,4,1,p.color)
  }
  for (const p of popups){
    ctx.globalAlpha=clamp(p.life*3,0,1)
    write(p.label,px+row*.92,clamp(p.y-(.72-p.life)*40,14,boardH-16),15,p.color,'left')
  }
  ctx.globalAlpha=1
  requestAnimationFrame(paint)
}
requestAnimationFrame(paint)
