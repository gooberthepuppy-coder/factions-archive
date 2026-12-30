// Shared by every page: the terrain in the header and the hotbar.
const ROOT=document.documentElement.dataset.root||'';
const el=(t,p={},...c)=>{const e=Object.assign(document.createElement(t),p);e.append(...c);return e};
const num=n=>n.toLocaleString('en-US');
const pretty=f=>{const s=f.split('/').pop().replace(/\.png$/,'').replace(/_/g,' ').trim();return s.charAt(0).toUpperCase()+s.slice(1)};

(function hotbar(){
  const here=document.body.dataset.page,items=[['home','Home','index.html','Factions Archive Logo.png'],['textures','Textures','textures/index.html','assets/tile-textures.png'],['sounds','Sounds','sounds/index.html','assets/tile-sounds.png'],['models','Models','models/index.html','assets/tile-models.png'],['wip','Development','wip/index.html','assets/tile-wip.jpg'],['converter','Converter','converter/index.html','assets/tile-converter.png'],['credits','Credits','credits/index.html','assets/tile-credits.png']];
  document.body.append(el('nav',{className:'hotbar',ariaLabel:'Archive'},...items.map(([k,t,h,i])=>{const a=el('a',{href:ROOT+h},el('img',{src:ROOT+i,alt:''}),t);if(k===here)a.setAttribute('aria-current','page');return a})));
})();

document.querySelector('main').after(el('footer',{className:'notice'},el('strong',{textContent:'UNOFFICIAL fan archive.'}),' Not made or endorsed by the developers of Factions. All assets belong to their respective developers and creators.'));

(async function terrain(){
  const world=document.querySelector('.world');if(!world)return;
  const cv=el('canvas');cv.setAttribute('aria-hidden','true');world.append(cv);const cx=cv.getContext('2d'),home=document.body.classList.contains('home');
  const T={};await Promise.all('grass dirt stone coal_ore iron_ore gold_ore diamond_ore redstone_ore emerald_ore cherry_log cherry_leaves poppy dandelion pink_tulip stone_bricks'.split(' ').map(n=>new Promise(r=>{const i=T[n]=new Image();i.onload=i.onerror=r;i.src=ROOT+`assets/world/${n}.png`})));
  const rnd=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)};
  function draw(){
    const S=innerWidth<640?32:48,cols=Math.ceil(world.clientWidth/S)+1,rows=home?8:4;
    cv.width=cols*16;cv.height=rows*16;cv.style.width=cols*S+'px';cv.style.height=rows*S+'px';cx.clearRect(0,0,cv.width,cv.height);
    const put=(n,x,y)=>{const i=T[n];if(i.naturalWidth)cx.drawImage(i,0,0,16,16,x*16,y*16,16,16)};
    const top=x=>rows-(home?3:2)-Math.max(0,Math.round(Math.sin(x*.37+1)*.9+Math.sin(x*.13)*.8));
    for(let x=0;x<cols;x++){
      const h=top(x);put('grass',x,h);
      for(let y=h+1;y<rows;y++){const r=rnd(x,y);put(y===h+1||(y===h+2&&r<.4)?'dirt':r>.97?'diamond_ore':r>.93?'gold_ore':r>.88?'iron_ore':r>.82?'coal_ore':'stone',x,y)}
      const f=rnd(x,99);if(f>.72)put(f>.92?'pink_tulip':f>.82?'poppy':'dandelion',x,h-1);
    }
    if(home)for(const p of cols>20?[cols-4,cols-11]:[cols-3]){ // cherry trees
      const h=top(p);cx.clearRect(p*16,(h-1)*16,16,16);
      for(let y=1;y<3;y++)put('cherry_log',p,h-y);
      for(const[a,b,y]of[[-2,2,3],[-1,1,4]])for(let x=a;x<=b;x++)put('cherry_leaves',p+x,h-y);
    }
  }
  draw();let w=innerWidth;addEventListener('resize',()=>{if(w!==innerWidth){w=innerWidth;draw()}});
})();

// Video controls. The browser's own controls stay in the HTML as a fallback if this script does not run.
(function players(){
  const icon=d=>`<svg viewBox="0 0 10 10" shape-rendering="crispEdges" aria-hidden="true"><path d="${d}"/></svg>`;
  const I={play:icon('M2 0h2v1h2v1h1v1h1v1h1v2H8v1H7v1H6v1H4v1H2z'),pause:icon('M1 0h3v10H1zM6 0h3v10H6z'),
    sound:icon('M0 3h2V2h1V1h2v8H3V8H2V7H0zM6 4h1v2H6zM7 2h1v1h1v4H8v1H7V7h1V3H7z'),muted:icon('M0 3h2V2h1V1h2v8H3V8H2V7H0zM6 3h1v1h1v1h1V4h1v1H9v1h1v1H9V6H8v1H7v1H6V7h1V5H6z'),
    full:icon('M0 0h4v2H2v2H0zM6 0h4v4H8V2H6zM0 6h2v2h2v2H0zM8 6h2v4H6V8h2z'),exit:icon('M2 0h2v4H0V2h2zM6 0h2v2h2v2H6zM0 6h4v4H2V8H0zM6 6h4v2H8v2H6z')};
  const clock=s=>isFinite(s)?Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0'):'0:00';
  const all=[...document.querySelectorAll('video[controls]')];
  for(const v of all){
    const button=cls=>el('button',{type:'button',className:'btn '+cls}),set=(b,i,l)=>{if(b.title!==l){b.innerHTML=I[i];b.title=l;b.setAttribute('aria-label',l)}};
    const range=(cls,label,max,step)=>{const r=el('input',{type:'range',className:cls,min:0,max,step,value:0});r.setAttribute('aria-label',label);return r};
    const play=button('main'),mute=button('mute'),full=button('full'),seek=range('seek','Seek',1000,1),vol=range('vol','Volume',1,.05),time=el('span',{className:'time'});
    const bar=el('div',{className:'vbar'},play,seek,time,mute,vol,full),box=el('div',{className:'player'});
    v.replaceWith(box);box.append(v,bar);v.controls=false;v.playsInline=true;
    const fill=(r,p)=>r.style.setProperty('--p',p*100+'%');let drag=false;
    const paint=()=>{
      const p=v.duration?v.currentTime/v.duration:0;if(!drag){seek.value=p*1000;fill(seek,p)}
      time.textContent=clock(drag&&v.duration?seek.value/1000*v.duration:v.currentTime)+' / '+clock(v.duration);seek.setAttribute('aria-valuetext',time.textContent);
      set(play,v.paused?'play':'pause',v.paused?'Play':'Pause');const m=v.muted||!v.volume;set(mute,m?'muted':'sound',m?'Unmute':'Mute');vol.value=m?0:v.volume;fill(vol,m?0:v.volume);
      const f=document.fullscreenElement===box;set(full,f?'exit':'full',f?'Exit fullscreen':'Fullscreen');box.classList.toggle('paused',v.paused);
    };
    const toggle=()=>v.paused?v.play().catch(()=>{}):v.pause();
    const screen=()=>document.fullscreenElement?document.exitFullscreen():box.requestFullscreen?box.requestFullscreen():v.webkitEnterFullscreen&&v.webkitEnterFullscreen();
    play.onclick=toggle;v.onclick=toggle;v.ondblclick=screen;full.onclick=screen;
    mute.onclick=()=>{if(v.muted||!v.volume){v.muted=false;if(!v.volume)v.volume=1}else v.muted=true};
    vol.oninput=()=>{v.muted=false;v.volume=+vol.value};
    seek.oninput=()=>{drag=true;fill(seek,seek.value/1000);if(v.duration)v.currentTime=seek.value/1000*v.duration;paint()};
    seek.onchange=()=>{drag=false;paint()};
    bar.addEventListener('click',e=>e.stopPropagation());
    for(const e of['play','pause','timeupdate','loadedmetadata','durationchange','volumechange','emptied','seeked'])v.addEventListener(e,paint);
    v.addEventListener('play',()=>all.forEach(o=>o!==v&&o.pause()));document.addEventListener('fullscreenchange',paint);paint();
  }
})();
