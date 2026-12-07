import{a as B}from"./c-GAGGGOHF.js";import"./c-6OFDR6FJ.js";import{k as S,p as L,q as h,r as T,y as G}from"./c-RP2OQJ5D.js";import{a as e,b as u,c as r,d,e as _,f as A,i as I,n as k,o as R,p as q,r as z}from"./c-LR7H3OMI.js";function J(c,i){return c===1?[`${i}-03-01`,`${i}-08-31`]:[`${i}-09-01`,`${i+1}-02-29`]}function at(){let[c,i]=L().split("-").map(Number);return i>=3&&i<=8?{y:c,s:1}:{y:i<=2?c-1:c,s:2}}var f=c=>c.replaceAll("-",".");function ct(c){let i=G({back:"t/settings",title:"PDF \uBAA8\uC74C\uC9D1"});c.append(i);let v=at(),w=T.sget("articlass.print"),[K,Q]=w?[w.from,w.to]:J(v.s,v.y),s=_(r`<div class="page print-page">
    <div class="page-head no-print"><div><div class="kicker">학기말 정리</div><h1 class="ph-title">학급 신문 PDF 모음집</h1></div></div>
    <section class="panel print-panel no-print">
      <p class="muted">기간을 고르고 <b>미리보기 만들기</b>를 누른 뒤 <b>PDF로 저장</b>을 누르세요. 인쇄 창이 열리면 <b>대상(프린터)</b>을 <b>“PDF로 저장”</b>으로 바꾸면 돼요. 기사를 정리(삭제)하기 전에 먼저 저장해 두세요.</p>
      <div class="row wrap">
        <select class="inp sm" id="py">${d([v.y-1,v.y,v.y+1].map(p=>`<option value="${p}" ${p===v.y?"selected":""}>${p}\uD559\uB144\uB3C4</option>`).join(""))}</select>
        <button class="btn sm ghost" data-sem="1">1학기 (3~8월)</button><button class="btn sm ghost" data-sem="2">2학기 (9월~이듬해 2월)</button>
      </div>
      <div class="row wrap">
        <label class="inline">시작 <input type="date" class="inp sm" id="pf" value="${K}"></label>
        <label class="inline">끝 <input type="date" class="inp sm" id="pt" value="${Q}"></label>
        <label class="inline chk"><input type="checkbox" id="pc"> 댓글도 넣기</label>
        <label class="inline chk"><input type="checkbox" id="pcover" checked> 표지 넣기</label>
      </div>
      <div class="row"><button class="btn dark" data-a="build">미리보기 만들기</button><button class="btn primary" data-a="print" disabled>${d(q.print)} PDF로 저장</button><span class="muted" id="pinfo"></span></div>
    </section>
    <div class="paper-wrap"><div class="paper" id="paper"><p class="muted center">미리보기를 만들면 여기에 신문이 보여요.</p></div></div>
  </div>`);c.append(s);let D=async()=>{let p=e("#pf",s).value,o=e("#pt",s).value;if(!p||!o||p>o)return A("\uC2DC\uC791\uACFC \uB05D \uB0A0\uC9DC\uB97C \uD655\uC778\uD574 \uC8FC\uC138\uC694.");let j=e("#pc",s).checked,g=e("#pcover",s).checked;e("#pinfo",s).textContent="\uBD88\uB7EC\uC624\uB294 \uC911\u2026",e("[data-a=print]",s).disabled=!0;try{let y=`classes/${h.code}`,[H,U,V,W]=await Promise.all(["days","likes","views","comments"].map(t=>S(`${y}/${t}`,p,o).then(n=>n||{}))),x=Object.keys(H).sort(),m=[],X=x.map(t=>{let n=Object.entries(H[t]||{}).map(([a,b])=>{let l=k(V[t]?.[a]),C=k(U[t]?.[a]),F=W[t]?.[a]||{},E={d:t,id:a,a:b,v:l,l:C,c:k(F),cm:F,s:B(l,C,k(F))};return m.push(E),E}).sort((a,b)=>b.s-a.s||(a.a.createdAt||0)-(b.a.createdAt||0));return[t,n]});if(!m.length){e("#paper",s).innerHTML='<p class="muted center">\uC774 \uAE30\uAC04\uC5D0\uB294 \uAE30\uC0AC\uAC00 \uC5C6\uC5B4\uC694.</p>',e("#pinfo",s).textContent="";return}let N=h.meta.className,$={};m.forEach(t=>{var n;$[n=t.a.authorName]||($[n]=0),$[t.a.authorName]++});let Y=m.reduce((t,n)=>t+n.c,0),Z=[...m].sort((t,n)=>n.s-t.s).slice(0,5),[O,P]=p.split("-").map(Number),M=P>=3&&P<=8?`${O}\uD559\uB144\uB3C4 1\uD559\uAE30`:`${P<=2?O-1:O}\uD559\uB144\uB3C4 2\uD559\uAE30`,tt=r`<section class="pp-cover">
        <div class="pp-top"><span>${M}</span><span>학급 신문 모음집</span><span>${f(p)} ~ ${f(o)}</span></div>
        <h1 class="pp-title">${N} <em>뉴스</em></h1>
        <p class="pp-sub">우리 반 기자단이 직접 취재하고 쓴 기사를 모았습니다</p>
        <div class="pp-stats"><div><b>${m.length}</b>기사</div><div><b>${Object.keys($).length}</b>기자</div><div><b>${x.length}</b>발행일</div><div><b>${Y}</b>댓글</div></div>
        <div class="pp-cols">
          <div><h3>이 기간 인기 기사</h3><ol class="pp-top5">${d(Z.map(t=>r`<li><b>${t.a.title}</b><span>${t.a.authorName} 기자 · ${f(t.d)} · 좋아요 ${t.l} · 댓글 ${t.c} · 조회 ${t.v}</span></li>`).join(""))}</ol></div>
          <div><h3>기자단</h3><ul class="pp-reps">${d(Object.entries($).sort((t,n)=>n[1]-t[1]).map(([t,n])=>r`<li>${t} <small>${n}건</small></li>`).join(""))}</ul>
            <h3>발행</h3><p class="pp-pub">국장 ${h.meta.nick}<br>만든 날 ${f(L())}</p></div>
        </div>
      </section>`,st=X.map(([t,n])=>r`<section class="pp-day">
        <div class="pp-dayhead"><b>${I(t)}</b><span>기사 ${n.length}건</span></div>
        <div class="pp-arts">${d(n.map((a,b)=>r`<article class="pp-art ${b===0?"lead":""}">
          ${d(b===0?'<span class="pp-badge">\uC774\uB0A0\uC758 \uD5E4\uB4DC\uB77C\uC778</span>':"")}
          <h2>${a.a.title}</h2>
          <div class="pp-by">${a.a.authorName} 기자 · 입력 ${z(a.a.createdAt)}</div>
          ${d(u(a.a.body).split(/\n+/).map(l=>`<p>${l}</p>`).join(""))}
          <div class="pp-src">출처: ${a.a.source||"\uAE30\uC790 \uC9C1\uC811 \uCDE8\uC7AC"}</div>
          <div class="pp-meta">좋아요 ${a.l} · 댓글 ${a.c} · 조회 ${a.v}</div>
          ${d(j&&a.c?`<ul class="pp-cm">${Object.values(a.cm).sort((l,C)=>(l.at||0)-(C.at||0)).map(l=>r`<li><b>${l.name}${l.by==="_t"?" \uAD6D\uC7A5":""}</b> ${l.text}</li>`).join("")}</ul>`:"")}
        </article>`).join(""))}</div></section>`).join("");e("#paper",s).innerHTML=(g?tt:"")+`<div class="pp-mast"><b>${u(N)} \uB274\uC2A4</b><span>${M} \uBAA8\uC74C\uC9D1 \xB7 ${f(p)} ~ ${f(o)}</span></div>`+st+`<footer class="pp-end">${u(N)} \uB274\uC2A4 \xB7 \uAD6D\uC7A5 ${u(h.meta.nick)} \xB7 \uC774 \uC2E0\uBB38\uC740 ${u(N)} \uD559\uC0DD \uAE30\uC790\uB2E8\uC774 \uB9CC\uB4E4\uC5C8\uC2B5\uB2C8\uB2E4.</footer>`,e("#pinfo",s).textContent=`\uAE30\uC0AC ${m.length}\uAC74 \xB7 ${x.length}\uC77C`,e("[data-a=print]",s).disabled=!1,T.sset("articlass.print",{from:p,to:o})}catch(y){e("#pinfo",s).textContent="",A(R(y))}};return s.addEventListener("click",p=>{let o=p.target.closest("[data-sem]")?.dataset.sem;if(o){let[g,y]=J(+o,+e("#py",s).value);e("#pf",s).value=g,e("#pt",s).value=y,D()}let j=p.target.closest("[data-a]")?.dataset.a;if(j==="build"&&D(),j==="print"){let g=document.title;document.title=`${h.meta.className} \uB274\uC2A4 \uBAA8\uC74C\uC9D1 ${e("#pf",s).value}~${e("#pt",s).value}`,window.print(),setTimeout(()=>document.title=g,1e3)}}),document.body.classList.add("printing-page"),w&&D(),()=>{i._off(),document.body.classList.remove("printing-page")}}export{ct as print};
