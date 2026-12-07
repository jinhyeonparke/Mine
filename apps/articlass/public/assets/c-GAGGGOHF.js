import{a as ss,b as z,c as ts}from"./c-6OFDR6FJ.js";import{i as D,p as w,q as b,r as x,t as as,y as es}from"./c-RP2OQJ5D.js";import{a as c,c as u,d,e as U,f as X,i as N,k as V,m as W,n as R,p,q as Y,s as Z}from"./c-LR7H3OMI.js";var is="articlass.date",ps=(C,k,H)=>C+k*2+H*3;function hs(C){let k=b.mode==="t",H=es({back:k?"t/students":"start"});C.append(H);let i=x.sget(is)||w(),I={},O={},S={},q={},K={},v=!1,o=x.sget("articlass.pick")||[],M={},h={},B=b.meta?.className||"",n=U(u`<div class="board">
    <section class="press">
      <div class="press-logo" aria-hidden="true">${B.charAt(0)}</div>
      <div class="press-info">
        <h1 class="mast-title">${B} <em>뉴스</em></h1>
        <p class="press-sub"><span id="mDate"></span><span class="live"><i></i>실시간</span></p>
      </div>
      <div class="mast-side"><div class="chief">국장: <b>${b.meta?.nick||""}</b></div>
        ${d(k?`<button class="btn sm onair-btn" data-a="select">${p.tv} \uBCF4\uB3C4 \uC120\uD0DD</button>`:"")}</div>
    </section>
    <div class="ticker" aria-hidden="true"><span class="tk-label">속보</span><div class="tk-view"><div class="tk-track" id="tk"></div></div></div>
    <div class="datebar">
      <div class="datenav">
        <button class="dn-arrow" data-a="prev" aria-label="전날">${d(p.back)}</button>
        <label class="dn-date">${d(p.cal)}<span id="dLabel"></span><input type="date" id="dateIn" aria-label="날짜 고르기"></label>
        <button class="dn-arrow next" data-a="next" aria-label="다음날">${d(p.back)}</button>
        <button class="btn sm ghost" data-a="today">오늘</button>
      </div>
      <div class="chips" id="chips"></div>
    </div>
    <div class="board-grid">
      <main>
        <div class="sec-head"><h2 id="lh"></h2><span class="sort" title="점수 = 조회수 + 좋아요 수 × 2 + 댓글 수 × 3">랭킹순 ${d(p.info)}<span class="sort-tip">조회 + 좋아요×2 + 댓글×3</span></span></div>
        <ol class="news" id="news"></ol>
      </main>
      <aside class="side">
        <div class="side-box"><h3>많이 본 뉴스</h3><ol class="rank-list" id="mostViewed"></ol></div>
        <div class="side-box"><h3>댓글 많은 뉴스</h3><ol class="rank-list" id="mostTalked"></ol></div>
        <div class="side-box"><h3>오늘의 기자</h3><ul class="rep-list" id="reps"></ul></div>
        <div class="side-box note"><b>기사 순서는 어떻게 정해지나요?</b><p>조회수 + 좋아요 × 2 + 댓글 × 3 점수가 높은 기사가 위로 올라가요. 친구 기사를 읽고 응원해 주세요!</p></div>
      </aside>
    </div>
    <a class="fab write" href="#/write" id="fabWrite" hidden>${d(p.pen)} 새로 쓰기</a>
    <div class="selbar" id="selbar" hidden></div>
  </div>`);C.append(n);let P=()=>{k||(c("#fabWrite",n).hidden=b.me?.role!=="reporter")};P();let ns=as("me",P),F=[],ls=D(`classes/${b.code}/dates`,t=>{K=t||{},G()}),cs=()=>{F.forEach(a=>a()),I={},O={},S={},q={},M={},h={};let t=`classes/${b.code}`;F=[D(`${t}/days/${i}`,a=>{I=a||{},m()}),D(`${t}/likes/${i}`,a=>{O=a||{},m()}),D(`${t}/views/${i}`,a=>{S=a||{},m()}),D(`${t}/comments/${i}`,a=>{q=a||{},m()})]},L=t=>{/^\d{4}-\d{2}-\d{2}$/.test(t)&&(i=t,x.sset(is,t),c("#dateIn",n).value=t,c("#dLabel",n).textContent=Z(t),c("#mDate",n).textContent=N(w()),c("#lh",n).textContent=t===w()?"\uC624\uB298\uC758 \uAE30\uC0AC":`${N(t)}`,c("#news",n).innerHTML='<li class="empty">\uBD88\uB7EC\uC624\uB294 \uC911\u2026</li>',cs(),G())},_=()=>Object.entries(I).map(([t,a])=>{let $=R(S[t]),f=R(O[t]),r=R(q[t]);return{id:t,a,v:$,l:f,c:r,s:ps($,f,r),liked:!!(b.sid&&O[t]?.[b.sid])}}).sort((t,a)=>a.s-t.s||(a.a.createdAt||0)-(t.a.createdAt||0));function G(){let t=Object.keys(K).sort().reverse().slice(0,10);c("#chips",n).innerHTML=t.length?'<span class="chips-label">\uAE30\uC0AC \uC788\uB294 \uB0A0</span>'+t.map(a=>`<button class="chip ${a===i?"on":""}" data-d="${a}">${+a.slice(5,7)}.${+a.slice(8)}</button>`).join(""):""}let ds=t=>`<span class="st" title="\uB313\uAE00">${p.cmt}<span class="sr">\uB313\uAE00</span> ${t.c}</span><span class="st ${t.liked?"liked":""}" title="\uC88B\uC544\uC694">${t.liked?p.heartFill:p.heart}<span class="sr">\uC88B\uC544\uC694</span> ${t.l}</span><span class="st" title="\uC870\uD68C\uC218">${p.eye}<span class="sr">\uC870\uD68C</span> ${t.v}</span>`;function m(){let t=_(),a=c("#news",n),$={};a.querySelectorAll("[data-id]").forEach(s=>$[s.dataset.id]=s.getBoundingClientRect().top);let f=Date.now();t.forEach((s,e)=>{M[s.id]!==void 0&&M[s.id]>e&&(h[s.id]={up:M[s.id]-e,t:f}),M[s.id]=e}),t.length?(a.innerHTML=t.map((s,e)=>{let A=h[s.id]&&f-h[s.id].t<5e3?`<span class="up">\u25B2${h[s.id].up}</span>`:"",g=o.findIndex(Q=>Q.d===i&&Q.id===s.id),y=e===0;return u`<li class="item ${y?"top":""} ${v?"selecting":""} ${g>=0?"picked":""}" data-id="${s.id}">
          ${d(v?`<span class="pick">${g>=0?g+1:""}</span>`:"")}
          <a class="item-body" href="#/a/${i}/${s.id}">
            ${d(y?Y(s.a.title,s.id,"big"):`<span class="rank">${e+1}</span>`)}
            <div class="it-text">
              ${d(y?'<span class="hl-badge">\uD5E4\uB4DC\uB77C\uC778</span>':"")}
              <h3 class="hl">${s.a.title}</h3>
              <p class="snip">${s.a.body.slice(0,y?160:90)}</p>
              <div class="meta"><span class="by">${s.a.authorName} 기자</span><span class="time">${V(s.a.createdAt)}</span>${d(ds(s))}${d(A)}</div>
            </div>
            ${d(y?"":Y(s.a.title,s.id))}
          </a>
          ${d(k&&!v?`<button class="kebab" data-kebab="${s.id}" aria-label="\uAE30\uC0AC \uBA54\uB274">\u22EE</button>`:"")}
        </li>`}).join(""),a.querySelectorAll("[data-id]").forEach(s=>{let e=$[s.dataset.id];if(e===void 0)return;let A=e-s.getBoundingClientRect().top;Math.abs(A)<2||(s.style.transform=`translateY(${A}px)`,s.style.transition="none",requestAnimationFrame(()=>{s.style.transition="transform .5s cubic-bezier(.2,.7,.2,1)",s.style.transform=""}))})):a.innerHTML=u`<li class="empty"><div class="empty-ico">${d(p.pen)}</div><b>${i===w()?"\uC624\uB298\uC740 \uC544\uC9C1 \uAE30\uC0AC\uAC00 \uC5C6\uC5B4\uC694.":"\uC774 \uB0A0\uC5D0\uB294 \uAE30\uC0AC\uAC00 \uC5C6\uC5B4\uC694."}</b>${d(!k&&b.me?.role==="reporter"?'<br><a href="#/write" class="btn primary sm">\uCCAB \uAE30\uC0AC \uC4F0\uAE30</a>':"")}</li>`;let r=(s,e,A)=>s.length?s.slice(0,5).map((g,y)=>u`<li><a href="#/a/${i}/${g.id}"><b>${y+1}</b><span>${g.a.title}</span><em>${g[e]}${A}</em></a></li>`).join(""):'<li class="none">\uC544\uC9C1 \uC5C6\uC5B4\uC694</li>';c("#mostViewed",n).innerHTML=r([...t].sort((s,e)=>e.v-s.v).filter(s=>s.v),"v","\uD68C"),c("#mostTalked",n).innerHTML=r([...t].sort((s,e)=>e.c-s.c).filter(s=>s.c),"c","\uAC1C");let l={};t.forEach(s=>{var e;l[e=s.a.authorName]||(l[e]={n:0,s:0}),l[s.a.authorName].n++,l[s.a.authorName].s+=s.s});let T=Object.entries(l).sort((s,e)=>e[1].s-s[1].s).slice(0,5);c("#reps",n).innerHTML=T.length?T.map(([s,e])=>u`<li><span class="rep-ava">${s.slice(-2)}</span><b>${s} 기자</b><em>기사 ${e.n}건</em></li>`).join(""):'<li class="none">\uC544\uC9C1 \uC5C6\uC5B4\uC694</li>';let j=[...t].sort((s,e)=>(e.a.createdAt||0)-(s.a.createdAt||0)).slice(0,5),E=j.length?j.map(s=>u`<span>${s.a.title} <small>${s.a.authorName} 기자 · ${V(s.a.createdAt)}</small></span>`).join(""):`<span>${B} \uB274\uC2A4 \xB7 ${N(i)} \xB7 \uC0C8 \uAE30\uC0AC\uB97C \uAE30\uB2E4\uB9AC\uACE0 \uC788\uC5B4\uC694</span>`;c("#tk",n).innerHTML=E+E,os()}function os(){let t=c("#selbar",n);t.hidden=!v,v&&(t.innerHTML=u`<div class="sb-in"><span><b>${o.length}</b>개 골랐어요 <small>(누른 순서대로 보도해요)</small></span>
      <div class="row"><button class="btn sm ghost" data-a="pickAll">이 날 랭킹순으로 모두</button><button class="btn sm ghost" data-a="pickClear">↺ 비우기</button>
      <button class="btn sm ghost" data-a="select">취소</button><button class="btn sm red" data-a="go" ${o.length?"":"disabled"}>▶ 보도 시작</button></div></div>`)}n.addEventListener("click",t=>{let a=t.target,$=a.closest("[data-kebab]");if($){t.preventDefault();let l=$.dataset.kebab;return ts($,i,l,()=>I[l])}if(v){let l=a.closest(".item");if(l){t.preventDefault();let T=l.dataset.id,j=o.findIndex(E=>E.d===i&&E.id===T);return j>=0?o.splice(j,1):o.push({d:i,id:T}),x.sset("articlass.pick",o),m()}}let f=a.closest("[data-d]");if(f)return L(f.dataset.d);let r=a.closest("[data-a]")?.dataset.a;if(r==="prev"&&L(W(i,-1)),r==="next"&&L(W(i,1)),r==="today"&&L(w()),r==="select"&&(v=!v,z(),m()),r==="pickAll"&&(o=o.filter(l=>l.d!==i).concat(_().map(l=>({d:i,id:l.id}))),x.sset("articlass.pick",o),m()),r==="pickClear"&&(o=[],x.sset("articlass.pick",o),m()),r==="go"){if(!o.length)return X("\uBCF4\uB3C4\uD560 \uAE30\uC0AC\uB97C \uACE8\uB77C \uC8FC\uC138\uC694.");ss(o.slice())}});let J=c("#dateIn",n);J.addEventListener("change",t=>L(t.target.value||w())),c(".dn-date",n).addEventListener("click",()=>{try{J.showPicker()}catch{}}),L(i);let rs=setInterval(()=>{Object.keys(h).length&&m(),h=Object.fromEntries(Object.entries(h).filter(([,t])=>Date.now()-t.t<5e3))},5e3);return()=>{F.forEach(t=>t()),ls(),ns(),H._off(),clearInterval(rs),z()}}export{ps as a,hs as b};
