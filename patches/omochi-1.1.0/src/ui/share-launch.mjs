const sharePanel=document.querySelector('.launch-share');
if(sharePanel){
 const title=document.querySelector('meta[property="og:site_name"]').content;
 const fallback=document.querySelector('link[rel="canonical"]').href;
 const route=()=>Array.from(document.querySelectorAll('[data-launch-course]')).find(link=>link.dataset.launchCourse===document.body.dataset.activeCourse);
 const data=()=>{const selected=route();return {url:selected?new URL(selected.getAttribute('href'),fallback).href:fallback,title:selected?selected.textContent+' | '+title:document.title};};
 const actions=sharePanel.querySelector('.launch-share-buttons');
 const share=actions.querySelector('[data-share-link]');
 const copy=actions.querySelector('[data-copy-link]');
 const status=sharePanel.querySelector('[data-share-status]');
 const manual=sharePanel.querySelector('[data-manual-link]');
 const input=manual.querySelector('input');
 actions.hidden=false;
 const showManual=()=>{
  manual.hidden=false;input.value=data().url;input.focus();input.select();
  status.textContent='このアドレスを選んでコピーしてね。';
 };
 copy.addEventListener('click',async()=>{
  try{await navigator.clipboard.writeText(data().url);manual.hidden=true;status.textContent='リンクをコピーしました。';}
  catch{showManual();}
 });
 if(typeof navigator.share==='function'){
  share.hidden=false;
  share.addEventListener('click',async()=>{
   try{await navigator.share(data());}
   catch(error){if(error.name!=='AbortError')showManual();}
  });
 }
}
