'use strict';
const $ = (id) => document.getElementById(id);
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
function makeIcon(name, className = 'icon') {
  const image = document.createElement('img');
  image.src = `assets/icons/${name}.svg`;
  image.alt = '';
  image.setAttribute('aria-hidden','true');
  image.className = className;
  image.width = 20;image.height = 20;
  return image;
}

// The supplied chart informs the art direction, not claims about the recipient.
const artDirection = Object.freeze({sun:'射手12宮',mercury:'射手12宮',venus:'射手12宮',pluto:'射手12宮',moon:'天秤10宮',jupiter:'巨蟹7宮',mars:'雙魚2宮'});

function updateProgress() {
  const max = document.documentElement.scrollHeight - innerHeight;
  $('reading-progress').style.width = `${max > 0 ? scrollY / max * 100 : 0}%`;
}
addEventListener('scroll', updateProgress, { passive: true });
addEventListener('resize', updateProgress);
updateProgress();
if('ResizeObserver' in window) {
  new ResizeObserver(([entry])=>{
    document.documentElement.style.setProperty('--header-height',`${entry.target.getBoundingClientRect().height}px`);
  }).observe(document.querySelector('.topbar'));
}

// Use the recipient's Taiwan calendar date; never infer her birth year or age.
const taipeiDate = new Intl.DateTimeFormat('en-CA', {timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
const datePart = (type) => Number(taipeiDate.find(p => p.type === type).value);
const today = Date.UTC(datePart('year'), datePart('month') - 1, datePart('day'));
let birthday = Date.UTC(datePart('year'), 11, 10);
if (today > birthday) birthday = Date.UTC(datePart('year') + 1, 11, 10);
const days = Math.round((birthday - today) / 86400000);
$('birthday-countdown').textContent = days === 0 ? '今天，整片星空都為妳慶祝。' : `距離 12.10，還有 ${days} 天的期待。`;

const scenes = [
  {kicker:'SCENE 01 / 夕陽裡的來信',title:'一封寫著 12.10 的信',text:'遠方傳來直升機的聲音。薩摩耶輕輕蹭過妳的手心，穿著黑色飛行救援服的彭于晏，在這場想像的電影裡迎著夕陽走來，手裡是一封只屬於今天的信。',quote:'「今天的任務，是把生日快樂，送到妳的心裡。」'},
  {kicker:'SCENE 02 / 青春的回音',title:'謝謝妳，也別忘了自己',text:'他在這段虛構情節裡笑著說，銀幕上的故事也許陪伴過一段青春，但真正走過每一天的人，是妳自己。白色狗狗仰起頭，像是也聽懂了這句溫柔的提醒。',quote:'「比起銀幕上的我，更希望妳喜歡，每一個階段的自己。」'},
  {kicker:'SCENE 03 / 快門之後',title:'妳是自己故事的女主角',text:'夕陽把山邊染成淡金色。兩個人與薩摩耶，在想像中留下一張水彩般的合影。快門輕響，收藏的不是一次真實相遇，而是一份希望妳永遠快樂的生日心意。',quote:'「未來想去的地方，就勇敢出發。妳的故事，值得最好的下一幕。」'}
];
let sceneIndex = 0;
function changeScene(step) {
  sceneIndex = (sceneIndex + step + scenes.length) % scenes.length;
  const scene = scenes[sceneIndex];
  $('scene-kicker').textContent = scene.kicker;
  $('scene-title').textContent = scene.title;
  $('scene-text').textContent = scene.text;
  $('scene-quote').textContent = scene.quote;
  $('scene-counter').textContent = `0${sceneIndex + 1} / 03`;
}
$('scene-prev').addEventListener('click', () => changeScene(-1));
$('scene-next').addEventListener('click', () => changeScene(1));

const letterDialog = $('letter-dialog');
$('open-letter').addEventListener('click', () => {
  letterDialog.showModal();
  document.body.classList.add('modal-open');
  $('close-letter').focus();
});
$('close-letter').addEventListener('click', () => letterDialog.close());
letterDialog.addEventListener('click', (event) => { if(event.target === letterDialog) { const r=letterDialog.getBoundingClientRect(); if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom) letterDialog.close(); } });
letterDialog.addEventListener('close', () => {
  document.body.classList.remove('modal-open');
  $('open-letter').focus({preventScroll:true});
});

let blown = false;
let micStream = null;
let micContext = null;
let micFrame = null;
let micTimeout = null;
let micGeneration = 0;
let musicSuspendedForMic = false;
let resumeMusicAfterMic = false;
function stopMic() {
  micGeneration++;
  if(micFrame !== null) cancelAnimationFrame(micFrame);
  clearTimeout(micTimeout);
  micStream?.getTracks().forEach(track => track.stop());
  if(micContext && micContext.state !== 'closed') micContext.close().catch(() => {});
  micStream = null; micContext = null; micFrame = null;
  $('mic-button').disabled = false;
  $('mic-button').textContent = '用麥克風吹蠟燭';
  musicSuspendedForMic = false;
  if(resumeMusicAfterMic) {
    resumeMusicAfterMic = false;
    if(!document.hidden && musicWanted) playMusic();
  }
}
function blowCandles() {
  if(blown) return;
  blown = true;
  stopMic();
  $('cake').classList.add('blown');
  $('cake').setAttribute('aria-label','蠟燭已吹熄的生日蛋糕');
  $('blow-button').disabled = true;
  $('mic-button').hidden = true;
  $('blow-button').replaceChildren(document.createTextNode('願望已交給星星'),makeIcon('star'));
  $('wish-status').textContent = '尼尼，生日快樂。願妳的心願，在自己的節奏裡慢慢成真。';
  $('relight').hidden = false;
  if(!reducedMotion.matches) {
    for(let i=0; i<22; i++) {
      const star=makeIcon(i%2?'star-filled':'star','star-particle');
      star.style.setProperty('--x',`${(Math.random()-.5)*Math.min(innerWidth,800)}px`);
      star.style.setProperty('--y',`${-100-Math.random()*320}px`);
      $('star-burst').append(star);setTimeout(()=>star.remove(),1800);
    }
  }
}
$('wish-form').addEventListener('submit', event => { event.preventDefault(); blowCandles(); });
$('relight').addEventListener('click', () => {
  stopMic(); blown=false; $('cake').classList.remove('blown');
  $('cake').setAttribute('aria-label','點著三根蠟燭的生日蛋糕');
  $('blow-button').disabled=false;
  $('blow-button').replaceChildren(document.createTextNode('許願，吹熄蠟燭'),makeIcon('star'));
  $('mic-button').hidden=false; $('relight').hidden=true;
  $('wish-status').textContent='星光重新亮起，再許一個小小的心願吧。';
  $('blow-button').focus({preventScroll:true});
});
$('mic-button').addEventListener('click', async () => {
  if(micStream) {stopMic();$('wish-status').textContent='已關閉麥克風，也可以按鈕許願。';return;}
  if(!navigator.mediaDevices?.getUserMedia) { $('wish-status').textContent='此瀏覽器無法使用麥克風，請按「許願，吹熄蠟燭」。';return; }
  $('mic-button').disabled=true;
  musicSuspendedForMic = true;
  resumeMusicAfterMic = musicWanted && (!birthdaySong.paused || musicLoading);
  pauseMusic(false);
  $('wish-status').textContent='請在瀏覽器提示中選擇是否允許麥克風；也可拒絕並使用按鈕。';
  const generation=++micGeneration;
  try {
    const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false},video:false});
    if(generation!==micGeneration || blown || document.hidden) {stream.getTracks().forEach(t=>t.stop());return;}
    micStream=stream;
    micContext=new (window.AudioContext || window.webkitAudioContext)();
    await micContext.resume();
    if(generation!==micGeneration) return;
    const analyser=micContext.createAnalyser(); analyser.fftSize=1024;
    micContext.createMediaStreamSource(stream).connect(analyser);
    const samples=new Uint8Array(analyser.fftSize);
    $('mic-button').disabled=false; $('mic-button').textContent='停止麥克風';
    $('wish-status').textContent='麥克風已開啟，靠近輕吹一口氣；聲量達標便會熄燭。';
    let loudFrames=0;
    const started=performance.now();
    function listen() {
      if(generation!==micGeneration || !micStream) return;
      analyser.getByteTimeDomainData(samples);
      const rms=Math.sqrt(samples.reduce((sum,v)=>sum+((v-128)/128)**2,0)/samples.length);
      loudFrames=rms>.065 && performance.now()-started>650?loudFrames+1:Math.max(0,loudFrames-1);
      if(loudFrames>7) blowCandles(); else micFrame=requestAnimationFrame(listen);
    }
    micFrame=requestAnimationFrame(listen);
    micTimeout=setTimeout(()=>{stopMic();if(!blown)$('wish-status').textContent='麥克風已自動關閉。可以再試一次，或按鈕吹熄蠟燭。';},12000);
  } catch(error) {
    if(generation!==micGeneration) return;
    stopMic();
    $('wish-status').textContent='麥克風未能開啟；請直接按「許願，吹熄蠟燭」，一樣可以完成許願。';
  }
});

// The supplied recording replaces the synthesized score. Respect browser autoplay
// policy and the visitor's explicit pause; never restart just because they click.
const birthdaySong = $('birthday-song');
const birthdayMovie = $('birthday-mv-video');
birthdaySong.volume = 0.55;
let musicWanted = true, musicGeneration = 0, musicLoading = false;
let resumeWhenVisible = false;
function setSoundUI(on) {
  for(const id of ['sound-toggle','song-play','lyrics-play']) {
    $(id).setAttribute('aria-pressed',String(on));
    $(id).setAttribute('aria-label',`${on?'暫停':'播放'}生日歌曲〈あの日の星、これからの君〉`);
  }
  $('sound-label').textContent = on ? '音樂開啟' : '播放歌曲';
  $('song-icon').src = `assets/icons/${on?'pause':'play'}.svg`;
  $('lyrics-play-icon').src = `assets/icons/${on?'pause':'play'}.svg`;
}
function pauseMusic(rememberChoice = true) {
  if(rememberChoice) {musicWanted = false;resumeWhenVisible = false;}
  musicGeneration++;musicLoading = false;birthdaySong.pause();setSoundUI(false);
  $('song-status').textContent = '已暫停，想聽的時候再按播放。';
}
async function playMusic({fromGesture = false} = {}) {
  if(musicSuspendedForMic || (musicLoading && !fromGesture) || document.hidden) return;
  if(!birthdayMovie.paused) {
    if(!fromGesture) return;
    birthdayMovie.pause();
  }
  musicWanted = true;musicLoading = true;
  const generation=++musicGeneration;
  $('song-status').textContent = '正在載入〈あの日の星、これからの君〉…';
  try {
    await birthdaySong.play();
    if(generation!==musicGeneration) return;
    musicLoading = false;setSoundUI(true);
    $('song-status').textContent = '正在播放 · 這首歌，陪妳走過生日旅程。';
  } catch(error) {
    if(generation!==musicGeneration) return;
    musicLoading = false;setSoundUI(false);
    if(error.name === 'NotAllowedError') {
      $('song-status').textContent = '輕觸畫面任何處，讓這首歌陪妳。';
    } else {
      $('song-status').textContent = '歌曲暫時無法播放，請再按一次播放。';
    }
  }
}
function toggleMusic() {
  if(!birthdaySong.paused) pauseMusic(); else playMusic({fromGesture:true});
}
birthdayMovie.addEventListener('play',()=>pauseMusic());
$('sound-toggle').addEventListener('click',toggleMusic);
$('song-play').addEventListener('click',toggleMusic);
$('lyrics-play').addEventListener('click',toggleMusic);
birthdaySong.addEventListener('playing',()=>{
  if(!musicWanted || musicSuspendedForMic || document.hidden) {birthdaySong.pause();return;}
  musicLoading = false;setSoundUI(true);
  $('song-status').textContent = '正在播放 · 這首歌，陪妳走過生日旅程。';
});
birthdaySong.addEventListener('pause',()=>setSoundUI(false));
birthdaySong.addEventListener('error',()=>{
  musicLoading = false;setSoundUI(false);
  $('song-status').textContent = '歌曲暫時無法載入，請稍後再試。';
});
// A real tap anywhere may start the song, even if an initial autoplay promise
// has not settled yet. Keep controls independent and respect an explicit pause.
let lastGestureAt = -Infinity;
function unlockMusicFromGesture(event) {
  if(!event.isTrusted || !musicWanted || !birthdaySong.paused || musicSuspendedForMic || document.hidden) return;
  if(event.target.closest?.('#sound-toggle,#song-play,#mic-button,#lyrics-play,#lyrics-seek,#birthday-mv-video,#film-card-play,[data-lyric-start]')) return;
  if(event.type==='keydown' && (event.repeat || event.target.closest?.('input,textarea,select,[contenteditable="true"]'))) return;
  const now=performance.now();
  if(musicLoading && now-lastGestureAt<350) return;
  lastGestureAt=now;
  playMusic({fromGesture:true});
}
if('PointerEvent' in window) {
  let start=null;
  document.addEventListener('pointerdown',event=>{
    start=event.isPrimary && event.button===0?{id:event.pointerId,x:event.clientX,y:event.clientY}:null;
  },{passive:true,capture:true});
  document.addEventListener('pointerup',event=>{
    const tap=start;start=null;
    if(tap && tap.id===event.pointerId && Math.hypot(event.clientX-tap.x,event.clientY-tap.y)<12) unlockMusicFromGesture(event);
  },{passive:true,capture:true});
  document.addEventListener('pointercancel',()=>{start=null;},{passive:true});
} else {
  document.addEventListener('touchend',unlockMusicFromGesture,{passive:true,capture:true});
}
document.addEventListener('click',unlockMusicFromGesture,{passive:true,capture:true});
document.addEventListener('keydown',event=>{
  if(!event.ctrlKey && !event.metaKey && !event.altKey && (event.key==='Enter'||event.key===' ')) unlockMusicFromGesture(event);
},{capture:true});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden) {
    resumeWhenVisible = musicWanted && (!birthdaySong.paused || resumeMusicAfterMic || musicLoading);
    const active=micStream!==null;stopMic();pauseMusic(false);
    if(active&&!blown)$('wish-status').textContent='離開頁面時已關閉麥克風。';
  } else if(resumeWhenVisible && musicWanted) {
    resumeWhenVisible = false;playMusic();
  }
});
addEventListener('pagehide',()=>{stopMic();pauseMusic(false);});
addEventListener('pageshow',event=>{if(event.persisted && musicWanted)playMusic();});
playMusic();

$('secret-star').addEventListener('click',()=>{
  const open=$('secret-star').getAttribute('aria-expanded')==='true';
  $('secret-star').setAttribute('aria-expanded',String(!open));
  $('secret-note').hidden=open;
});

function drawWrapped(context,text,x,y,maxWidth,lineHeight) {
  let line='',lineY=y;
  for(const char of [...text]) { if(context.measureText(line+char).width>maxWidth&&line){context.fillText(line,x,lineY);line=char;lineY+=lineHeight;} else line+=char; }
  if(line)context.fillText(line,x,lineY);
  return lineY;
}
$('download-card').addEventListener('click',async()=>{
  const button=$('download-card');button.disabled=true;$('card-status').textContent='正在把星光收進紀念卡…';
  try {
    await document.fonts.ready;
    const photo=new Image();photo.src='assets/memory-male-v3.jpg';await photo.decode();
    const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=1570;
    const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Canvas unavailable');
    ctx.fillStyle='#f7f2e9';ctx.fillRect(0,0,1200,1570);ctx.strokeStyle='#c6ad82';ctx.lineWidth=2;ctx.strokeRect(35,35,1130,1500);
    ctx.drawImage(photo,75,75,1050,1050);
    ctx.textAlign='center';ctx.fillStyle='#9a7b4d';ctx.font='23px Georgia,serif';ctx.fillText('DECEMBER 10 / FOR NINI',600,1185);
    ctx.fillStyle='#213c4b';ctx.font='52px "Microsoft JhengHei", "PingFang TC", sans-serif';ctx.fillText('十年青春・星光如初',600,1270);
    ctx.font='29px "Microsoft JhengHei", "PingFang TC", sans-serif';
    const message=$('card-message').value.trim()||'願妳眼裡有光，心裡有夢，身旁有愛。';
    drawWrapped(ctx,message,600,1345,990,46);
    ctx.fillStyle='#736c61';ctx.font='20px "Microsoft JhengHei", "PingFang TC", sans-serif';ctx.fillText('虛構粉絲創作合影・非彭于晏本人祝福或背書',600,1460);
    const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('Export failed')),'image/png'));
    const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download='Nini-1210-starlight.png';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
    $('card-status').textContent='紀念卡已產生並送出下載；手機若未自動儲存，請查看瀏覽器下載項目。';
  } catch {$('card-status').textContent='暫時無法下載，請確認照片已載入，再試一次。';}
  finally {button.disabled=false;}
});
