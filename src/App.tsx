import { useEffect, useMemo, useState } from 'react';

type GameId = 'merge' | 'reaction' | 'memory';
const games = [
  { id: 'merge' as GameId, title: 'Number Merge', category: 'Puzzle', icon: '🔢', color: 'peach', description: 'Slide, combine, and chase the biggest number.', tag: 'THINK FAST' },
  { id: 'reaction' as GameId, title: 'Reaction Rush', category: 'Arcade', icon: '⚡', color: 'mint', description: 'Wait for green. Tap as fast as you can.', tag: 'QUICK PLAY' },
  { id: 'memory' as GameId, title: 'Memory Match', category: 'Brain', icon: '🧠', color: 'lavender', description: 'Flip the cards and find every matching pair.', tag: 'BRAIN TRAIN' }
];

function MergeGame() {
  const [tiles, setTiles] = useState<number[]>([2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]);
  const [score, setScore] = useState(0);
  const [over, setOver] = useState(false);
  const addTile = (board: number[]) => {
    const empty = board.map((v,i)=>v===0?i:-1).filter(i=>i>=0);
    if (!empty.length) { setOver(true); return board; }
    const next=[...board]; next[empty[Math.floor(Math.random()*empty.length)]]=Math.random()<.85?2:4; return next;
  };
  const move = (dir: 'left'|'right'|'up'|'down') => {
    if(over) return;
    const next=[...tiles]; let gained=0;
    for(let line=0;line<4;line++){
      const ids=Array.from({length:4},(_,i)=>dir==='left'?line*4+i:dir==='right'?line*4+3-i:dir==='up'?i*4+line:(3-i)*4+line);
      const vals=ids.map(i=>next[i]).filter(Boolean) as number[];
      const merged:number[]=[];
      for(let i=0;i<vals.length;i++){ if(vals[i]===vals[i+1]){merged.push(vals[i]*2);gained+=vals[i]*2;i++;}else merged.push(vals[i]); }
      ids.forEach((id,i)=>next[id]=merged[i]||0);
    }
    if(next.some((v,i)=>v!==tiles[i])){setScore(s=>s+gained);setTiles(addTile(next));}
  };
  return <div className="game-panel"><div className="game-stats"><span>Score <b>{score}</b></span><button className="small-btn" onClick={()=>{setTiles([2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]);setScore(0);setOver(false)}}>↻ Restart</button></div><div className="merge-board">{tiles.map((v,i)=><div key={i} className={'tile '+(v?'v'+Math.min(v,2048):'')} onClick={()=>{}}>{v||''}</div>)}</div><div className="direction-pad"><button onClick={()=>move('up')}>↑</button><div><button onClick={()=>move('left')}>←</button><button onClick={()=>move('down')}>↓</button><button onClick={()=>move('right')}>→</button></div></div><p className="hint">{over?'Board full! Restart to play again.':'Use the arrows or buttons. Match equal numbers to merge them.'}</p></div>;
}

function ReactionGame(){
  const [phase,setPhase]=useState<'idle'|'wait'|'go'|'done'>('idle');
  const [start,setStart]=useState(0); const [result,setResult]=useState<number|null>(null); const [best,setBest]=useState<number|null>(null);
  const begin=()=>{setResult(null);setPhase('wait');window.setTimeout(()=>{setStart(Date.now());setPhase(p=>p==='wait'?'go':p)},1200+Math.random()*2400)};
  const tap=()=>{if(phase==='idle'||phase==='done'){begin();return}if(phase==='wait'){setPhase('idle');setResult(-1);return}if(phase==='go'){const ms=Date.now()-start;setResult(ms);setBest(b=>b===null?ms:Math.min(b,ms));setPhase('done')}};
  return <div className="game-panel"><div className="game-stats"><span>Personal best <b>{best===null?'—':best+' ms'}</b></span><button className="small-btn" onClick={()=>{setPhase('idle');setResult(null)}}>↻ Reset</button></div><button className={'reaction-zone '+phase} onClick={tap}>{phase==='idle'?'TAP TO START':phase==='wait'?'WAIT FOR GREEN':phase==='go'?'TAP NOW!':result===-1?'Too soon! Try again':result+' ms'}</button><p className="hint">{phase==='done'?'Tap the box to try again.':phase==='wait'?'Stay sharp…':'Test your reflexes. Tap when the screen turns green.'}</p></div>;
}

function MemoryGame(){
 const symbols=['🍉','🍋','🍇','🍓','🍒','🥝','🍍','🍑']; const make=()=>[...symbols,...symbols].sort(()=>Math.random()-.5).map((v,i)=>({id:i,v}));
 const [cards,setCards]=useState(make);const [open,setOpen]=useState<number[]>([]);const [matched,setMatched]=useState<number[]>([]);const [moves,setMoves]=useState(0);
 const flip=(id:number)=>{if(open.length===2||open.includes(id)||matched.includes(id))return;const next=[...open,id];setOpen(next);if(next.length===2){setMoves(m=>m+1);if(cards[next[0]].v===cards[next[1]].v){setMatched(m=>[...m,...next]);setOpen([])}else window.setTimeout(()=>setOpen([]),750)}};
 const reset=()=>{setCards(make());setOpen([]);setMatched([]);setMoves(0)};
 return <div className="game-panel"><div className="game-stats"><span>Moves <b>{moves}</b></span><span>Pairs <b>{matched.length/2}/8</b></span><button className="small-btn" onClick={reset}>↻ Restart</button></div><div className="memory-grid">{cards.map(c=><button key={c.id} className={'memory-card '+(open.includes(c.id)||matched.includes(c.id)?'revealed':'')} onClick={()=>flip(c.id)}>{open.includes(c.id)||matched.includes(c.id)?c.v:'?'}</button>)}</div><p className="hint">{matched.length===16?'Perfect memory! You found them all.':'Find all eight matching pairs.'}</p></div>;
}

export default function App(){
 const [active,setActive]=useState<GameId|null>(null);
 const [query,setQuery]=useState('');
 const [category,setCategory]=useState('All games');
 const [theme,setTheme]=useState<'dark'|'light'>(() => {
   try { return localStorage.getItem('playora-theme') === 'light' ? 'light' : 'dark'; }
   catch { return 'dark'; }
 });
 useEffect(() => {
   try { localStorage.setItem('playora-theme', theme); } catch { /* storage may be unavailable */ }
   document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#211D2B' : '#F7F4EF');
 }, [theme]);
 const filtered=useMemo(()=>games.filter(g=>(category==='All games'||g.category===category)&&((g.title+' '+g.description+' '+g.category).toLowerCase().includes(query.toLowerCase()))),[query,category]);
 const selected=games.find(g=>g.id===active);
 return <div className="app-shell" data-theme={theme}><header className="topbar"><a className="brand" href="#" onClick={()=>setActive(null)}><span className="brand-mark">P</span>playora<span className="brand-dot">.</span></a><nav><a href="#games" onClick={()=>setActive(null)}>Games</a><a href="#about">About</a></nav><div className="header-actions"><button className="theme-toggle" type="button" onClick={()=>setTheme(t=>t==='dark'?'light':'dark')} aria-label={theme==='dark'?'Switch to light theme':'Switch to dark theme'} title={theme==='dark'?'Switch to light theme':'Switch to dark theme'}><span aria-hidden="true">{theme==='dark'?'☀':'☾'}</span><span className="theme-label">{theme==='dark'?'Light':'Dark'}</span></button><a className="header-cta" href="#games" onClick={()=>setActive(null)}>Play now <span>↗</span></a></div></header>
 <main>{active&&selected?<section className="play-view"><button className="back-link" onClick={()=>setActive(null)}>← Back to games</button><div className="play-heading"><div><span className="eyebrow">{selected.category} GAME</span><h1>{selected.icon} {selected.title}</h1><p>{selected.description}</p></div><span className="live-pill">● READY TO PLAY</span></div>{active==='merge'?<MergeGame/>:active==='reaction'?<ReactionGame/>:<MemoryGame/>}</section>:<><section className="hero"><div className="hero-copy"><div className="eyebrow"><span className="spark">✦</span> YOUR NEXT BREAK STARTS HERE</div><h1>Small games.<br/><span>Big fun.</span></h1><p>A little escape, whenever you need it. Jump into quick puzzles, playful challenges, and feel-good games — all free to play.</p><a className="primary-btn" href="#games">Explore games <span>↓</span></a><div className="hero-proof"><span>✦</span> No downloads. No sign-ups. Just play.</div></div><div className="hero-art"><div className="art-orbit orbit-one"></div><div className="art-orbit orbit-two"></div><div className="float-card card-one">🧩</div><div className="float-card card-two">🎮</div><div className="float-card card-three">✨</div><div className="art-center"><div className="art-sun">✦</div><div className="art-word">PLAY<br/><b>MORE.</b></div><div className="art-caption">YOUR HAPPY PLACE</div></div><div className="art-spark s1">✳</div><div className="art-spark s2">✦</div></div><div className="hero-bottom"><span>01 / PLAY YOUR WAY</span><span>SCROLL TO DISCOVER ↓</span></div></section>
 <section id="games" className="games-section"><div className="section-head"><div><span className="eyebrow">THE ARCADE</span><h2>Pick your <span>play.</span></h2><p>Good vibes are just one click away.</p></div><div className="game-count"><b>0{games.length}</b><span>GAMES<br/>AND GROWING</span></div></div><div className="game-tools"><div className="search-wrap"><span>⌕</span><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Find your next favourite..." /></div><div className="filters">{['All games','Puzzle','Arcade','Brain'].map(c=><button key={c} className={category===c?'selected':''} onClick={()=>setCategory(c)}>{c}</button>)}</div></div><div className="game-grid">{filtered.map((g,i)=><article className={'game-card '+g.color} key={g.id}><div className="card-top"><span>{g.tag}</span><span className="card-arrow">↗</span></div><div className="game-emoji">{g.icon}</div><div className="card-bottom"><span className="category-label">{g.category}</span><h3>{g.title}</h3><p>{g.description}</p><button onClick={()=>setActive(g.id)}>Play game <span>→</span></button></div><span className="card-index">0{i+1}</span></article>)}</div>{filtered.length===0&&<div className="empty-state">No games found. Try another search.</div>}</section>
 <section className="manifesto" id="about"><div className="manifesto-star">✳</div><span className="eyebrow">A SIMPLE LITTLE PROMISE</span><h2>Less scrolling.<br/><span>More smiling.</span></h2><p>Playora is a growing collection of small, original games made for everyone. No installs, no fuss — just a good time.</p><a href="#games">Find your fun <span>↗</span></a></section></>}</main>
 <footer><a className="brand" href="#"><span className="brand-mark">P</span>playora<span className="brand-dot">.</span></a><span>Play more. Play anywhere.</span><span>© {new Date().getFullYear()} PLAYORA</span></footer></div>
}