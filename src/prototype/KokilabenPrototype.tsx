// @ts-nocheck
/* The approved prototype, with SIMULATED voice and orders. It is the reference for behaviour.
   Keep it unchanged for design checks. The live screens replace this logic, not the look. */
"use client";
import { Component } from "react";
import { KokilabenView } from "../ui/KokilabenView";
import { P, qty, rs, list, cap } from "../core/catalogue";

const NOTE = 'Dal khatam. Paneer bhi, chhe log hain.';
const L = (id,packs,reason) => ({id,packs,reason});
const first = () => [L('dal',1,'Your usual'),L('paneer',3,'For 6 people')];
const base = () => ({week:1,mode:'card',from:'cook',quote:'“'+NOTE+'”',lines:first(),orig:first(),listening:false,heard:'',rule:false,offer:false,offered:false,why:false,open:null,query:'',playing:'',placed:[],stopped:false,beat:0});
const seed = k => {
  const s = base();
  if (k==='listening') return {...s,listening:true};
  if (k==='changed') return {...s,heard:'Paneer hata do, dahi daal do',lines:[L('dal',1,'Your usual'),{...L('paneer',3,'Removed'),gone:true},{...L('curd',1,'Just added'),fresh:true}]};
  if (k==='edit') return {...s,open:'dal'};
  if (k==='placed') return {...s,mode:'placed',placed:first(),offer:true};
  if (k==='saved') return {...s,mode:'placed',placed:first(),offered:true,rule:1};
  if (k==='auto') return {...s,mode:'auto',week:2,rule:1};
  if (k==='undone') return {...s,mode:'cancelled',week:2,rule:1};
  if (k==='waiting') return {...s,mode:'waiting'};
  if (k==='why') return {...s,mode:'placed',placed:first(),offer:true,why:true};
  if (k==='own') return {...s,from:'owner',lines:[L('milk',1,'You asked for this'),L('bread',1,'You asked for this')],orig:[]};
  if (k==='asked') return {...s,week:2,quote:'“Dal khatam.”',lines:[L('dal',1,'Your usual')],orig:[L('dal',1,'Your usual')]};
  if (k==='cashews') return {...s,quote:'“Mehmaan aa rahe hain. Do kilo kaju bhi chahiye.”',lines:[L('cashew',4,'New for your home')],orig:[L('cashew',4,'New for your home')]};
  if (k==='working') return {...s,note:'Got it. One second.'};
  if (k==='missed') return {...s,note:"Didn't catch that. Try again."};
  if (k==='typing') return {...s,typing:true,typeNote:'Voice is busy. Type it instead.'};
  if (k==='store') return {...s,mode:'none'};
  return s;
};
const ICON = {play:'M5 3l10 6-10 6z',stop:'M4 4h4v10H4zM10 4h4v10h-4z'};

export class KokilabenPrototype extends Component<any> {
  state = {s:null};
  get() { return this.cur || seed(this.props.start); }
  set(p) { this.cur = {...this.get(),...p}; this.setState({s:this.cur}); }
  later(f,ms) { (this.timers = this.timers || []).push(setTimeout(f,ms)); }
  clear() { (this.timers||[]).forEach(clearTimeout); this.timers=[]; clearInterval(this.pulse); }
  componentWillUnmount() { this.clear(); }
  componentDidUpdate(prev) {
    if (prev && this.props.incoming && prev.incoming !== this.props.incoming) {
      this.clear();
      this.set({...base(),week:this.get().week,rule:this.get().rule});
    }
  }
  tell(type,lines,gone) { if (typeof this.props.notify === 'function') this.props.notify({type,ids:(lines||[]).map(l=>[l.id,l.packs]),gone:(gone||[]).map(l=>l.id)}); }
  live() { return this.get().lines.filter(l=>!l.gone); }
  change(id,packs,reason) {
    const s = this.get();
    let lines = s.lines.filter(l=>!l.gone).map(l=>({...l,fresh:false}));
    const at = lines.findIndex(l=>l.id===id);
    if (packs<1) lines = lines.filter(l=>l.id!==id);
    else if (at<0) lines.push({...L(id,packs,reason),fresh:true});
    else lines[at] = {...lines[at],packs:Math.min(packs,10),reason:reason||lines[at].reason,fresh:true};
    this.set({lines});
    this.empty();
  }
  empty() {
    const s = this.get();
    if (this.live().length) return;
    if (s.from==='cook') { this.set({mode:'waiting',lines:s.orig,open:null}); this.tell('later'); }
    else this.set({mode:'none',lines:[],open:null});
  }
  add(id) {
    const s = this.get();
    if (s.mode==='waiting') this.set({mode:'card'});
    else if (s.mode!=='card') this.set({mode:'card',from:'owner',lines:[],orig:[],offer:false,heard:'',open:null});
    const have = this.live().find(l=>l.id===id);
    this.change(id,(have?have.packs:0)+1,'You added this');
  }
  phrase() {
    const s = this.get(), v = id => s.lines.find(l=>l.id===id && !l.gone);
    if (s.mode!=='card' && s.mode!=='waiting') return 'Paneer butter masala banana hai, 6 log';
    if (v('paneer')) return 'Paneer hata do, dahi daal do';
    if (v('dal')) return v('dal').packs===1 ? 'Dal do kilo kar do' : 'Dal ek kilo kar do';
    if (v('cashew')) return v('cashew').packs>1 ? 'Kaju aadha kilo kar do' : 'Kaju do kilo kar do';
    if (v('milk')) return v('milk').packs===1 ? 'Doodh do litre kar do' : 'Doodh ek litre kar do';
    return 'Ek litre doodh, aur bread';
  }
  mic() {
    if (this.get().listening) return this.finish();
    this.clear();
    this.set({listening:true,heard:'',open:null});
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) this.pulse = setInterval(()=>this.set({beat:this.get().beat+1}),150);
    this.later(()=>this.finish(),2200);
  }
  finish() {
    this.clear();
    const t = this.phrase();
    if (this.get().mode==='waiting') this.set({mode:'card'});
    this.set({listening:false,heard:t});
    this.later(()=>this.apply(t),650);
  }
  apply(t) {
    const one = 'You asked for this';
    if (t.startsWith('Paneer')) {
      const lines = this.get().lines.filter(l=>!l.gone).map(l=>l.id==='paneer'?{...l,gone:true,reason:'Removed'}:{...l,fresh:false});
      if (!lines.some(l=>l.id==='curd')) lines.push({...L('curd',1,'Just added'),fresh:true});
      this.set({lines});
      this.later(()=>this.set({lines:this.get().lines.filter(l=>!l.gone)}),2000);
    } else if (t.startsWith('Dal')) this.change('dal',t.includes('do kilo')?2:1,t.includes('do kilo')?'You asked for 2 kg':'Your usual');
    else if (t.startsWith('Kaju')) this.change('cashew',t.includes('do kilo')?4:1,one);
    else if (t.startsWith('Doodh')) this.change('milk',t.includes('do litre')?2:1,one);
    else {
      if (this.get().mode!=='card') this.set({mode:'card',from:'owner',lines:[],orig:[],offer:false});
      this.change('milk',1,one); this.change('bread',1,one);
    }
    this.later(()=>this.set({heard:'',lines:this.get().lines.map(l=>({...l,fresh:false}))}),2800);
  }
  order() {
    this.clear();
    const s = this.get(), placed = this.live(), dal = s.from==='cook' && placed.some(l=>l.id==='dal');
    this.set({mode:'placed',placed,listening:false,heard:'',open:null,offer:dal && !s.rule,offered:false,playing:''});
    if (s.from==='cook') this.tell('coming',placed,s.orig.filter(o=>!placed.some(l=>l.id===o.id)));
  }
  nextWeek() {
    const s = this.get(), week = s.week+1;
    if (s.rule) { this.set({...base(),week,rule:s.rule,mode:'auto'}); this.tell('coming',[L('dal',s.rule)]); }
    else { this.set({...seed('asked'),week}); this.tell('sent',[L('dal',1)]); }
  }
  sound(k) { this.set({playing:k}); this.later(()=>this.set({playing:''}),2200); }
  renderVals() {
    const s = this.get(), wide = !!this.props.wide, blue = '#1D3FB8';
    const gone = s.orig.filter(o=>!s.placed.some(l=>l.id===o.id)), dalLine = s.placed.find(l=>l.id==='dal');
    const live = s.lines.filter(l=>!l.gone), total = live.reduce((t,l)=>t+P[l.id].pr*l.packs,0);
    const card = s.mode==='card';
    const names = s.placed.map(l=>P[l.id].s);
    const d = new Date(2026,11,27+7*(s.week-1));
    const q = s.query.trim().toLowerCase();
    const found = Object.keys(P).filter(id=>!q || P[id].n.toLowerCase().includes(q) || P[id].s.includes(q));
    const has = id => card ? (live.find(l=>l.id===id)||{}).packs||0 : 0;
    const said = s.quote.replace(/[“”]/g,'');
    return {
      rootStyle: `position:relative;box-sizing:border-box;overflow:hidden;background:#fff;color:#14161F;font-family:'Anek Latin','Anek Devanagari',system-ui,sans-serif;font-size:16px;${wide?'width:100%;min-height:100vh;height:100vh':this.props.page?'width:100%;height:100dvh':'width:390px;max-width:100%;height:844px'}`,
      scrollStyle: wide?'height:100%;overflow-y:auto;display:flex;align-items:stretch;flex-wrap:wrap':'height:100%;overflow-y:auto;scrollbar-width:none',
      fieldStyle: `box-sizing:border-box;background:${blue};${wide?'flex:1 1 400px;max-width:100%;padding:8px 24px 28px;min-height:100%':'padding:0 12px 16px'}`,
      storeStyle: `box-sizing:border-box;display:flex;flex-direction:column;gap:16px;${wide?'flex:999 1 560px;min-width:0;padding:24px 28px 40px':'padding:18px 16px 40px'}`,
      gridStyle: `display:grid;gap:18px 14px;grid-template-columns:repeat(auto-fill,minmax(${wide?168:150}px,1fr))`,
      autoStyle: `display:flex;flex-direction:column;gap:14px;color:#fff;padding:${wide?'56px 0 40px':'44px 6px 60px'}`,
      told:'“Aa raha hai, 8 minute mein.'+(gone.length?' '+cap(gone.map(l=>P[l.id].s).join(', '))+' nahi.':'')+'”',
      placedSub:rs(s.placed.reduce((t,l)=>t+P[l.id].pr*l.packs,0))+'. Arriving in 8 minutes.',
      offerText:dalLine?`Toor dal, ${qty('dal',dalLine.packs)}, ${rs(P.dal.pr*dalLine.packs)}. At most once a week.`:'',
      autoTitle:'Dal is on its way. '+rs(P.dal.pr*(s.rule||1))+'.',
      dateText: d.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'}).replace(',',''),
      autoQuote:'Rashi: “Dal khatam.”', whyNote:'Saaras v4 heard it. Sarvam 105B understood it. The live app shows the measured AI cost here.',
      typing:!!s.typing, typed:s.typed||'', typeNote:s.typeNote||'Type it instead.', typeHint:this.phrase(),
      typeRowStyle:'box-sizing:border-box;display:flex;align-items:center;gap:12px;width:100%;min-height:60px;padding:8px 8px 8px 14px;margin-top:2px;border:1.5px solid #1D3FB8;border-radius:14px;background:#fff;color:#14161F',
      onType:e=>this.set({typed:e.target.value}), sendTyped:e=>{ e.preventDefault(); this.set({typing:false,typed:''}); this.finish(); },
      isCard:card, isPlaced:s.mode==='placed', isWaiting:s.mode==='waiting', isAuto:s.mode==='auto', isCancelled:s.mode==='cancelled',
      fromCook:s.from==='cook',
      cardTitle: s.from==='cook'?'Rashi, your cook, sent a voice note':'Your cart',
      cardSub: s.from==='cook'?'Your cart is ready.':'Ready when you are.',
      quote:s.quote, playIcon:s.playing==='note'?ICON.stop:ICON.play, replyIcon:s.playing==='reply'?ICON.stop:ICON.play,
      play:()=>this.sound('note'), playReply:()=>this.sound('reply'),
      lines: s.lines.map(l=>({
        art:P[l.id].art, label:P[l.id].n+', '+qty(l.id,l.packs), price:rs(P[l.id].pr*l.packs), packs:l.packs, reason:l.reason,
        open:s.open===l.id && !l.gone,
        rowStyle:`display:flex;align-items:center;gap:12px;width:100%;min-height:62px;padding:8px 0;border:0;font:inherit;text-align:left;cursor:pointer;color:#14161F;background:${l.fresh?'#FFF3C4':'transparent'};border-radius:${l.fresh?'10px':'0'};opacity:${l.gone?0.85:1};transition:background .3s`,
        nameStyle:`font-size:17px;line-height:21px;font-weight:600;text-decoration:${l.gone?'line-through':'none'}`,
        whyStyle:'font-size:14px;line-height:18px;color:#565B6B',
        toggle:()=>{ if(!l.gone) this.set({open:s.open===l.id?null:l.id}); },
        less:()=>this.change(l.id,l.packs-1,'You changed this'), more:()=>this.change(l.id,l.packs+1,'You changed this'), drop:()=>this.change(l.id,0)
      })),
      listening:s.listening, notListening:!s.listening,
      bars:[0,1,2,3].map(i=>({style:`display:block;width:4px;border-radius:2px;background:#fff;height:${s.listening?7+Math.round(13*Math.abs(Math.sin(s.beat*0.9+i*1.3+0.8))):8}px`})),
      micRowStyle:`display:flex;align-items:center;gap:12px;width:100%;min-height:60px;padding:8px 10px;margin-top:2px;border:1.5px solid ${s.listening?blue:'#C9CCD6'};border-radius:14px;background:${s.heard?'#FFF3C4':'#fff'};color:#14161F;font:inherit;cursor:pointer`,
      micDotStyle:`flex:none;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:${s.listening?blue:'#ECEFFF'}`,
      micTop: s.note?s.note:s.listening?'Listening. Tap when you finish.':s.heard?'You said':'Change anything? Say',
      micMain: s.listening?'Your voice is turned into text, not saved.':'“'+(s.heard||this.phrase())+'”',
      micTopStyle:`font-size:${s.listening?16:14}px;line-height:20px;font-weight:${s.listening?700:500};color:${s.listening?'#14161F':'#565B6B'}`,
      micMainStyle:`font-size:${s.listening?14:16}px;line-height:20px;font-weight:${s.listening?400:600};color:${s.listening?'#565B6B':'#14161F'}`,
      mic:()=>this.mic(), order:()=>this.order(), orderText:'Order '+rs(total),
      laterText:s.from==='cook'?'Not now':'Empty cart',
      notNow:()=>{ this.clear(); this.set({mode:s.from==='cook'?'waiting':'none',listening:false,heard:'',open:null,lines:live}); if(s.from==='cook') this.tell('later'); },
      reopen:()=>this.set({mode:'card'}),
      placedTitle: cap(list(names))+(names.length===1 && !/s$/.test(names[0])?' is':' are')+' on the way.',
      offer:s.offer, always:()=>this.set({offer:false,offered:true,rule:(s.placed.find(l=>l.id==='dal')||{packs:1}).packs}), keepAsking:()=>this.set({offer:false,offered:true}),
      canSkip:s.mode==='placed' && !s.offer,
      savedText:s.rule?'Next time she asks, dal will just come.':"Okay. You'll be asked every time.",
      savedStyle:`margin:4px 4px 0;font-size:17px;line-height:23px;color:#fff;display:${s.offered?'block':'none'}`,
      nextWeek:()=>this.nextWeek(),
      undo:()=>{ this.set({mode:'cancelled',stopped:false}); this.tell('cancelled',[L('dal',s.rule||1)]); },
      canStop:!s.stopped, stopped:s.stopped, stopRule:()=>this.set({stopped:true,rule:false}),
      restart:()=>{ this.clear(); this.set(base()); this.tell('restart'); },
      why:s.why, openWhy:()=>this.set({why:true}), closeWhy:()=>this.set({why:false}),
      whyRows: s.from==='cook' ? [{k:'Rashi said',v:said},{k:'AI understood',v:cap(said.includes('Paneer')?'toor dal, and paneer for 6 people':said.includes('kaju')?'cashews, 2 kg':'toor dal')},{k:'The app checked',v:"Price, stock and what you've ordered before"},{k:'Who decided',v:'You. AI can never approve spending'}] : [{k:'You added',v:cap(list(names))},{k:'The app checked',v:'Price and stock'}],
      query:s.query, search:e=>this.set({query:e.target.value}), noMatch:!found.length,
      storeMic:!card,
      storeMicStyle:`flex:none;width:50px;height:50px;border:0;border-radius:14px;background:${blue};display:grid;place-items:center;cursor:pointer`,
      storeMicText: s.listening?'Listening. Tap when you finish.':s.heard?'You said “'+s.heard+'”':'Or tap the mic and say what you need: “'+this.phrase()+'”',
      products: found.map(id=>{ const n=has(id); return {n:P[id].n,pk:P[id].pk,price:rs(P[id].pr),art:P[id].art,add:()=>this.add(id),
        count:n, less:()=>this.change(id,n-1,'You changed this'), more:()=>this.change(id,n+1,'You changed this'), full:n>=10,
        addText:n?n+' in cart':'Add', addLabel:n?`${P[id].n}, ${n} in cart. Add one more`:`Add ${P[id].n}`,
        addStyle:`min-height:44px;min-width:64px;padding:0 10px;border-radius:12px;font:inherit;font-size:${n?14:16}px;font-weight:700;white-space:nowrap;cursor:pointer;border:1.5px solid ${blue};background:${n?blue:'#fff'};color:${n?'#fff':blue}`}; })
    };
  }
  render() { return <KokilabenView v={this.renderVals()} />; }
}
