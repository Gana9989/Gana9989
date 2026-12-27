// Run from the repo root with Node 20+ and an authenticated GitHub CLI.
import {execFileSync} from 'node:child_process'
import {readFileSync, writeFileSync} from 'node:fs'
import {strict as assert} from 'node:assert'

const query = `query($login: String!, $after: String) {
  user(login: $login) {
    followers { totalCount }
    repositories(first: 100, after: $after, privacy: PUBLIC, isFork: false, ownerAffiliations: OWNER) {
      nodes {
        name stargazerCount
        languages(first: 100, orderBy: {field: SIZE, direction: DESC}) {
          edges { size node { name } }
        }
      }
      pageInfo { hasNextPage endCursor }
    }
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date weekday contributionCount } }
      }
    }
  }
}`

const repos = []
let after = null, user
do {
  const input = JSON.stringify({query, variables: {login: 'Gana9989', after}})
  const response = JSON.parse(execFileSync('gh', ['api', 'graphql', '--input', '-'], {input, encoding: 'utf8'}))
  assert(!response.errors, 'GitHub could not return all the requested data')
  user = response.data.user
  repos.push(...user.repositories.nodes)
  const {hasNextPage, endCursor} = user.repositories.pageInfo
  after = hasNextPage ? endCursor : null
} while (after)

const calendar = user.contributionsCollection.contributionCalendar
const {weeks, totalContributions} = calendar
const days = weeks.flatMap(w => w.contributionDays)
const total = list => list.reduce((a, b) => a + b, 0)
assert(days.length >= 365 && weeks.length <= 54)
assert.equal(total(days.map(d => d.contributionCount)), totalContributions)
const end = new Date(days.at(-1).date)
const date = end.toLocaleDateString('en-GB', {day:'2-digit', month:'short', year:'numeric', timeZone:'UTC'})
const stars = total(repos.map(r => r.stargazerCount))
const colors = {
  'C++': '#ff578e', Java: '#f2b551', TypeScript: '#60aaff', HTML: '#ff7557',
  Python: '#66bdeb', CSS: '#b998fd', JavaScript: '#f4d953', C: '#9eb7ef',
  Batchfile: '#93c58a'
}
const font = "Consolas, 'Liberation Mono', 'DejaVu Sans Mono', monospace"
const escape = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const label = (x,y,s,size=14,fill='#a1b2ce',extra='') =>
  `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}"${extra ? ' '+extra : ''}>${escape(String(s))}</text>`
const strong = 'font-weight="bold"'
const right = 'text-anchor="end"'
const headline = 'letter-spacing="2.6" font-weight="bold"'
function panel(title, subtitle, h, contents, note) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="${h}" viewBox="0 0 1000 ${h}" role="img" aria-label="${title}">
  <rect x="1" y="1" width="998" height="${h-2}" rx="23" fill="#080d19" stroke="#363951"/>
  <g font-family="${font}">
    ${label(40,42,subtitle,13,'#a3b6d2',headline)}
    ${label(40,84,title,26,'#e8eefc',strong)}
    ${label(958,42,date.toUpperCase(),13,'#99acc8',right)}
    <path d="M40 111H960" stroke="#34415b" stroke-dasharray="7 14"/>
${contents}
    ${label(40,h-32,note,14)}
  </g>
</svg>\n`
}

// Preserve the portrait and typography when refreshing the four counters.
const stats = [
  ['REPOSITORIES',repos.length], ['STARS',stars],
  ['CONTRIBUTIONS',totalContributions], ['FOLLOWERS',user.followers.totalCount]
].map(([key,value],i) => {
  const x = 42+i*240
  return `  <g>
    ${label(x,490,key,12,'#a1b2cc','letter-spacing="1.8"')}
    <circle class="pulse" cx="${x+190}" cy="485" r="3" fill="#f45080" style="animation-delay:-${(i*.6).toFixed(1)}s"/>
    ${label(x,532,value,28,'#ebf3ff',strong)}
  </g>`
}).join('\n')
const banner = readFileSync('assets/profile.svg','utf8')
const placeholder = /<!-- stats -->[\s\S]*?<!-- \/stats -->/
assert(placeholder.test(banner))
const hero = banner.replace(placeholder, `<!-- stats -->
${stats}
  ${label(958,554,date,11,'#94a6c3',right)}
  <!-- /stats -->`)

// Language shares are measured by code bytes, excluding forks.
const bytes = new Map()
for (const repo of repos) {
  for (const {size, node:{name}} of repo.languages.edges) {
    bytes.set(name, (bytes.get(name) || 0) + size)
  }
}
const size = total([...bytes.values()])
const languages = [...bytes].sort((a,b)=>b[1]-a[1]).slice(0,8)
const mark = {'C++':'C++', Java:'J', TypeScript:'TS',HTML:'</>',Python:'Py',CSS:'#',JavaScript:'JS'}
const stack = languages.map(([name,count],i) => {
  const percent = count / size * 100
  const x = 44+i%4*232, y = 138+Math.floor(i/4)*132
  const color = colors[name] ?? '#9ab4fb'
  return `    <g transform="translate(${x} ${y})">
      <rect width="38" height="38" rx="9" fill="${color}" fill-opacity=".12" stroke="${color}" stroke-opacity=".42"/>
      ${label(19,25,mark[name] ?? name.slice(0,2),17,color,strong+' text-anchor="middle"')}
      ${label(50,25,name.slice(0,12),18,'#e7edf9',strong)}
      ${label(0,67,(percent < .1 ? '<0.1' : percent.toFixed(1))+'% of public code',14)}
      <path d="M0 86H190" stroke="#1d283d" stroke-width="4"/>
      <path class="share" d="M0 86h${Math.max(1,1.9*percent).toFixed(2)}" stroke="${color}" stroke-width="4"/>
    </g>`
}).join('\n')
const technology = panel('Languages I use', 'TECHNOLOGY STACK', 446, `    <style>
      @media (prefers-reduced-motion:no-preference) {
        .share { animation: grow 1.4s ease-out; transform-box: fill-box; transform-origin: left }
        @keyframes grow { from { transform: scaleX(.05) } }
      }
    </style>
${stack}`, `Top languages by bytes across ${repos.length} public repositories, excluding forks.`)

// A dot represents one day, with an independent radius for contribution count.
const active = days.filter(d => d.contributionCount)
const peak = Math.max(1, ...days.map(d => d.contributionCount))
let longest = 0, run = 0
for (const day of days) {
  run = day.contributionCount ? run + 1 : 0
  longest = Math.max(longest, run)
}
const grid = []
let previousMonth = '', lastLabel = -100
for (const [i,week] of weeks.entries()) {
  const x = Math.round(92 + i * 852 / (weeks.length-1))
  const month = week.contributionDays[0].date.slice(5,7)
  const room = weeks[i+2]?.contributionDays[0].date.slice(5,7) === month
  if (month !== previousMonth && x-lastLabel>46 && x<939 && (i>0 || room)) {
    grid.push(label(x,148,'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[+month-1],14))
    lastLabel = x
  }
  previousMonth = month
  for (const {weekday,contributionCount:n} of week.contributionDays) {
    const y = 174 + weekday*22
    const r = n ? (3+4.4*Math.sqrt(n/peak)).toFixed(1) : '1.8'
    const color = !n ? '#242e45' : n<3 ? '#556fae' : n<8 ? '#769afa' : n<15 ? '#b1bbff' : '#ff6995'
    grid.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"${n===peak?' class="peak"':''}/>`)
  }
}
const activity = panel(`${totalContributions} contributions in the last year`, 'GITHUB ACTIVITY', 405, `    <style>
      @media (prefers-reduced-motion:no-preference) {
        .peak { animation: pulse 3.2s ease-in-out infinite }
        @keyframes pulse { 50% { opacity:.56 } }
      }
    </style>
    ${label(40,201,'Mon')}${label(40,245,'Wed')}${label(40,289,'Fri')}
    ${grid.join('\n    ')}
    <path d="M40 336H960" stroke="#222e46"/>`, `${active.length} active days    ·    Longest streak of ${longest} days    ·    Busiest day with ${peak} contributions`)

// Avoid date-only commits. Rebuild at least once a week as the calendar moves.
const cards = {profile:hero, languages:technology, activity}
const withoutDate = s => s.replace(/\b\d{2} [a-z]{3} \d{4}\b/gi, '')
const weekStart = weeks.at(-1).contributionDays[0].date
const marker = `<!-- Week of ${weekStart} -->`
cards.activity = cards.activity.replace('</svg>', marker+'\n</svg>')
const sameData = s => withoutDate(s).replace(/ +<circle [^>]*fill="#242e45"\/>\n/g, '')
const changed = Object.entries(cards).some(([name,svg]) => {
  const old = readFileSync('assets/'+name+'.svg','utf8')
  return sameData(old) !== sameData(svg)
})
if (changed) {
  for (const [name,svg] of Object.entries(cards)) writeFileSync('assets/'+name+'.svg',svg)
}
console.log({date, stars, repositories:repos.length, totalContributions, activeDays: active.length, longest, peak})
