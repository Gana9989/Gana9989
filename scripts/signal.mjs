// Avatar thumbnail embedded so the README image needs no external resources.
const portrait = 'data:image/jpeg;base64,/9j/2wCEAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDIBCQkJDAsMGA0NGDIhHCEyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMv/AABEIAGAAYAMBIgACEQEDEQH/xAGiAAABBQEBAQEBAQAAAAAAAAAAAQIDBAUGBwgJCgsQAAIBAwMCBAMFBQQEAAABfQECAwAEEQUSITFBBhNRYQcicRQygZGhCCNCscEVUtHwJDNicoIJChYXGBkaJSYnKCkqNDU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6g4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2drh4uPk5ebn6Onq8fLz9PX29/j5+gEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoLEQACAQIEBAMEBwUEBAABAncAAQIDEQQFITEGEkFRB2FxEyIygQgUQpGhscEJIzNS8BVictEKFiQ04SXxFxgZGiYnKCkqNTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqCg4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2dri4+Tl5ufo6ery8/T19vf4+fr/2gAMAwEAAhEDEQA/APO8D0FGB6Ciisj3rBgegowPQUUUBYMD0FJgegpSQBk1BPcrEdoG5v5U7ETnGCvInwPQU0si4zgEnA96pC6cKf756k9vpUSSusnmfebsWpqLOaWLh0NPA9BS4HoKpLeMx+bao9dpNW0dZBlTkeuMUrW3N4VYT+EdgegpMDHQUtB6UjUKKKKACiimSAshw5QjvTE3ZFW6kXfgKQ3rmq1K5YudxJPvSVokePVm5ybCijNGaZkB6VetpC6/Tiq62rtYvd/8s1lWL6kgn9MD86S3OH5dkB43DpUy1R0YebhP1NGjtSDgYyT7mlNZnrBRRRQAUUUUAUp4GB3qOpxtHP41DAI2uYhMxWIuN5Azhc8/pWnUVno97ql6YbaEEk5J/hXPqatPuediaKj70TS1Dw5I3n3UG0xkqIljOSxZgAT2AIyeOOlWx4Ju7mbZEFjt4sRmRvvSN/E2PTOcewrstL0ddLsbaISStsUb0dyVz1JA6DB54rXznms+dmapLqcJrHhL9zbWOnp5s5ILSuABGoBHJA7/AI9K5b7HNYzvBMhVxw6N1Br1fVrpbPTJ5iG4Q4IIGD2615aztIxd2LMxyWJySaE2zpoU1zXG0UUVR2BRRRSAKKKguJvKXA++entT3JnJQTkxZLqONwpyTnnHavUvDkFlDo0JsZBLHJ8zSYwWbvkdvTHtXjprofCviM6JdGGclrKU/OOuw/3h/WnKGmh5rxLnLXY9VPasHxBqTaHHHLbYaSVseSzYUjuf8+tazXMckUMkLq6uykFTkEHvXmOoX0mo3slzI5Yufl9l7AVkkdFOHOzX1rxMNX05LYWxifeGY7sjgHp+dc9S0lXY6oxUVZBR2oo7UFB2oo7UUAI7BELHoKzJHMjlm7/pVm9f7sYPuaqCtIo83F1Ly5F0CiiiqOQ1dK8Q3ukjyo2EtsTkwydPqO4P0pqTxzyymGHyYwfkTduwPTOBWZVi0fbLt7MKiS6nRhqjjNLoXqKKKg9UKD0oooAKKTcPUU2SQJGzZHApoTaWrKFwd07keuKjFGfegEetaI8SUuaTYUUZHrRketMkTpTlbYwb0OaTI3dRQeeOOaBp2ehrUUmR6il3D1FYnuXCik3D1H50Ej1FAz//2Q=='
const mono = "Consolas, 'Liberation Mono', 'DejaVu Sans Mono', monospace"
const bold = "Segoe UI, Arial, 'DejaVu Sans', sans-serif"
const text = (x,y,value,size,color,attr='') =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" ${attr}>${value}</text>`

// Dates and counts, shared with the playable version via SVG metadata.
export function signalRun(weeks, repoCount) {
  const days = weeks.flatMap(w => w.contributionDays)
  const today = days.at(-1).date
  const active = days.filter(d => d.contributionCount > 0)
  const level = {
    today, repoCount,
    days: active.map(d => [d.date, d.contributionCount])
  }
  const score = active.reduce((sum,d) => sum + d.contributionCount, 0)
  let streak = 0, longest = 0
  for (const d of days) {
    streak = d.contributionCount ? streak + 1 : 0
    longest = Math.max(streak, longest)
  }
  const count = n => n + (n === 1 ? ' DAY' : ' DAYS')
  const metrics = [['LEVEL',today.slice(0,4)],['STREAK',count(streak)],['REPOSITORIES',repoCount],['BEST STREAK',count(longest)]]
  const stats = metrics.map(([key,val],i) => `<g transform="translate(${36+i*236} 268)">
    <rect width="221" height="80" rx="14" fill="#0b1120" stroke="#25344b"/>
    ${text(18,31,key,12,'#8598b6','letter-spacing="1.9"')}
    ${text(18,64,val,27,'#e6ecf5',`font-family="${bold}" font-weight="900"`)}
  </g>`).join('\n  ')
  const powers = [
    ['TypeScript','#429dec','<path fill="#3178c6" d="M0 0h23v23H0z"/>'+text(3,19,'TS',15,'#051127','font-weight="900"')],
    ['C++','#ff508b','<path d="M12 0l11 6v12l-11 6L1 18V6z" fill="#fa427f"/>'+text(3,16,'C++',10,'#230e1d','font-weight="900"')],
    ['Java','#eea638','<path d="M2 12h15v3a7 7 0 0 1-14 0zM17 13c7-2 6 6-2 5M1 22h18M8 10C1 6 15 5 11 0M13 10c-4-2 2-4 2-6" fill="none" stroke="#eea638" stroke-width="1.6"/>'],
    ['JavaScript','#ffe653','<path fill="#f7df1e" d="M0 0h23v23H0z"/>'+text(3,19,'JS',15,'#181811','font-weight="900"')]
  ].map(([label,color,logo],i)=>`<g transform="translate(${136+i*210} 370)">
    <rect width="197" height="38" rx="19" stroke="${color}" stroke-opacity=".86" fill="${color}" fill-opacity=".105"/>
    <g transform="translate(12 7)">${logo}</g>
    ${text(45,25,label,15,'#e2eaf7','font-weight="bold"')}
  </g>`).join('\n  ')
  const cw = 928 / weeks.length
  const cx = i => +(36 + cw*(i+.5)).toFixed(2)
  const cy = j => 97 + j*18
  const base = [], signals = []
  // The ship follows active days and takes a short detour through empty weeks.
  const route = [{x:cx(0), y:cy(3), t:0}]
  let time = 0
  function move(x,y) {
    const prev=route.at(-1)
    time += Math.max(.135, Math.hypot(x-prev.x, y-prev.y)/133)
    route.push({x,y,t:time})
  }
  for (const [i,w] of weeks.entries()) {
    const byDay = new Map(w.contributionDays.map(d=>[d.weekday,d.contributionCount]))
    for (let j=0;j<7;j++) {
      const n = byDay.get(j) || 0
      const x = cx(i), y = cy(j)
      const rect = `<rect x="${(x-cw/2+.95).toFixed(2)}" y="${y-8}" width="${(cw-1.9).toFixed(2)}" height="16" rx="3"`
      base.push(`${rect} fill="#121a2a"/>`)
      if (!n) continue
      const last = route.at(-1)
      if (x-last.x>130) move(Math.round((x+last.x)/2),cy(i%2?2:4))
      move(x,y)
      signals.push({rect,n,t:time})
    }
  }
  move(963,cy(3))
  const duration = time+1.1
  const pct = t => (100*t/duration).toFixed(4)+'%'
  const keyframes = route.map(p=>`${pct(p.t)}{transform:translate(${p.x}px,${p.y}px)}`).join('\n    ')
  const glow = signals.map(({rect,n,t}) => {
    const color = n<3?'#11603d':n<7?'#169357':n<14?'#23bf6a':'#43e582'
    return `${rect} fill="${color}" class="tile" style="animation-delay:${(t-duration).toFixed(4)}s"/>`
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="478" viewBox="0 0 1000 478" role="img" aria-labelledby="title desc">
<title id="title">Signal Run · @Gana9989</title>
<desc id="desc">Play through ${score} contributions on ${active.length} active days. ${streak} days in the current streak. ${longest} days in the best streak.</desc>
<metadata id="level">${JSON.stringify(level)}</metadata>
<defs><clipPath id="helmet"><circle r="14.8"/></clipPath></defs>
<style>
  @media (prefers-reduced-motion:no-preference) {
    #player {animation:flight ${duration.toFixed(4)}s linear infinite}
    .tile {animation:pickup ${duration.toFixed(4)}s linear infinite}
    #jet {animation:thrust .34s ease-in-out infinite alternate}
    @keyframes thrust {to{transform:scaleX(.8);opacity:.72}}
    @keyframes pickup {0%{opacity:1}1%,16%{opacity:.14}24%,100%{opacity:1}}
    @keyframes flight {
    ${keyframes}
    ${pct(time)}{opacity:1;transform:translate(963px,151px)}
    ${pct(time+.22)}{opacity:0;transform:translate(977px,151px)}
    ${pct(time+.23)}{opacity:0;transform:translate(35px,151px)}
    ${pct(time+.6)},100%{opacity:1;transform:translate(${cx(0)}px,151px)}
    }
  }
</style>
<rect width="1000" height="478" rx="22" fill="#050710"/>
<g font-family="${mono}">
  ${text(36,51,'SIGNAL RUN · @GANA9989',15,'#05e6ff','font-weight="bold" letter-spacing="2.2"')}
  ${text(964,51,'HI-SCORE '+score,15,'#ffe34a','text-anchor="end" font-weight="bold"')}
  <g>${base.join('')}</g>
  <g>${glow.join('\n  ')}</g>
  <g id="player" transform="translate(241 151)">
    <g id="jet" stroke="#00dafa" stroke-width="3" stroke-linecap="round"><path d="M-65 -5H-36M-56 5H-36"/><path d="M-80 0H-49" opacity=".38"/></g>
    <path d="M-32 0L-12 -14L22 0L-12 14Z" fill="#bd44ff"/>
    <path d="M-30 0L-9 0L-12 14Z" fill="#6941dc"/>
    <circle r="17" fill="#00eaff"/>
    <image id="avatar" href="${portrait}" x="-15" y="-15" width="30" height="30" clip-path="url(#helmet)"/>
  </g>
  ${stats}
  ${text(36,394,'POWER-UPS',13,'#a0b3cc')}
  ${powers}
  ${text(36,451,'Fly through my contribution grid and collect every active day.',13,'#8da1bf')}
  <g transform="translate(807 425)">
    <rect width="157" height="36" rx="18" fill="#09232e" stroke="#148aa1"/>
    <path d="M18 11L29 18L18 25Z" fill="#00ecff"/>
    ${text(40,23,'PLAY NOW',15,'#56eaff','letter-spacing="1.6" font-weight="bold"')}
    <path d="M131 23L141 13M131 13H141V23" stroke="#4beaff" fill="none" stroke-width="1.6"/>
  </g>
</g>
</svg>\n`
}
