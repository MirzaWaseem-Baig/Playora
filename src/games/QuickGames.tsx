import { useMemo, useState } from 'react';

type Props = { gameId: string; onComplete: () => void; onRestart: () => void; onExit: () => void };
const titles: Record<string,string> = {
  'tap-sprint':'Tap Sprint','math-blitz':'Math Blitz','color-clash':'Color Clash','odd-one-out':'Odd One Out',
  'emoji-quiz':'Emoji Quiz','number-hunt':'Number Hunt','word-scramble':'Word Scramble','higher-lower':'Higher or Lower',
  'shape-sort':'Shape Sort','memory-sequence':'Memory Sequence'
};
const wordSets = [['PLANET','PLENAT'],['GARDEN','GADREN'],['POCKET','POC KET'],['BRIGHT','BRGIHT'],['STREAM','STREMA']];
const makeQuestion = (id:string, round:number) => {
 const n=(round*7+3)%9+2;
 if(id==='math-blitz'){const a=n+round,b=(round%4)+2;return {prompt:`What is ${a} × ${b}?`,choices:[String(a*b),String(a*b+2),String(a*b-1),String(a+b)],answer:String(a*b)}}
 if(id==='color-clash'){const c=['RED','BLUE','GREEN','YELLOW','PURPLE'][(round*3)%5];return {prompt:`Tap the colour: ${c}`,choices:['RED','BLUE','GREEN','YELLOW','PURPLE'].sort(()=>Math.random()-.5),answer:c}}
 if(id==='odd-one-out'){const groups=[['🐶','🐱','🐰','🚗'],['🍎','🍌','🍇','⚽'],['🚀','✈️','🚁','🍕'],['🌞','⭐','🌙','🎸']];const g=groups[round%groups.length];return {prompt:'Which one does not belong?',choices:g,answer:g[g.length-1]}}
 if(id==='emoji-quiz'){const q=[['🐝','BEE'],['🌧️','RAIN'],['🍕','PIZZA'],['🚲','BIKE'],['🦁','LION']][round%5];return {prompt:`What does ${q[0]} represent?`,choices:[q[1],'CLOUD','HOUSE','TREE'].sort(()=>Math.random()-.5),answer:q[1]}}
 if(id==='number-hunt'){const answer=String((n*13+round)%97+10);return {prompt:`Find the number ${answer}`,choices:Array.from({length:4},(_,i)=>String(Number(answer)+(i===0?0:(i*7+3)))),answer}}
 if(id==='word-scramble'){const pairs=[['PLANET','TNEPLA'],['GARDEN','NEDRAG'],['POCKET','TEKPOC'],['BRIGHT','THGIRB'],['STREAM','MAERTS']];const [word,scramble]=pairs[round%5];return {prompt:`Unscramble: ${scramble}`,choices:[word,'ORANGE','SILVER','MARKET'].sort(()=>Math.random()-.5),answer:word}}
 if(id==='higher-lower'){const a=10+round*7,b=a+((round%2)?-3:5);return {prompt:`Which number is higher: ${a} or ${b}?`,choices:[String(a),String(b)],answer:String(Math.max(a,b))}}
 if(id==='shape-sort'){const q=[['🔺','TRIANGLE'],['🟦','SQUARE'],['⚪','CIRCLE'],['⭐','STAR'],['⬟','PENTAGON']][round%5];return {prompt:`Name this shape: ${q[0]}`,choices:[q[1],'CIRCLE','SQUARE','OVAL'].sort(()=>Math.random()-.5),answer:q[1]}}
 const seq=['🔴','🔵','🟢','🟡','🟣'];const answer=seq[(round*2+1)%seq.length];return {prompt:`Remember this pattern, then choose its last colour: ${seq.slice(0,round%3+2).join(' ')} ${answer}`,choices:seq.sort(()=>Math.random()-.5),answer};
};
export function QuickGame({gameId,onComplete,onRestart,onExit}:Props){
 const [round,setRound]=useState(0);const [score,setScore]=useState(0);const [done,setDone]=useState(false);const [taps,setTaps]=useState(0);
 const question=useMemo(()=>makeQuestion(gameId,round),[gameId,round]);
 const finish=(next:number)=>{setScore(next);setDone(true);onComplete()};
 const choose=(choice:string)=>{if(done)return;const next=score+(choice===question.answer?1:0);if(round===4)finish(next);else{setScore(next);setRound(round+1)}};
 const restart=()=>{setRound(0);setScore(0);setTaps(0);setDone(false);onRestart()};
 if(gameId==='tap-sprint')return <div className="game-panel"><div className="game-stats"><span>Taps <b>{taps}/20</b></span><span>Goal <b>20 taps</b></span></div>{!done?<button className="reaction-zone go" onClick={()=>{const next=taps+1;setTaps(next);if(next>=20){setDone(true);onComplete()}}}>TAP! ⚡</button>:<div className="round-result"><b>Sprint complete!</b><span>You landed 20 taps. Great speed!</span><button className="small-btn" onClick={restart}>↻ Play again</button><button className="small-btn" onClick={onExit}>Choose another game</button></div>}<p className="hint">Tap the big button 20 times as quickly as you can.</p></div>;
 return <div className="game-panel"><div className="game-stats"><span>Round <b>{Math.min(round+1,5)}/5</b></span><span>Score <b>{score}</b></span><button className="small-btn" onClick={restart}>↻ Restart</button></div>{!done?<><h2 style={{textAlign:'center',margin:'28px 0',fontSize:22}}>{question.prompt}</h2><div className="direction-pad" style={{display:'grid',gridTemplateColumns:'repeat(2,minmax(0,1fr))',gap:10}}>{question.choices.map((choice,i)=><button key={i} style={{minHeight:58,borderRadius:12}} onClick={()=>choose(choice)}>{choice}</button>)}</div><p className="hint">Choose the correct answer to score a point. Complete five rounds!</p></>:<div className="round-result"><b>{score}/5 — {score===5?'Perfect run!':score>=3?'Great playing!':'Nice try!'}</b><span>You finished {titles[gameId]||'the game'}. Play again to beat your score.</span><button className="small-btn" onClick={restart}>↻ Play again</button><button className="small-btn" onClick={onExit}>Choose another game</button></div>}</div>;
}
export const quickGameTitles=titles;
