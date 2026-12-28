import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { trackPlayoraEvent } from './lib/analytics';
type GameId = 'merge' | 'reaction' | 'memory';
const games = [
  { id: 'merge' as GameId, title: 'Number Merge', category: 'Puzzle', categories: ['Puzzle', 'Brain', 'Strategy'], icon: '🔢', image: '/assets/games/number-merge/number-merge-cover.png', color: 'peach', description: 'Slide, combine, and chase the biggest number.', tag: 'THINK FAST', badge: 'PLAYER FAVOURITE' },
  { id: 'reaction' as GameId, title: 'Reaction Rush', category: 'Arcade', categories: ['Arcade', 'Sports', 'Casual'], icon: '⚡', image: '/assets/games/reaction-rush/reaction-rush-cover.png', color: 'mint', description: 'Wait for green. Tap as fast as you can.', tag: 'QUICK PLAY', badge: 'TRENDING' },
  { id: 'memory' as GameId, title: 'Memory Match', category: 'Brain', categories: ['Brain', 'Puzzle', 'Casual'], icon: '🧠', image: '/assets/games/memory-match/memory-match-cover.png', color: 'lavender', description: 'Flip the cards and find every matching pair.', tag: 'BRAIN TRAIN', badge: 'FRESH PICK' },
];

async function shareRoundResult(id:GameId,title:string,result:string){
 const slug=id==='merge'?'number-merge':id==='reaction'?'reaction-rush':'memory-match';
 const url=window.location.origin+'/games/'+slug+'/';
 trackPlayoraEvent({event:'share_click',game_id:id});
 try{if(navigator.share)await navigator.share({title:title+' — Playora',text:result,url});else if(navigator.clipboard)await navigator.clipboard.writeText(result+' '+url)}catch{}
}

function MergeGame({ onComplete, onRestart, onExit }: { onComplete: () => void; onRestart: () => void; onExit: () => void }) {
  const [tiles, setTiles] = useState<number[]>([2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState<number>(() => { try { return Number(localStorage.getItem('playora-best-merge') || 0); } catch { return 0; } });
  const [over, setOver] = useState(false);
  const addTile = (board: number[]) => {
    const empty = board.map((v,i)=>v===0?i:-1).filter(i=>i>=0);
    if (!empty.length) { setOver(true); onComplete(); return board; }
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
    if(next.some((v,i)=>v!==tiles[i])){const nextScore=score+gained;setScore(nextScore);if(nextScore>best){setBest(nextScore);try{localStorage.setItem('playora-best-merge',String(nextScore))}catch{}}setTiles(addTile(next));}
  };
  useEffect(()=>{const handleKey=(event:KeyboardEvent)=>{const directions:Record<string,'up'|'down'|'left'|'right'>={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'};const direction=directions[event.key];if(!direction)return;const target=event.target as HTMLElement|null;if(target?.tagName==='INPUT'||target?.tagName==='TEXTAREA')return;event.preventDefault();move(direction)};window.addEventListener('keydown',handleKey);return()=>window.removeEventListener('keydown',handleKey)},[tiles,over,score,best]);
  return <div className="game-panel"><div className="game-stats"><span>Score <b>{score}</b></span><span>Best <b>{best}</b></span><button className="small-btn" onClick={()=>{onRestart();setTiles([2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]);setScore(0);setOver(false)}}>↻ Restart</button></div><div className="merge-board">{tiles.map((v,i)=><div key={i} className={'tile '+(v?'v'+Math.min(v,2048):'')} onClick={()=>{}}>{v||''}</div>)}</div><div className="direction-pad"><button aria-label="Move up" onClick={()=>move('up')}>↑</button><div><button aria-label="Move left" onClick={()=>move('left')}>←</button><button aria-label="Move down" onClick={()=>move('down')}>↓</button><button aria-label="Move right" onClick={()=>move('right')}>→</button></div></div><p className="hint">{over?'Board full! Restart to play again.':'Use the arrows or buttons. Match equal numbers to merge them.'}</p>{over&&<div className="round-result"><b>Nice run!</b><span>You scored {score} points. Can you beat that score?</span><button className="small-btn" onClick={()=>{onRestart();setTiles([2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]);setScore(0);setOver(false)}}>↻ Play again</button><button className="small-btn" onClick={()=>shareRoundResult("merge","Number Merge","I scored "+score+" points in Number Merge on Playora!")}>↗ Share result</button><button className="small-btn" onClick={onExit}>Choose another game</button></div>}</div>;
}

function ReactionGame({ onComplete, onRestart, onExit }: { onComplete: () => void; onRestart: () => void; onExit: () => void }){
  const [phase,setPhase]=useState<'idle'|'wait'|'go'|'done'>('idle');
  const [start,setStart]=useState(0); const [result,setResult]=useState<number|null>(null); const [best,setBest]=useState<number|null>(()=>{try{const n=Number(localStorage.getItem('playora-best-reaction'));return n>0?n:null}catch{return null}});
  const timerRef=useRef<number|null>(null);
  useEffect(()=>()=>{if(timerRef.current!==null)window.clearTimeout(timerRef.current)},[]);
  const begin=()=>{if(timerRef.current!==null)window.clearTimeout(timerRef.current);setResult(null);setPhase('wait');timerRef.current=window.setTimeout(()=>{timerRef.current=null;setStart(Date.now());setPhase(p=>p==='wait'?'go':p)},1200+Math.random()*2400)};
  const tap=()=>{if(phase==='idle'||phase==='done'){begin();return}if(phase==='wait'){if(timerRef.current!==null)window.clearTimeout(timerRef.current);timerRef.current=null;setPhase('idle');setResult(-1);return}if(phase==='go'){const ms=Date.now()-start;setResult(ms);setBest(b=>{const next=b===null?ms:Math.min(b,ms);try{localStorage.setItem('playora-best-reaction',String(next))}catch{}return next});onComplete();setPhase('done')}};
  return <div className="game-panel"><div className="game-stats"><span>Personal best <b>{best===null?'—':best+' ms'}</b></span><button className="small-btn" onClick={()=>{onRestart();if(timerRef.current!==null)window.clearTimeout(timerRef.current);timerRef.current=null;setPhase('idle');setResult(null)}}>↻ Reset</button></div><button className={'reaction-zone '+phase} onClick={tap}>{phase==='idle'?'TAP TO START':phase==='wait'?'WAIT FOR GREEN':phase==='go'?'TAP NOW!':result===-1?'Too soon! Try again':result+' ms'}</button><p className="hint">{phase==='done'?'Tap the box to try again.':phase==='wait'?'Stay sharp…':'Test your reflexes. Tap when the screen turns green.'}</p>{phase==='done'&&result!==null&&result>0&&<div className="round-result"><b>{best===result?'New personal best!':'Reaction recorded!'}</b><span>Your reaction time was {result} ms. {best!==null&&result>best?'Keep practising to beat your best.':'Brilliant reflexes!'}</span><button className="small-btn" onClick={()=>{onRestart();begin()}}>↻ Try again</button><button className="small-btn" onClick={()=>shareRoundResult("reaction","Reaction Rush","I reacted in "+result+" ms in Reaction Rush on Playora!")}>↗ Share result</button><button className="small-btn" onClick={onExit}>Choose another game</button></div>}</div>;
}

function MemoryGame({ onComplete, onRestart, onExit }: { onComplete: () => void; onRestart: () => void; onExit: () => void }){
 const symbols=['🍉','🍋','🍇','🍓','🍒','🥝','🍍','🍑']; const make=()=>[...symbols,...symbols].sort(()=>Math.random()-.5).map((v,i)=>({id:i,v}));
 const [cards,setCards]=useState(make);const [open,setOpen]=useState<number[]>([]);const [matched,setMatched]=useState<number[]>([]);const [moves,setMoves]=useState(0);const [best,setBest]=useState<number|null>(()=>{try{const n=Number(localStorage.getItem('playora-best-memory'));return n>0?n:null}catch{return null}});
 const mismatchTimer=useRef<number|null>(null);
 useEffect(()=>()=>{if(mismatchTimer.current!==null)window.clearTimeout(mismatchTimer.current)},[]);
 const flip=(id:number)=>{if(open.length===2||open.includes(id)||matched.includes(id))return;const next=[...open,id];setOpen(next);if(next.length===2){setMoves(m=>m+1);if(cards[next[0]].v===cards[next[1]].v){setMatched(m=>[...m,...next]);setOpen([])}else{if(mismatchTimer.current!==null)window.clearTimeout(mismatchTimer.current);mismatchTimer.current=window.setTimeout(()=>{mismatchTimer.current=null;setOpen([])},750)}}};
 useEffect(()=>{if(matched.length===16){setBest(b=>{const next=b===null?moves:Math.min(b,moves);try{localStorage.setItem('playora-best-memory',String(next))}catch{}return next});onComplete();}},[matched,moves]);
 const reset=()=>{onRestart();if(mismatchTimer.current!==null)window.clearTimeout(mismatchTimer.current);mismatchTimer.current=null;setCards(make());setOpen([]);setMatched([]);setMoves(0)};
 return <div className="game-panel"><div className="game-stats"><span>Moves <b>{moves}</b></span><span>Pairs <b>{matched.length/2}/8</b></span><span>Best <b>{best===null?'—':best+' moves'}</b></span><button className="small-btn" onClick={reset}>↻ Restart</button></div><div className="memory-grid">{cards.map(c=><button key={c.id} aria-label={matched.includes(c.id)?'Matched symbol':open.includes(c.id)?'Revealed symbol':'Reveal card '+(c.id+1)} className={'memory-card '+(open.includes(c.id)||matched.includes(c.id)?'revealed':'')} onClick={()=>flip(c.id)}>{open.includes(c.id)||matched.includes(c.id)?c.v:'?'}</button>)}</div><p className="hint">{matched.length===16?'Perfect memory! You found them all.':'Find all eight matching pairs.'}</p>{matched.length===16&&<div className="round-result"><b>All pairs found!</b><span>You finished in {moves} moves. {best===moves?'That is your personal best!':'Try again and find them in fewer moves.'}</span><button className="small-btn" onClick={reset}>↻ Play again</button><button className="small-btn" onClick={()=>shareRoundResult("memory","Memory Match","I matched every pair in "+moves+" moves in Memory Match on Playora!")}>↗ Share result</button><button className="small-btn" onClick={onExit}>Choose another game</button></div>}</div>;
}

function GameCard({ game, onPlay, favorite, onFavorite }: { game: typeof games[number]; onPlay: (id: GameId) => void; favorite: boolean; onFavorite: (id: GameId) => void }) {
 return <article className={'game-card '+game.color}>
  <div className="card-top"><span>{game.badge}</span><button className={'favorite-btn '+(favorite?'is-favorite':'')} aria-label={favorite?'Remove from favorites':'Add to favorites'} onClick={()=>onFavorite(game.id)}>{favorite?'♥':'♡'}</button></div>
  <div className="game-visual"><img src={game.image} alt={`${game.title} artwork`} loading="lazy" /><span className="art-index">0{games.findIndex(item=>item.id===game.id)+1}</span></div>
  <div className="card-bottom"><span className="category-label">{game.category}</span><h3>{game.title}</h3><p>{game.description}</p><button onClick={()=>onPlay(game.id)}>Play game <span>→</span></button><a className="game-details-link" href={`/games/${game.id==='merge'?'number-merge':game.id==='reaction'?'reaction-rush':'memory-match'}/`}>How to play ↗</a></div>
 </article>;
}

const categories = [
 { name: 'Puzzle', icon: '🧩', image: '/assets/categories/puzzle.png', note: 'Solve & unwind' },
 { name: 'Arcade', icon: '🕹️', image: '/assets/categories/arcade.png', note: 'Quick thrills' },
 { name: 'Brain', icon: '🧠', image: '/assets/categories/brain.png', note: 'Keep sharp' },
 { name: 'Strategy', icon: '♟️', image: '/assets/categories/strategy.png', note: 'Think ahead' },
 { name: 'Racing', icon: '🏁', image: '/assets/categories/racing.png', note: 'Feel the speed' },
 { name: 'Sports', icon: '🏆', image: '/assets/categories/sports.png', note: 'Beat your best' },
 { name: 'Casual', icon: '☀️', image: '/assets/categories/casual.png', note: 'Easy fun' }
];

interface InstallPromptEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

export default function App(){
 const [active,setActive]=useState<GameId|null>(()=>{const requested=new URLSearchParams(window.location.search).get('game');return games.some(g=>g.id===requested)?requested as GameId:null;});
 const [query,setQuery]=useState('');
 const [category,setCategory]=useState('All games');
 const [recent,setRecent]=useState<GameId[]>(() => { try { const saved=JSON.parse(localStorage.getItem('playora-recent')||'[]'); return Array.isArray(saved)?saved.filter((id):id is GameId=>games.some(g=>g.id===id)).slice(0,4):[]; } catch { return []; } });
 const [favorites,setFavorites]=useState<GameId[]>(() => { try { const saved=JSON.parse(localStorage.getItem('playora-favorites')||'[]'); return Array.isArray(saved)?saved.filter((id):id is GameId=>games.some(g=>g.id===id)):[]; } catch { return []; } });
 const [themePreference,setThemePreference]=useState<'system'|'dark'|'light'>(() => { try { const saved=localStorage.getItem('playora-theme-preference'); return saved==='light'||saved==='dark'?saved:'system'; } catch { return 'system'; } });
 const [systemTheme,setSystemTheme]=useState<'dark'|'light'>(() => { try { return window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'; } catch { return 'light'; } });
 const theme=themePreference==='system'?systemTheme:themePreference;
 const [sound,setSound]=useState(()=>{try{return localStorage.getItem('playora-sound')!=='off'}catch{return true}});
 const [playerName,setPlayerName]=useState(()=>{try{return localStorage.getItem('playora-player')||'Player'}catch{return 'Player'}});
 const [streak,setStreak]=useState(()=>{try{return Number(localStorage.getItem('playora-streak')||0)}catch{return 0}});
 const [gamesStarted,setGamesStarted]=useState(()=>{try{return Number(localStorage.getItem('playora-games-started')||0)}catch{return 0}});
 const [playedGames,setPlayedGames]=useState<GameId[]>(()=>{try{const saved=JSON.parse(localStorage.getItem('playora-played-games')||'[]');return Array.isArray(saved)?saved.filter((id):id is GameId=>games.some(g=>g.id===id)):[]}catch{return[]}});
 const [gamesCompleted,setGamesCompleted]=useState(()=>{try{return Number(localStorage.getItem('playora-games-completed')||0)}catch{return 0}});
 const [dailyChallengeDone,setDailyChallengeDone]=useState(()=>{try{return localStorage.getItem('playora-daily-complete')===new Date().toLocaleDateString('en-CA')}catch{return false}});
 const [installPrompt,setInstallPrompt]=useState<InstallPromptEvent|null>(null);
 const [isFullscreen,setIsFullscreen]=useState(false);
 const gameStageRef=useRef<HTMLDivElement>(null);
 const initialGameStartHandled=useRef(false);
 const todayKey=new Date().toLocaleDateString('en-CA');
 const dailyGame=games[Math.floor(Date.now()/86400000)%games.length];
 const selected=games.find(g=>g.id===active);
 useEffect(()=>{const syncFromHistory=()=>{const requested=new URLSearchParams(window.location.search).get('game');setActive(games.some(g=>g.id===requested)?requested as GameId:null)};window.addEventListener('popstate',syncFromHistory);return()=>window.removeEventListener('popstate',syncFromHistory)},[]);
 useEffect(()=>{const title=selected?`${selected.title} — Play free online | Playora`:'Playora — Play more. Play anywhere.';document.title=title;const description=selected?`${selected.description} Play ${selected.title} free online on Playora. No download or sign-up needed.`:'Play free online browser games on Playora. Enjoy Number Merge, Reaction Rush and Memory Match instantly on desktop and mobile.';document.querySelector('meta[name="description"]')?.setAttribute('content',description);},[selected]);
 useEffect(() => { trackPlayoraEvent({ event: 'page_view' }); }, []);
 useEffect(() => { try { localStorage.setItem('playora-theme-preference', themePreference); } catch {} document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#211D2B' : '#F7F4EF'); }, [themePreference,theme]);
 useEffect(() => { const media=window.matchMedia('(prefers-color-scheme: dark)'); const update=(event:MediaQueryListEvent)=>setSystemTheme(event.matches?'dark':'light'); setSystemTheme(media.matches?'dark':'light'); media.addEventListener('change',update); return ()=>media.removeEventListener('change',update); }, []);
 useEffect(() => { try { localStorage.setItem('playora-recent',JSON.stringify(recent)); } catch {} },[recent]);
 useEffect(()=>{try{localStorage.setItem('playora-played-games',JSON.stringify(playedGames))}catch{}},[playedGames]);
 useEffect(() => { try { localStorage.setItem('playora-favorites',JSON.stringify(favorites)); } catch {} },[favorites]);
 useEffect(() => { try { localStorage.setItem('playora-sound',sound?'on':'off'); } catch {} },[sound]);
 useEffect(() => { try { localStorage.setItem('playora-player',playerName); } catch {} },[playerName]);
 useEffect(() => { try { const last=localStorage.getItem('playora-last-day'); const yesterday=new Date(Date.now()-86400000).toLocaleDateString('en-CA'); if(last!==todayKey){const next=last===yesterday?streak+1:1;setStreak(next);localStorage.setItem('playora-streak',String(next));localStorage.setItem('playora-last-day',todayKey);} } catch {} },[]);
 useEffect(() => { if(import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(()=>{}); const handle=(e:Event)=>{e.preventDefault();setInstallPrompt(e as InstallPromptEvent)};window.addEventListener('beforeinstallprompt',handle);const full=()=>setIsFullscreen(Boolean(document.fullscreenElement));document.addEventListener('fullscreenchange',full);return()=>{window.removeEventListener('beforeinstallprompt',handle);document.removeEventListener('fullscreenchange',full)};},[]);
 const tone=(frequency=540)=>{if(!sound)return;try{const Ctx=window.AudioContext||(window as typeof window & {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;if(!Ctx)return;const ctx=new Ctx();const osc=ctx.createOscillator();const gain=ctx.createGain();osc.frequency.value=frequency;osc.type='sine';gain.gain.setValueAtTime(.045,ctx.currentTime);gain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.12);osc.connect(gain);gain.connect(ctx.destination);osc.start();osc.stop(ctx.currentTime+.12);osc.onended=()=>ctx.close()}catch{}};
 const closeGame=()=>{window.history.replaceState({},'', '/');setActive(null)};
 const recordGameStart=(id:GameId)=>{setRecent(old=>[id,...old.filter(x=>x!==id)].slice(0,4));setPlayedGames(old=>old.includes(id)?old:[...old,id]);setGamesStarted(count=>{const next=count+1;try{localStorage.setItem('playora-games-started',String(next))}catch{}return next});trackPlayoraEvent({event:'game_start',game_id:id});};
 const playGame=(id:GameId)=>{window.history.pushState({playoraGame:id},'',`/?game=${id}`);tone();recordGameStart(id);setActive(id);};
 useEffect(()=>{if(active&&!initialGameStartHandled.current){initialGameStartHandled.current=true;recordGameStart(active)}},[]);
 const completeGame=(id:GameId)=>{trackPlayoraEvent({event:'game_complete',game_id:id});setGamesCompleted(count=>{const next=count+1;try{localStorage.setItem('playora-games-completed',String(next))}catch{}return next});if(id===dailyGame.id&&!dailyChallengeDone){setDailyChallengeDone(true);trackPlayoraEvent({event:'daily_challenge_complete',game_id:id});try{localStorage.setItem('playora-daily-complete',todayKey)}catch{}}};
 const restartGame=(id:GameId)=>trackPlayoraEvent({event:'game_restart',game_id:id});
 const toggleFavorite=(id:GameId)=>{tone(680);setFavorites(old=>old.includes(id)?old.filter(x=>x!==id):[...old,id]);};
 const randomGame=()=>playGame(games[Math.floor(Math.random()*games.length)].id);
 const shareGame=async()=>{trackPlayoraEvent({event:'share_click',...(selected?{game_id:selected.id}:{})});const text='I am playing '+(selected?.title||'Playora')+' on Playora. Play more. Play anywhere!';const shareUrl=selected?`${window.location.origin}/games/${selected.id==='merge'?'number-merge':selected.id==='reaction'?'reaction-rush':'memory-match'}/`:window.location.origin+'/';try{if(navigator.share)await navigator.share({title:selected?`${selected.title} — Playora`:'Playora',text,url:shareUrl});else if(navigator.clipboard)await navigator.clipboard.writeText(text+' '+shareUrl);}catch{}};
 const toggleFullscreen=async()=>{try{if(!document.fullscreenElement)await gameStageRef.current?.requestFullscreen();else await document.exitFullscreen()}catch{}};
 const install=async()=>{if(!installPrompt)return;trackPlayoraEvent({event:'install_prompt'});await installPrompt.prompt();const choice=await installPrompt.userChoice;trackPlayoraEvent({event:'install_result',result:choice.outcome});setInstallPrompt(null)};
 const filtered=useMemo(()=>games.filter(g=>(category==='All games'||g.categories.includes(category))&&((g.title+' '+g.description+' '+g.category+' '+g.categories.join(' ')).toLowerCase().includes(query.toLowerCase()))),[query,category]);
 const renderCards=(items:typeof games)=><div className="game-grid">{items.map(g=><GameCard key={g.id} game={g} onPlay={playGame} favorite={favorites.includes(g.id)} onFavorite={toggleFavorite}/>)}</div>;
 return <div className="app-shell" data-theme={theme}><header className="topbar"><a className="brand" href="#" onClick={closeGame}><span className="brand-mark">P</span>playora<span className="brand-dot">.</span></a><nav><a href="#games" onClick={closeGame}>Games</a><a href="#about">About</a></nav><div className="header-actions"><button className="utility-toggle" onClick={()=>setSound(v=>!v)} title={sound?'Mute sounds':'Enable sounds'}>{sound?'♫ Sound':'♫ Muted'}</button><button className="theme-toggle" type="button" onClick={()=>setThemePreference(theme==='dark'?'light':'dark')} aria-label={theme==='dark'?'Switch to light theme':'Switch to dark theme'}><span aria-hidden="true">{theme==='dark'?'☀':'☾'}</span><span className="theme-label">{theme==='dark'?'Light':'Dark'}</span></button><a className="header-cta" href="#games" onClick={()=>setActive(null)}>Play now <span>↗</span></a></div></header>
 <main>{active&&selected?<section className="play-view"><button className="back-link" onClick={()=>setActive(null)}>← Back to games</button><div className="play-heading"><div><span className="eyebrow">{selected.category} GAME</span><h1>{selected.icon} {selected.title}</h1><p>{selected.description}</p></div><span className="live-pill">● READY TO PLAY</span></div><div className="game-toolbar"><button className="small-btn" onClick={toggleFullscreen}>{isFullscreen?'↙ Exit fullscreen':'⛶ Fullscreen'}</button><button className="small-btn" onClick={shareGame}>↗ Share game</button><button className="small-btn" onClick={()=>toggleFavorite(selected.id)}>{favorites.includes(selected.id)?'♥ Saved':'♡ Save game'}</button><button className="small-btn" onClick={()=>setSound(v=>!v)}>{sound?'♫ Sound on':'♫ Sound off'}</button></div><div ref={gameStageRef} className="game-stage">{active==='merge'?<MergeGame onComplete={()=>completeGame('merge')} onRestart={()=>restartGame('merge')} onExit={closeGame}/>:active==='reaction'?<ReactionGame onComplete={()=>completeGame('reaction')} onRestart={()=>restartGame('reaction')} onExit={closeGame}/>:<MemoryGame onComplete={()=>completeGame('memory')} onRestart={()=>restartGame('memory')} onExit={closeGame} />}</div></section>:<>
 <section className="hero hero-fullbleed hero-background">
  <div className="hero-background-art">
    <img src="/assets/hero/playora-hero.png" alt="" fetchPriority="high" />
  </div>
  <div className="hero-background-copy">
    <div className="eyebrow"><span className="spark">✦</span> YOUR NEXT BREAK STARTS HERE</div>
    <h1>Small games.<br/><span>Big fun.</span></h1>
    <p>A little escape, whenever you need it. Jump into quick puzzles, playful challenges, and feel-good games — all free to play.</p>
    <a className="primary-btn" href="#games">Explore games <span>↓</span></a>
    <div className="hero-proof"><span>✦</span> No downloads. No sign-ups. Just play.</div>
  </div>
  <div className="hero-background-foot"><span>01 / PLAY YOUR WAY</span><span>SCROLL TO DISCOVER ↓</span></div>
</section>
 <section className="daily-challenge"><div><span className="eyebrow">TODAY'S LITTLE CHALLENGE</span><h2>{dailyChallengeDone?'Daily challenge complete!':'One little win today.'}</h2><p>Today's pick: <b>{dailyGame.title}</b>. {dailyGame.id==='merge'?'Play until the board fills up.':dailyGame.id==='reaction'?'Land a reaction and record your time.':'Find all eight matching pairs.'} {dailyChallengeDone?'You did it — come back tomorrow for a fresh pick.':'Finish a round to complete today’s challenge.'}</p><button className="primary-btn" onClick={()=>playGame(dailyGame.id)}>{dailyChallengeDone?'Play again':'Take the challenge'} <span>↗</span></button></div><div className="streak-panel"><span className="streak-flame">🔥</span><b>{streak}</b><span>VISIT STREAK</span><small>Visit Playora once a day to keep it going.</small><span className={dailyChallengeDone?'daily-status done':'daily-status'}>{dailyChallengeDone?'✓ CHALLENGE COMPLETE':'○ NOT YET COMPLETE'}</span></div></section><section className="category-section"><div className="shelf-heading"><div><span className="eyebrow">FIND YOUR KIND OF FUN</span><h2>Play by category</h2><p>Whatever your mood, there's a way to play.</p></div></div><div className="category-grid">{categories.map(c=><button className={'category-tile '+(category===c.name?'active':'')} key={c.name} onClick={()=>{setCategory(c.name);setQuery('');document.getElementById('games')?.scrollIntoView({behavior:'smooth'});}}><img className="category-icon category-art" src={c.image} alt="" loading="lazy" /><span className="category-name">{c.name}</span><span className="category-note">{c.note}</span><span className="category-arrow">↗</span></button>)}</div></section>
 <section id="games" className="games-section"><div className="section-head"><div><span className="eyebrow">THE ARCADE</span><h2>{category==='All games'?'Explore all games':category+' games'}</h2><p>Find a new favourite and make a little time for fun.</p></div><div className="game-count"><b>0{filtered.length}</b><span>GAMES<br/>AVAILABLE</span></div></div><div className="game-tools"><div className="search-wrap"><span>⌕</span><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Find your next favourite..." /></div><div className="filters">{['All games',...categories.map(c=>c.name)].map(c=><button key={c} className={category===c?'selected':''} onClick={()=>setCategory(c)}>{c}</button>)}</div></div>{renderCards(filtered)}{filtered.length===0&&<div className="empty-state">No games found. Try another search or category.</div>}</section>
 <section className="player-hub"><div className="player-card"><span className="eyebrow">YOUR PLAYORA PROFILE</span><div className="player-avatar"><img src="/playora-mascot.svg" alt="Playora mascot" /></div><h2>Hey, {playerName}!</h2><button className="small-btn" onClick={()=>{const name=window.prompt('What should we call you?',playerName);if(name?.trim())setPlayerName(name.trim().slice(0,20))}}>Edit player name</button><div className="player-stats"><span><b>{gamesStarted}</b> Games started</span><span><b>{gamesCompleted}</b> Rounds completed</span><span><b>{favorites.length}</b> Favorites</span></div></div><div className="achievements"><span className="eyebrow">MILESTONES</span><h2>Little wins</h2><div className="achievement-list"><div className={gamesStarted>0?'unlocked':''}>🎮 <span><b>First play</b><small>Start your first game</small></span>{gamesStarted>0?'✓':'🔒'}</div><div className={playedGames.length>=3?'unlocked':''}>🌟 <span><b>Game explorer</b><small>Try all three games</small></span>{playedGames.length>=3?'✓':'🔒'}</div><div className={favorites.length>0?'unlocked':''}>💜 <span><b>Curator</b><small>Save a favourite</small></span>{favorites.length>0?'✓':'🔒'}</div><div className={gamesCompleted>=5?'unlocked':''}>🏅 <span><b>Getting good</b><small>Complete five rounds</small></span>{gamesCompleted>=5?'✓':'🔒'}</div><div className={dailyChallengeDone?'unlocked':''}>🌞 <span><b>Daily finisher</b><small>Complete today’s challenge</small></span>{dailyChallengeDone?'✓':'🔒'}</div><div className={streak>=3?'unlocked':''}>🔥 <span><b>On a roll</b><small>Visit three days in a row</small></span>{streak>=3?'✓':'🔒'}</div></div><div className="local-records"><h3>Your personal records</h3><div><span>Number Merge</span><b>{localStorage.getItem('playora-best-merge')||'—'} pts</b></div><div><span>Reaction Rush</span><b>{localStorage.getItem('playora-best-reaction')?localStorage.getItem('playora-best-reaction')+' ms':'—'}</b></div><div><span>Memory Match</span><b>{localStorage.getItem('playora-best-memory')?localStorage.getItem('playora-best-memory')+' moves':'—'}</b></div><small>Records are saved on this device only.</small></div></div></section><section className="quick-actions"><button onClick={randomGame}>🎲 Surprise me — random game</button>{installPrompt&&<button onClick={install}>⬇ Install Playora</button>}<button onClick={()=>{trackPlayoraEvent({event:'share_click'});const text='Playora — Play more. Play anywhere! '+window.location.href;if(navigator.share)navigator.share({title:'Playora',text});else navigator.clipboard?.writeText(text)}}>↗ Share Playora</button></section>
 <section className="manifesto" id="about"><div className="manifesto-star">✳</div><span className="eyebrow">A SIMPLE LITTLE PROMISE</span><h2>Less scrolling.<br/><span>More smiling.</span></h2><p>Playora is a growing collection of small, original games made for everyone. No installs, no fuss — just a good time.</p><a href="#games">Find your fun <span>↗</span></a></section></>}</main>
 <footer><a className="brand" href="#"><span className="brand-mark">P</span>playora<span className="brand-dot">.</span></a><span>Play more. Play anywhere.</span><span>© {new Date().getFullYear()} PLAYORA</span></footer></div>
}
