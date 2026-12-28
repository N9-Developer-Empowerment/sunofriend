// Optional analytics for public pages only. Keep the production host, page and action lists explicit.
(()=>{
'use strict';
const site={
  "host": "sunofriend.com",
  "name": "Sunofriend",
  "prefix": "suno_public",
  "theme": "night",
  "pages": {
    "/": "Sunofriend",
    "/demo/": "Built-in demo",
    "/stems/": "Music stems",
    "/glossary/": "Glossary",
    "/for-agents/": "For agents",
    "/research/separation/": "Separation research",
    "/research/vocal-comping/": "Vocal comping research",
    "/research/remixing/": "Remixing research",
    "/contact/": "Contact",
    "/privacy/": "Privacy"
  },
  "actions": [
    "open_demo",
    "view_source"
  ],
  "summary": "Allow Google Analytics cookies to count website visits and clicks on the demo and source links?",
  "boundary": "Analytics covers the public website. Your own songs, prompts and local tools are outside it.",
  "clientRoutes": true,
  "anchors": [
    "#run",
    "#hear",
    "#continue",
    "#analytics",
    "#demo",
    "#how-it-works",
    "#install",
    "#faq"
  ],
  "id": "G-0ZN60JN6FM"
};
// These are public labels. A raw query string, document title, fragment, or referrer never becomes an event field.
const sources=['site_setup','matchday','clipboard','unsignedmedia','sameend','journal','sunofriend','recorder','streamit2me','radio','brc','apps','newsletter','facebook','instagram','linkedin','google','bing','youtube','soundcloud','whatsapp','reddit','x','bluesky','mastodon','github','qr'];
const media=['qa','text','social','organic','email','referral','video','qr','share','print','post','profile'];
const campaigns=['site_check','social_sharing','launch','public','website','guide','demo','radio','android','newsletter','friends','family','beta','profile'];
const rules={utm_source:sources,utm_medium:media,utm_campaign:campaigns};
const referrers=['www.google.com','www.google.co.uk','google.com','google.co.uk','www.bing.com','duckduckgo.com','www.linkedin.com','linkedin.com','lnkd.in','www.facebook.com','m.facebook.com','l.facebook.com','www.instagram.com','l.instagram.com','www.youtube.com','youtube.com','youtu.be','soundcloud.com','github.com','www.reddit.com','t.co','x.com','bsky.app','unsignedmedia.co.uk','www.sameend.com','blog.sameend.com','sunofriend.com','simplemediarecorder.com','streamit2.me','brc.streamit2.me','apps.streamit2.me'];
function pageFields(path,referrer,campaign){
  if(!Object.hasOwn(site.pages,path))return null;
  const base='https://'+site.host;
  const link=new URL(path,base);
  if(!campaign||typeof campaign!=='object')return null;
  for(const key of Object.keys(rules)){
    const v=campaign[key];
    if(v!==undefined&&rules[key].includes(v))link.searchParams.set(key,v);
  }
  const source=referrers.includes(referrer)&&referrer!==site.host?'https://'+referrer+'/':'';
  return {page_location:link.href,page_title:site.pages[path],page_referrer:source};
}
// Calls are queued only after a positive choice. No automatic interaction measurement.
function analytics(id,prefix) {
  const disabled='ga-disable-'+id;
  const lifetime=180*86400;
  const names=[prefix+'_ga',prefix+'_ga_'+id.slice(2)];
  let loaded=false, page;
  window[disabled]=true;
  function tag(){window.dataLayer.push(arguments)}
  function eraseCookies() {
    if(page||!window[disabled])return;
    try {
      const present=document.cookie.split(';').map(item=>item.split('=')[0].trim());
      for(const name of names)if(present.includes(name))
        document.cookie=name+'=; Max-Age=0; Path=/; Secure; SameSite=Lax';
    } catch {}
  }
  function off() {
    window[disabled]=true;
    page=undefined;
    eraseCookies();
    // A tag already in flight can finish a write after the visitor withdraws.
    if(loaded)for(const delay of [100,800,2500])setTimeout(eraseCookies,delay);
  }
  function send(event) {
    if(page&&!window[disabled])tag('event',event,{...page,send_to:id});
  }
  function visit(fields) {
    page=fields;
    window[disabled]=false;
    if(!loaded){
      loaded=true;
      window.dataLayer=window.dataLayer||[];
      window.gtag=tag;
      tag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
      tag('consent','update',{analytics_storage:'granted'});
      const limits={...fields,send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,
        cookie_domain:'none',cookie_prefix:prefix,cookie_expires:lifetime,cookie_update:false,cookie_flags:'SameSite=Lax;Secure'};
      tag('set',{...limits});
      tag('js',new Date());
      tag('config',id,limits);
      const script=document.createElement('script');
      script.async=true;
      script.dataset.siteMeasure='';
      script.referrerPolicy='no-referrer';
      script.src='https://www.googletagmanager.com/gtag/js?id='+id;
      document.head.append(script);
    } else tag('set',{...fields});
    send('page_view');
  }
  return {visit,send,off};
}
function makeMeter(){return analytics(site.id,site.prefix)}
function actionName(target){return target.closest('[data-site-event]')?.dataset.siteEvent}
// Only named pages on the public HTTPS host can ask or measure. No embed, preview or local file.
if(window.top!==window||location.origin!=='https://'+site.host||window.__websiteChoices)return;
window.__websiteChoices=true;
const consentKey='__Host-'+site.prefix+'_choice';
const home=site.board&&location.pathname==='/';
const cleanStart=!home||document.body.hasAttribute('data-public-start');
let leftPublic=false;
function currentPage(){
  const path=location.pathname;
  if(!Object.hasOwn(site.pages,path))return;
  if(location.hash&&!(site.anchors||[]).includes(location.hash))return;
  if(site.directory&&path==='/rooms/'&&location.search)return;
  const campaign={};
  for(const [k,v] of new URLSearchParams(location.search)){
    if(!Object.hasOwn(rules,k)||!rules[k].includes(v)||Object.hasOwn(campaign,k))return;
    campaign[k]=v;
  }
  if(!cleanStart||leftPublic||home&&document.body.dataset.view!=='board')return;
  let ref='';
  try{
    const previous=new URL(document.referrer);
    if(previous.protocol==='https:'&&referrers.includes(previous.hostname))ref=previous.hostname;
  }catch{}
  return {path,ref,campaign};
}
const initial=!!currentPage();
function choice(){
  try{
    const found=document.cookie.split(';').map(p=>p.trim()).find(p=>p.startsWith(consentKey+'='));
    if(found===consentKey+'=v1-yes')return 'yes';
    if(found===consentKey+'=v1-no')return 'no';
  }catch{}
  return '';
}
function allowed(){return initial&&!!currentPage()&&choice()==='yes'&&!blocked}
const meter=makeMeter();
let panel,status,returnFocus,channel,activePath='',seenPath='',blocked=false,previousChoice=choice();
let timer;
function add(tag,parent,content='',css=''){
  const node=document.createElement(tag);
  if(css)node.className=css;
  if(content)node.textContent=content;
  parent.append(node);
  return node;
}
function button(parent,label,handler,css){
  const control=add('button',parent,label,css);
  control.type='button';
  control.addEventListener('click',event=>{if(event.isTrusted)handler()});
  return control;
}
function show(explicit){
  if(!panel){
    panel=add('aside',document.body);
    panel.id='site-measure-ui';panel.dataset.theme=site.theme;
    panel.setAttribute('aria-labelledby','sm-heading');
    add('strong',panel,'Help improve '+site.name+'?').id='sm-heading';
    add('p',panel,site.summary);
    status=add('p',panel,'','sm-status');status.setAttribute('role','status');
    const details=add('details',panel);
    add('summary',details,'What gets shared?');
    add('p',details,'With permission, Google Analytics uses cookies to count repeat visits. Google receives public page names, selected actions, recognised traffic sources, device details and network information. Advertising features are off.');
    add('p',details,site.boundary);
    const info=add('p',details,'We remember your choice and limit analytics cookies to 180 days. Change your mind under Analytics choices. ');
    const link=add('a',info,'Google’s privacy policy');
    link.href='https://policies.google.com/privacy';link.rel='noreferrer noopener';link.target='_blank';
    const group=add('div',panel,'','sm-buttons');
    button(group,'No thanks',()=>choose('no'));
    button(group,'Allow analytics',()=>choose('yes'));
    button(panel,'Close',close,'sm-close');
    panel.addEventListener('keydown',e=>{if(e.key==='Escape')close()});
  }
  const state=choice();
  status.textContent=blocked?'This browser couldn’t save your choice. Analytics is off.':state?'Analytics is '+(state==='yes'?'on.':'off.'):'';
  status.hidden=!status.textContent;
  panel.querySelector('.sm-close').hidden=!explicit&&!blocked;
  panel.hidden=false;
  if(explicit)panel.querySelector('summary').focus({preventScroll:true});
}
function close(){
  if(panel){
    panel.hidden=true;
    panel.querySelector('details').open=false;
    returnFocus?.focus({preventScroll:true});returnFocus=undefined;
  }
}
function choose(state){
  const was=choice();
  try{document.cookie=consentKey+'=v1-'+state+'; Max-Age=15552000; Path=/; SameSite=Lax; Secure'}catch{}
  blocked=choice()!==state;
  if(blocked||state==='no'){
    meter.off(was==='yes'||!!activePath);
    activePath=seenPath='';
  }
  if(blocked){show(true);return}
  close();sync();channel?.postMessage('changed');
}
function sync(){
  const page=initial&&currentPage();
  const granted=choice()==='yes'&&!blocked;
  if(!page||!granted){
    if(activePath)meter.off(!granted);
    activePath=seenPath='';
  }
  for(const control of document.querySelectorAll('[data-site-privacy]'))control.hidden=!page;
  if(!page){close();return}
  if(blocked)return;
  const consent=choice();
  if(previousChoice!==consent){close();previousChoice=consent}
  if(document.visibilityState!=='visible'||document.prerendering)return;
  if(!consent){if(!panel||panel.hidden)show(false);return}
  if(!granted||page.path===activePath||page.path===seenPath)return;
  const fields=pageFields(page.path,page.ref,page.campaign);
  if(!fields)return;
  activePath=seenPath=page.path;
  meter.visit(site.isolated?page:fields);
}
document.addEventListener('click',e=>{
  if(!e.isTrusted||!(e.target instanceof Element))return;
  const control=e.target.closest('[data-site-privacy]');
  if(control&&initial&&currentPage()){returnFocus=control;show(true);return}
  if(!activePath||!allowed()||currentPage()?.path!==activePath||document.visibilityState!=='visible')return;
  const name=actionName(e.target);
  if(site.actions.includes(name))meter.send(name);
},true);
try{channel=new BroadcastChannel(consentKey);channel.onmessage=sync}catch{}
window.cookieStore?.addEventListener('change',event=>{
  if([...event.changed,...event.deleted].some(c=>c.name===consentKey))sync();
});
function routeChange(){
  if(home&&(location.hash||document.body.dataset.view!=='board'||!currentPage()))leftPublic=true;
  sync();
}
if(home){
  new MutationObserver(routeChange).observe(document.body,{attributes:true,attributeFilter:['data-view']});
}
if(site.clientRoutes){
  // The public website uses client-side links. Follow page changes, never a media element or form.
  new MutationObserver(()=>{
    clearTimeout(timer);timer=setTimeout(sync,40);
  }).observe(document.head,{childList:true,subtree:true});
  window.navigation?.addEventListener('currententrychange',()=>setTimeout(sync,0));
}
window.addEventListener('hashchange',routeChange);
window.addEventListener('popstate',routeChange);
window.addEventListener('focus',sync);
document.addEventListener('visibilitychange',sync);
document.addEventListener('prerenderingchange',sync);
window.addEventListener('pageshow',sync);
window.addEventListener('pagehide',()=>{
  if(site.isolated&&activePath){meter.off();activePath=seenPath=''}
});
sync();

})();
