const trailer=document.getElementById('theater');
if(trailer){
 const watch=document.getElementById('watch'),feature=trailer.querySelector('video');
 function openTrailer(play){
  if(!trailer.open)trailer.showModal();
  if(!feature.hasAttribute('src')){
   feature.poster=feature.dataset.poster;
   feature.src='trailer.mp4?v=2';
  }
  if(play)feature.play().catch(()=>{});
 }
 watch.onclick=()=>openTrailer(true);
 document.getElementById('dismiss').onclick=()=>trailer.close();
 trailer.addEventListener('click',e=>{
  const rect=trailer.getBoundingClientRect();
  if(e.target===trailer&&(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom))trailer.close()
 });
 trailer.addEventListener('close',()=>{
  feature.pause();feature.currentTime=0;
  if(location.hash==='#trailer')history.replaceState(null,'',location.pathname+location.search);
  watch.focus({preventScroll:true})
 });
 if(location.hash==='#trailer')openTrailer(false)
}
