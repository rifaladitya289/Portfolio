/* Gallagher's Studio — Motion & Sound System
   Lightweight, responsive, dependency-free. */
(function(){
  "use strict";
  const reduce=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const coarse=window.matchMedia&&window.matchMedia("(pointer: coarse)").matches;
  const revealSelectors=[
    "#home .home-latest-eyebrow",
    "#home .home-latest-content h1",
    "#home .home-latest-bottom",
    "#home .home-latest-primary",
    "#home .home-latest-foot",
    "#about .about-heading > *",
    "#about .about-grid > *",
    "#about .about-rule",
    "#about .tl > div",
    "#about .tl h3",
    "#about .tl .item",
    "#about .about-section-label",
    "#about .folders .folder",
    "#portfolio .portfolio-heading > *",
    "#portfolio .portfolio-banner-bottom",
    "#portfolio .category-copy > *",
    "#portfolio #tabs button",
    "#contact .contact-intro > *",
    "#contact .contact-form-card",
    "#contact .contact-card-head",
    "#contact .contact-field",
    "#contact .contact-submit-row",
    "#contact .contact-socials a",
    "#contact .contact-comment",
    "#contact .contact-comments",
    "#contact .contact-lower > *",
    "#about .about-section-label",
    "#portfolio .portfolio-banner-top",
    "#contact .contact-card-copy",
    "#contact .contact-note",
    "#contact .contact-comments h3",
    ".detail-page .detail-top",
    ".detail-page .detail-hero > *",
    ".detail-page .detail-visual",
    ".detail-page .detail-grid .detail-block",
    ".design-detail-page .notice",
    ".design-detail-page .design-gallery-intro",
    ".design-detail-page .design-gallery-item"
  ];
  const seen=new WeakSet();
  let observer=null;
  function reveal(root){
    if(reduce){root.querySelectorAll(".gs-reveal").forEach(el=>el.classList.add("gs-visible"));return;}
    if(!observer){
      if(!("IntersectionObserver" in window)){
        root.querySelectorAll(".gs-reveal").forEach(el=>el.classList.add("gs-visible"));
        return;
      }
      observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
        if(!entry.isIntersecting)return;
        entry.target.classList.add("gs-visible");
        observer.unobserve(entry.target);
      }),{threshold:.08,rootMargin:"0px 0px -3% 0px"});
    }
    root.querySelectorAll(".gs-reveal:not(.gs-visible)").forEach(el=>observer.observe(el));
  }
  function prepare(root){
    let index=0;
    revealSelectors.forEach(selector=>{
      root.querySelectorAll(selector).forEach(el=>{
        if(seen.has(el))return;
        seen.add(el);
        el.classList.add("gs-reveal");
        el.style.setProperty("--gs-delay",Math.min(index++%8,7)*85+"ms");
      });
    });
    /* Keep the marquee container visible immediately: its tracks must move
       as soon as Portfolio is rendered, not only after a navigation reveal. */
    root.querySelectorAll("#stageP .category-copy > *, #stageP .portfolio-endline, #stageP .featured-work").forEach((el,i)=>{
      if(seen.has(el))return;
      seen.add(el);
      el.classList.add("gs-reveal");
      el.style.setProperty("--gs-delay",Math.min(i,8)*90+"ms");
    });
    reveal(root);
  }
  function boot(){
    prepare(document);
    enablePageReplay();
    document.body.classList.add("gs-motion-ready");
    const stage=document.getElementById("stageP");
    if(stage&&"MutationObserver"in window){
      new MutationObserver(()=>prepare(stage)).observe(stage,{childList:true,subtree:true});
    }
    document.querySelectorAll("button,.btn,a.hero-primary,a.hero-secondary,.contact-send,.contact-socials a,.detail-link,.design-detail-nav a,.card,.folder,.work-card,.featured-work").forEach(el=>{
      el.classList.add("gs-interactive");
    });
    if(!reduce){
      const intro=document.querySelector("#home .home-latest-content");
      if(intro)intro.classList.add("gs-opening");
    }
  }

  /* Replay staggered reveals whenever a page panel is entered again. */
  function enablePageReplay(){
    if(reduce||!("IntersectionObserver"in window))return;
    const sections=[...document.querySelectorAll("#pageTrack>section")];
    if(!sections.length)return;
    let activePanel=null;
    const pageObserver=new IntersectionObserver(entries=>{
      entries.forEach(entry=>{
        if(!entry.isIntersecting)return;
        if(activePanel===entry.target)return;
        activePanel=entry.target;
        entry.target.querySelectorAll(".gs-reveal").forEach(el=>{
          el.classList.remove("gs-visible");
          if(observer)observer.observe(el);
        });
      });
    },{root:null,threshold:0});
    sections.forEach(section=>pageObserver.observe(section));
  }



  /* Quiet, audible UI sound for deliberate actions only. */
  let audio=null,audioReady=false;
  function unlockAudio(){
    const AudioContextClass=window.AudioContext||window.webkitAudioContext;
    if(!AudioContextClass)return Promise.resolve(false);
    try{
      if(!audio)audio=new AudioContextClass();
      audioReady=true;
      return audio.state==="suspended"?audio.resume().then(()=>true).catch(()=>false):Promise.resolve(true);
    }catch(e){return Promise.resolve(false)}
  }
  function softTone(freq,duration,volume){
    if(!audio||!audioReady||audio.state!=="running")return;
    const start=audio.currentTime;
    const osc=audio.createOscillator(),gain=audio.createGain();
    osc.type="sine";
    osc.frequency.setValueAtTime(freq,start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(90,freq*.78),start+duration);
    gain.gain.setValueAtTime(.0001,start);
    gain.gain.exponentialRampToValueAtTime(volume,start+.012);
    gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
    osc.connect(gain);gain.connect(audio.destination);
    osc.start(start);osc.stop(start+duration+.02);
  }
  /* Only primary CTA and folder opening make a sound. Navbar stays silent. */
  document.addEventListener("click",e=>{
    const target=e.target instanceof Element?e.target:null;
    if(!target||target.closest("#nav,nav"))return;
    const control=target.closest(".home-latest-primary,.a-right .btn,.folder,#tabs button,.contact-send,.lb-close");
    if(!control)return;
    unlockAudio().then(ok=>{
      if(ok)softTone(control.matches(".folder")?330:295,.085,.025);
    });
  });
  document.addEventListener("gs:success",()=>{
    if(audioReady)softTone(415,.095,.022);
  });

  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();

})();
