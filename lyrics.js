(()=>{
  'use strict';
  const audio=document.getElementById('birthday-song');
  const list=document.getElementById('lyrics-list');
  const seek=document.getElementById('lyrics-seek');
  const followButton=document.getElementById('lyrics-follow');
  if(!audio || !list || !seek) return;
  let cues=[], rows=new Map(), activeIndex=-1, follow=true, pendingSeek=null;
  let expectedDuration=178.181;
  const reduceMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const timeLabel=(seconds)=>{
    const total=Math.max(0,Math.floor(Number.isFinite(seconds)?seconds:0));
    return `${Math.floor(total/60)}:${String(total%60).padStart(2,'0')}`;
  };
  function setFollow(enabled) {
    follow=enabled;
    followButton.setAttribute('aria-pressed',String(enabled));
    followButton.textContent=enabled?'跟隨播放':'繼續跟隨';
  }
  function centerRow(button) {
    if(!button || !follow) return;
    const row=button.getBoundingClientRect(), panel=list.getBoundingClientRect();
    const top=list.scrollTop+row.top-panel.top-list.clientHeight/2+row.height/2;
    list.scrollTo({top:Math.max(0,Math.min(top,list.scrollHeight-list.clientHeight)),behavior:reduceMotion.matches?'instant':'smooth'});
  }
  function currentCueIndex(time) {
    let left=0,right=cues.length-1,result=-1;
    while(left<=right) {
      const middle=(left+right)>>1;
      if(cues[middle].start<=time){result=middle;left=middle+1;}else right=middle-1;
    }
    return result;
  }
  function sync(time=audio.currentTime,forceScroll=false) {
    const total=Number.isFinite(audio.duration)?audio.duration:expectedDuration;
    seek.max=String(total);
    if(!seek.matches(':active'))seek.value=String(Math.max(0,Math.min(time,total)));
    seek.setAttribute('aria-valuetext',`${timeLabel(time)}，共 ${timeLabel(total)}`);
    document.getElementById('lyrics-elapsed').textContent=timeLabel(time);
    document.getElementById('lyrics-duration').textContent=timeLabel(total);
    if(!cues.length)return;
    const index=currentCueIndex(time);
    if(index<0)return;
    const cue=cues[index];
    if(index!==activeIndex) {
      activeIndex=index;
      for(const [i,button] of rows) {
        button.classList.toggle('is-past',i<index);
        if(i===index)button.setAttribute('aria-current','true');else button.removeAttribute('aria-current');
      }
      document.getElementById('lyrics-part').textContent=cue.part;
      document.getElementById('lyrics-current-ja').textContent=cue.ja;
      document.getElementById('lyrics-current-zh').textContent=cue.zh;
      centerRow(rows.get(index)||(index===0?rows.get(1):null));
    } else if(forceScroll)centerRow(rows.get(index)||(index===0?rows.get(1):null));
    const button=rows.get(index);
    if(button)button.style.setProperty('--line-progress',`${Math.max(0,Math.min(100,(time-cue.start)/(cue.end-cue.start)*100))}%`);
  }
  function seekTo(time,startPlaying=false) {
    const total=Number.isFinite(audio.duration)?audio.duration:expectedDuration;
    const target=Math.max(0,Math.min(time,Math.max(0,total-.01)));
    if(audio.readyState>0){audio.currentTime=target;pendingSeek=null;}else pendingSeek=target;
    sync(target,true);
    if(startPlaying && typeof playMusic==='function')playMusic({fromGesture:true});
  }
  seek.addEventListener('input',()=>seekTo(Number(seek.value)));
  followButton.addEventListener('click',()=>{setFollow(!follow);if(follow)sync(audio.currentTime,true);});
  list.addEventListener('wheel',()=>setFollow(false),{passive:true});
  list.addEventListener('pointerdown',()=>setFollow(false),{passive:true});
  list.addEventListener('touchmove',()=>setFollow(false),{passive:true});
  list.addEventListener('keydown',event=>{if(['ArrowUp','ArrowDown','PageUp','PageDown','Home','End'].includes(event.key))setFollow(false);});
  audio.addEventListener('loadedmetadata',()=>{
    if(pendingSeek!==null){const target=pendingSeek;pendingSeek=null;seekTo(target);}
    sync();
  });
  for(const name of ['timeupdate','seeked','durationchange','playing','pause','ended'])audio.addEventListener(name,()=>sync());

  fetch('assets/song-lyrics.json?v=lyrics-1').then(response=>{
    if(!response.ok)throw new Error('Lyrics unavailable');
    return response.json();
  }).then(data=>{
    if(!Array.isArray(data.cues)||!data.cues.length)throw new Error('Invalid lyrics');
    cues=data.cues;
    expectedDuration=data.duration;
    const fragment=document.createDocumentFragment();
    cues.forEach((cue,index)=>{
      if(cue.kind!=='lyric')return;
      const li=document.createElement('li');
      const button=document.createElement('button');button.type='button';button.className='lyric-row';
      button.dataset.lyricStart=String(cue.start);
      button.setAttribute('aria-label',`${cue.ja}。${cue.zh}，從 ${timeLabel(cue.start)} 重聽`);
      const clock=document.createElement('span');clock.className='lyric-time';clock.textContent=timeLabel(cue.start);clock.setAttribute('aria-hidden','true');
      const words=document.createElement('span');words.className='lyric-text';
      const ja=document.createElement('span');ja.className='lyric-ja';ja.lang='ja';ja.textContent=cue.ja;
      const zh=document.createElement('span');zh.className='lyric-zh';zh.lang='zh-Hant';zh.textContent=cue.zh;
      words.append(ja,zh);button.append(clock,words);li.append(button);fragment.append(li);rows.set(index,button);
      button.addEventListener('click',()=>{setFollow(true);seekTo(cue.start,true);});
    });
    list.replaceChildren(fragment);
    sync();
  }).catch(()=>{
    document.getElementById('lyrics-current-ja').textContent='歌詞暫時無法載入';
    document.getElementById('lyrics-current-zh').textContent='請重新整理頁面再試一次，歌曲仍可正常播放。';
    list.replaceChildren();const li=document.createElement('li');li.className='lyrics-loading';li.textContent='請重新整理頁面以載入歌詞。';list.append(li);
  });
  sync();
})();
