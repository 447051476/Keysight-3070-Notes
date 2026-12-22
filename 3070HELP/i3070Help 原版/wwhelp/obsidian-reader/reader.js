// Offline, read-only viewer for this vault's WebWorks help.
// Render one original topic at a time. No HTTP service, iframe or cross-document navigation.
(() => {
  'use strict';
  const script = document.currentScript;
  const folder = new URL('.', script.src);
  const root = new URL('../../', folder);
  const mode = script.dataset.open || 'home';
  const localPath = u => u.href.startsWith(root.href) ? decodeURIComponent(u.href.slice(root.href.length).split(/[?#]/)[0]) : '';
  const direct = localPath(new URL(location.href));
  const cn = ['系统入门','测试准备','开发测试与生成文件','验证治具','测试调试','发布到生产','测试方法','测试开发工具','软件参考','质量控制工具','系统配置与诊断','Series 5 系统','Series 5i 在线系统','Series 5i 精益在线系统','Series 5i 四模组系统','操作员帮助'];
  const get = async (url, json=false) => {
    const r = await fetch(url, {cache:'no-store'});
    if (!r.ok) throw new Error('读取失败 ' + url.pathname);
    return json ? r.json() : r.text();
  };
  function el(tag,cls,text) {
    const n=document.createElement(tag);
    if (cls) n.className=cls;
    if (text!==undefined) n.textContent=text;
    return n;
  }
  const tidy = t => t.toLowerCase().replace(/\s+/g,' ').trim();
  const fold = t => tidy(t).replace(/[\s_\-‐‑–]/g,'');
  async function start(){
    document.querySelectorAll('link[rel~="stylesheet" i],style').forEach(n=>n.remove());
    for(const k of document.body.getAttributeNames()) document.body.removeAttribute(k);
    document.documentElement.lang='zh-CN';
    const sheet = el('link');sheet.rel='stylesheet';sheet.href=new URL('reader.css',folder);document.head.append(sheet);
    const $=id=>document.getElementById(id);
    document.body.innerHTML='<header><button id="menu" title="显示或隐藏目录" aria-label="显示或隐藏目录">☰</button><button id="home" title="回到系统入门"><i></i>i3070 Help</button><button id="back" title="返回" aria-label="返回">←</button><button id="fwd" title="前进" aria-label="前进">→</button><span id="section"></span><button id="copy" title="复制可粘贴到 Obsidian 笔记的原文链接">复制笔记链接</button></header>'+
      '<div id="layout"><aside><div class="searchbox"><input id="query" type="search" placeholder="搜索全书 · 标题或正文" aria-label="搜索全书" autocomplete="off" spellcheck="false"><div id="summary"><span id="count">正在读取目录…</span><button id="reset">收起</button></div></div><nav id="tree" aria-label="章节目录"></nav><div id="results" hidden></div></aside>'+
      '<main><div id="scroller"><div id="paper"></div><div id="appendix"></div></div><footer><button id="prev">‹ 上一页</button><span id="number"></span><button id="next">下一页 ›</button></footer></main></div><div id="toast" role="status" hidden></div>';
    const {pages,books}=await get(new URL('catalog.json',folder),true);
    const byPath=new Map(pages.map((p,i)=>[p[0].toLowerCase(),i]));
    const names=pages.map(p=>tidy(p[1])), compact=names.map(fold);
    const aliases=pages.map(([path,t,b])=>tidy(path+' '+cn[b]+' '+books[b].name));
    const $paper=$('paper').attachShadow({mode:'open'});
    const tree=$('tree'), input=$('query'), results=$('results'), scroll=$('scroller');
    const branches=[], positions=new Map(), hist=[];
    let at=-1, current=-1, seq=0, timer, notifyTimer, searchId=0, fullText, selected;
    const label=pages.length.toLocaleString('en-US')+' 页';
    function say(msg,ms=2300){clearTimeout(notifyTimer);$('toast').textContent=msg;$('toast').hidden=false;notifyTimer=setTimeout(()=>$('toast').hidden=true,ms)}
    const narrow=()=>window.matchMedia('(max-width: 670px)').matches;
    function sidebar(on){document.body.classList.toggle('closed',!on);$('menu').setAttribute('aria-expanded',String(on))}
    sidebar(!narrow());
    $('menu').onclick=()=>sidebar(document.body.classList.contains('closed'));
    const button=(s,fn,cls='')=>{let n=el('button',cls,s);n.onclick=fn;return n};
    function build(b){
      const group=branches[b];
      if(group.dataset.built) return;
      group.dataset.built='1';
      const toc=books[b].toc, chain=[group];
      for(let j=0;j<toc.length;++j){
        const [id,anchor,title,depth]=toc[j];
        const parent=chain[depth], expandable=toc[j+1]?.[3]>depth;
        const go=button(title,e=>{e.preventDefault();if(expandable) row.open=true;visit(id,anchor)},'topic');
        go.title=title;
        let row;
        if(expandable) {
          row=el('details','branch');
          let summary=el('summary');summary.append(go);row.append(summary);chain[depth+1]=row;
        } else {row=go;row.classList.add('leaf')}
        parent.append(row);
        let key=id+'#'+anchor;positions.set(key,go);
        if(!positions.has(id)||!anchor) positions.set(id,go);
      }
    }
    books.forEach((b,i)=>{
      const det=el('details','book');branches.push(det);
      const sb=el('summary'), lab=el('div');
      lab.append(el('b','',cn[i]),el('span','',b.name));sb.append(lab);det.append(sb);
      det.ontoggle=()=>{if(det.open)build(i)};tree.append(det);
    });
    function locate(id,anchor=''){
      const b=pages[id][2];build(b);
      selected?.removeAttribute('aria-current');
      selected=positions.get(id+'#'+anchor)||positions.get(id);
      if(!selected) return;
      selected.setAttribute('aria-current','page');
      let row=selected.parentElement;
      while(row && row!==tree){if(row.tagName==='DETAILS') row.open=true;row=row.parentElement}
      if(!tree.hidden){
        const r=selected.getBoundingClientRect(), t=tree.getBoundingClientRect();
        if(r.top<t.top||r.bottom>t.bottom)tree.scrollTop+=r.top-t.top-60;
      }
    }
    function reset(){
      ++searchId;clearTimeout(timer);input.value='';tree.hidden=false;results.hidden=true;
      results.replaceChildren();$('reset').textContent='收起';$('count').textContent=books.length+' 册  ·  '+label;
    }
    reset();
    $('reset').onclick=()=>{
      if(tree.hidden||input.value){reset();if(current>=0)locate(current,hist[at]?.anchor)}
      else {tree.querySelectorAll('details[open]').forEach(n=>n.open=false);tree.scrollTop=0}
    };
    function highlight(text,q){
      const i=text.toLowerCase().indexOf(q);
      const node=el('span');
      if(i<0)node.textContent=text;
      else node.append(text.slice(0,i),el('mark','',text.slice(i,i+q.length)),text.slice(i+q.length));
      return node;
    }
    async function search(){
      const q=tidy(input.value), k=++searchId;
      if(!q){reset();if(current>=0)locate(current);return}
      tree.hidden=true;results.hidden=false;results.replaceChildren();$('reset').textContent='回目录';$('count').textContent='正在搜索…';
      if(!fullText) fullText=get(new URL('texts.json',folder),true);
      let docs;
      try{docs=await fullText}catch{fullText=null;docs=null;say('无法读取全文索引，正在按标题搜索')}
      if(k!==searchId) return;
      const keys=q.split(' '), qcompact=fold(q), hits=[];
      for(let id=0;id<pages.length;id++){
        const t=names[id],s=docs?.[id]||'',a=aliases[id];
        let rank=t===q?0:t.startsWith(q+' (')?1:t.startsWith(q)?2:t.includes(q)?3:qcompact&&compact[id].includes(qcompact)?4:
          keys.every(w=>t.includes(w))?5:a.includes(q)?6:s.includes(q)?7:keys.every(w=>s.includes(w)||t.includes(w)||a.includes(w))?8:10;
        if(rank<10) hits.push({id,rank});
      }
      hits.sort((a,b)=>a.rank-b.rank||a.id-b.id);
      $('count').textContent=hits.length+' 条结果';
      if(!hits.length){results.append(el('p','empty','未找到匹配页。试试英文命令、报错或章节名。'));return}
      let n=0;
      function more(){
        const limit=Math.min(n+75,hits.length);
        for(;n<limit;n++){
          const {id,rank}=hits[n], [path,title,b]=pages[id];
          const result=button('',()=>visit(id),'hit');result.title=path;result.dataset.id=id;
          const h=el('strong');h.append(highlight(title,q));result.append(h,el('small','',cn[b]+'  /  '+path.split('/').pop()));
          if(rank>=7 && docs){const s=docs[id], w=s.includes(q)?q:keys.find(w=>s.includes(w));
            if(w){const a=Math.max(0,s.indexOf(w)-28),d=el('div','snippet');d.append(highlight((a?'…':'')+s.slice(a,a+90),w));result.append(d)}}
          results.append(result);
        }
        if(n<hits.length){const btn=button('显示更多结果',()=>{btn.remove();more()},'more');results.append(btn)}
      }
      more();results.scrollTop=0;
    }
    input.oninput=()=>{++searchId;clearTimeout(timer);timer=setTimeout(search,120)};
    input.onkeydown=async e=>{
      if(e.isComposing)return;
      if(e.key==='Escape'){reset();if(current>=0)locate(current);input.blur()}
      if(e.key==='Enter'){e.preventDefault();clearTimeout(timer);await search();results.querySelector('.hit')?.click()}
    };
    document.addEventListener('keydown',e=>{
      if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.target!==input){e.preventDefault();sidebar(true);input.focus();input.select()}
      if(e.key==='Escape'&&narrow()&&e.target!==input)sidebar(false);
    });
    const userStyle = 'article{font:15px/1.55 Arial,sans-serif;color:#233348;overflow-wrap:anywhere}article>br:first-child{display:none}article>hr{display:none}article>blockquote{margin:0;padding:0}article .WebWorks_Breadcrumbs{color:#607087;font:12px/1.6 Arial,sans-serif;padding-bottom:13px;margin-bottom:18px;border-bottom:1px solid #e0e6ef}article div:is(.Book_Title,.Chap_Title,.Head_1,.Head_2,.Head_2_top,.Head_1_top,.Head_3,.Head_3_top,.Head_4,.Head_4_top){color:#172f49;line-height:1.28} article blockquote>div:first-child:not(.Body):not(.Code){margin-top:0} article div:is(.Book_Title,.Chap_Title,.Head_1,.Head_1_top){font-size:23px;margin-bottom:16px}article .Body, article .Body_1st, article .Body_continued,article div[class*="Bullet_"][class$="_inner"],article .List_-_chap_topics{font-size:15px;line-height:1.58;color:#26394f} article .Body,article .Body_1st{margin:10px 0} article div.List_-_chap_topics{padding:5px 0;margin:0} article a[href]:any-link,article .CrossRef a[href]:any-link{color:#075da6;text-decoration:underline;text-underline-offset:3px;text-decoration-color:#b4cde4;cursor:pointer}article a[href]:hover{color:#b13a15;background:#eef6ff}article :is(div,span)[class^="Code"]{font-family:Consolas,monospace;font-size:14px;line-height:1.5;background:#f2f6fa;color:#13314f;overflow-wrap:anywhere}article div[class^="Code"]{margin:0;padding:1px 6px}article img:not([usemap]){max-width:100%;height:auto}article table:not([role="presentation"]){max-width:100%!important}article table td{line-height:1.4}article table[role="presentation"]{max-width:100%;border:0} article [name]{scroll-margin-top:22px} article .spot{background:#fff3b0!important}article img:not([usemap]){cursor:zoom-in}article img.zoom:not([usemap]){max-width:none;cursor:zoom-out}';
    function linkInfo(raw, url){
      const pop=raw.match(/^javascript:WWHClickedPopup\('([^']*)',\s*'([^']*)'/i);
      let u;
      if(pop) u=new URL(pop[2].replace(/\\u002f/ig,'/'),new URL(pop[1]+'/',root));
      else if(!/^javascript:/i.test(raw)) u=new URL(raw,url);
      if(!u)return null;
      const p=localPath(u),id=byPath.get(p.toLowerCase());
      if(id!==undefined) return {id,anchor:u.hash.substring(1)};
      if(/\.pdf$/i.test(p))return {ref:p};
      if(/^https?:$/.test(u.protocol))return {ref:u.href};
      return null;
    }
    function fragment(doc,url){
      const part=document.createDocumentFragment();
      for(const css of doc.querySelectorAll('link[rel~="stylesheet" i]')){
        let src=new URL(css.getAttribute('href'),url);
        if(!localPath(src).endsWith('.css'))continue;
        let l=el('link');l.href=src;l.rel='stylesheet';part.append(l);
      }
      const art=el('article');art.lang='en';
      const body=doc.body;
      body.querySelectorAll('script,style,link,iframe,object,embed,base,form,svg').forEach(n=>n.remove());
      for(const n of body.querySelectorAll('*')){
        for(const attr of n.getAttributeNames())if(/^on|^srcdoc$|^srcset$/i.test(attr))n.removeAttribute(attr);
        if(n.hasAttribute('src')){
          const src=new URL(n.getAttribute('src'),url);
          if(n.tagName==='IMG'&&/\.(png|jpe?g|gif)$/i.test(localPath(src))) n.src=src.href;else n.removeAttribute('src');
        }
        if(n.hasAttribute('href')){
          const info=linkInfo(n.getAttribute('href'),url);
          n.removeAttribute('href');
          if(!info) continue;
          n.setAttribute('href','#topic-'+(info.id??'attachment'));
          n.onclick=e=>{e.preventDefault();if(info.ref)showRef(info.ref);else visit(info.id,info.anchor)};
          n.onauxclick=e=>e.preventDefault();
        }
      }
      art.append(...Array.from(body.childNodes));
      for(const im of art.querySelectorAll('img:not([usemap])')) im.onclick=()=>im.classList.toggle('zoom');
      const overrides=el('style','',userStyle+
        'article table:not([role="presentation"]) {overflow-wrap:normal; word-break:normal} '+
        'article .Table_-_head, article .Table_-_row, article .Table_-_bullet_inner {font-size:13px;line-height:1.45} '+
        'article .Table_-_head {min-width:3em} article .Head_4,article .Head_4_top{font-size:16px;font-weight:600} '+
        'article table[role="presentation"] div.Body {margin:3px 0} article a[name] {scroll-margin-top:28px}');
      part.append(overrides,art);return part;
    }
    function showRef(ref){
      const panel=$('appendix');panel.replaceChildren();
      panel.append(el('div','',ref.startsWith('http')?'外部网址，可复制后在浏览器中打开':'PDF 附件，可在 Obsidian 文件列表中按文件名打开'),el('code','',ref.startsWith('http')?ref:'i3070Help/'+ref),button('关闭',()=>panel.replaceChildren()));
      panel.scrollIntoView({block:'nearest'});
    }
    const currentState=()=>{if(hist[at])hist[at].scroll=scroll.scrollTop};
    function visit(id,anchor=''){
      if(!pages[id])return;
      currentState();
      if(hist[at]?.id!==id||hist[at]?.anchor!==anchor){
        hist.splice(at+1);hist.push({id,anchor});at++;
      }else delete hist[at].scroll;
      render(hist[at]);
    }
    function move(delta){if(hist[at+delta]){currentState();at+=delta;render(hist[at])}}
    async function render({id,anchor,scroll:top}){
      const token=++seq, [path,title,b]=pages[id], url=new URL(path,root);
      current=id;
      if(narrow())sidebar(false);
      $('section').textContent=cn[b];$('section').title=path;
      $('number').textContent=(id+1).toLocaleString('en-US')+' / '+label;
      $('back').disabled=at<=0;$('fwd').disabled=at>=hist.length-1;
      $('prev').disabled=id===0;$('next').disabled=id===pages.length-1;
      $('prev').title=pages[id-1]?.[1]||'';$('next').title=pages[id+1]?.[1]||'';
      $('appendix').replaceChildren();
      document.title=title+' · i3070 Help';
      if(!tree.hidden)locate(id,anchor);
      for(const hit of results.children)hit.classList.toggle('active',Number(hit.dataset.id)===id);
      try{
        const raw=await get(url);
        if(token!==seq)return;
        const doc = new DOMParser().parseFromString(raw,'text/html');
        if(!doc.querySelector('blockquote'))throw new Error('正文格式异常');
        const content=fragment(doc,url);
        const waits=Array.from(content.querySelectorAll('link,img'),n=>new Promise(resolve=>{n.addEventListener('load',resolve,{once:true});n.addEventListener('error',resolve,{once:true})}));
        $paper.replaceChildren(content);
        scroll.scrollTo(0,0);
        if(anchor||top){
          await Promise.race([Promise.all(waits),new Promise(r=>setTimeout(r,600))]);
          if(token!==seq)return;
          if(top!==undefined)scroll.scrollTop=top;
          else if(anchor){
            const a=$paper.querySelector('[name="'+CSS.escape(anchor)+'"]');
            if(a){a.scrollIntoView({block:'start'});a.classList.add('spot');setTimeout(()=>a.classList.remove('spot'),2200)}
          }
        }
      }catch(e){if(token===seq)$paper.replaceChildren(el('p','',path+' 读取失败。'+e.message))}
    }
    $('home').onclick=()=>{reset();visit(0)};
    $('prev').onclick=()=>visit(current-1);$('next').onclick=()=>visit(current+1);
    $('back').onclick=()=>move(-1);$('fwd').onclick=()=>move(1);
    $('copy').onclick=()=>{
      const [path,title]=pages[current];
      const content='[[i3070Help/'+path+'|'+title.replace(/[\[\]\|]/g,' ')+']]';
      const field=el('textarea');field.value=content;field.style.position='fixed';field.style.left='-9999px';document.body.append(field);
      field.select();const ok=document.execCommand('copy');field.remove();
      if(ok)say('已复制原文链接，可粘贴到笔记');else{$('appendix').replaceChildren(el('code','',content));$('appendix').scrollIntoView()}
    };
    const requested = location.hash.match(/^#href=([^#]+)(?:#(.*))?$/);
    const path = requested?decodeURIComponent(requested[1]):direct;
    const defaults=mode==='operator'?books[15].toc[0][0]:0;
    visit(byPath.get(path.toLowerCase())??defaults,requested?requested[2]||'':location.hash.slice(1));
  }
  const run=()=>start().catch(e=>{document.body.textContent='加载 i3070 Help 失败。请检查 wwhelp/obsidian-reader 中的索引文件。 '+e.message});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run,{once:true});else run();
})();
