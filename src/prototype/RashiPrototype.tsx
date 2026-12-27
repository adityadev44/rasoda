// @ts-nocheck
/* The approved prototype, with SIMULATED voice and orders. It is the reference for behaviour.
   Keep it unchanged for design checks. The live screens replace this logic, not the look. */
"use client";
import { Component } from "react";
import { RashiView } from "../ui/RashiView";
import { P, qty } from "../core/catalogue";

const PIC = {
  sent:{w:150,box:'0 0 100 100',line:7,p:'M10 52L90 12L62 90L46 60z M46 60L90 12',f:''},
  coming:{w:225,box:'0 0 150 100',line:7,p:'M36 90a13 13 0 1 0 0-26a13 13 0 1 0 0 26z M116 90a13 13 0 1 0 0-26a13 13 0 1 0 0 26z M49 78h30c8 0 9-9 12-16l5-10 M103 78c-1-12-6-30-13-52h-13 M54 56h36',f:'M14 20h40v30H14z'},
  later:{w:150,box:'0 0 100 100',line:7,p:'M50 90a40 40 0 1 0 0-80a40 40 0 1 0 0 80z M50 26v26l17 11',f:''},
  cancelled:{w:150,box:'0 0 100 100',line:9,p:'M16 16l68 68M84 16L16 84',f:''},
  unseen:{w:150,box:'0 0 100 100',line:7,p:'M10 42c20 30 60 30 80 0 M22 56l-8 12 M41 65l-4 14 M59 65l4 14 M78 56l8 12',f:''}
};
const ASK = [['dal',1],['paneer',3]];
const SAY = {check:'तूर दाल एक किलो, पनीर छह सौ ग्राम।',sent:'कोकिलाबेन को भेज दिया।',coming:'आ रहा है।',cancelled:'दाल अब नहीं आ रही।',later:'अभी नहीं। कोकिलाबेन बाद में देखेंगी।',unseen:'कोकिलाबेन ने अभी देखा नहीं है।'};

export class RashiPrototype extends Component<any> {
  state = {s:null};
  get() { return this.cur || {step:this.props.start==='swap'?'coming':this.props.start||'idle',ids:this.props.start==='swap'?[['dal',1],['curd',1]]:this.props.start==='cancelled'?[['dal',1]]:ASK,gone:this.props.start==='swap'?['paneer']:[],left:this.props.start==='check'?3:5,beat:0,loud:false}; }
  set(p) { this.cur = {...this.get(),...p}; this.setState({s:this.cur}); }
  clear() { clearInterval(this.tick); clearTimeout(this.wait); clearTimeout(this.quiet); }
  componentWillUnmount() { this.clear(); }
  componentDidUpdate(prev) {
    const r = this.props.reply;
    if (prev && r && prev.reply !== r) {
      this.clear();
      if (r.type==='restart') this.set({step:'sent',ids:ASK,gone:[]});
      else this.set({step:r.type,ids:r.ids && r.ids.length?r.ids:this.get().ids,gone:r.gone||[]});
      if (r.type!=='restart') this.speak();
    }
  }
  speak() { this.set({loud:true}); clearTimeout(this.quiet); this.quiet = setTimeout(()=>this.set({loud:false}),2200); }
  mic() {
    if (this.get().step==='listening') return this.check();
    this.clear();
    this.set({step:'listening'});
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) this.tick = setInterval(()=>this.set({beat:this.get().beat+1}),150);
    this.wait = setTimeout(()=>this.check(),2400);
  }
  check() {
    this.clear();
    this.set({step:'check',ids:ASK,gone:[],left:5}); this.speak();
    this.tick = setInterval(()=>{ const left=this.get().left-1; if (left<=0) this.send(); else this.set({left}); },1000);
  }
  send() {
    this.clear();
    this.set({step:'sent'}); this.speak();
    if (typeof this.props.notify === 'function') this.props.notify({type:'sent'});
    else this.wait = setTimeout(()=>{ this.set({step:'coming'}); this.speak(); },3500);
  }
  renderVals() {
    const s = this.get(), on = s.step==='listening', talk = on || ['idle','working','missed','blocked'].includes(s.step), all = [...s.ids,...(s.step==='coming'?s.gone:[]).map(id=>[id,0])], n = all.length;
    const size = n===1?130:n===2?(s.step==='check'?132:100):78, go = s.step==='coming', pic = PIC[s.step]||PIC.sent;
    return {
      frame:this.props.page?'width:100%;max-width:480px;margin:0 auto;height:100dvh;':'width:390px;max-width:100%;height:844px;',
      ground:go?'#0B6B3A':'#FFC93C', ink:go?'#FFFFFF':'#14161F', picW:pic.w, picBox:pic.box, picLine:pic.line, pic:pic.p, picFill:pic.f,
      talk, listening:on, idle:talk && !on, shows:!talk, checking:s.step==='check', after:!talk && s.step!=='check',
      talkText:on?'सुन रही हूँ':{working:'एक सेकंड',missed:'फिर से बोलिए',blocked:'माइक चालू कीजिए'}[s.step]||'बोलिए', micLabel:on?'बोलना हो गया':'बोलिए',
      mic:()=>this.mic(), again:()=>this.mic(), hear:()=>this.speak(),
      micStyle:`width:290px;height:290px;border:0;border-radius:50%;background:#1D3FB8;display:grid;place-items:center;cursor:pointer;box-shadow:0 0 0 ${on?20:0}px rgba(29,63,184,.28)`,
      bars:[0,1,2,3,4].map(i=>({style:`display:block;width:16px;border-radius:8px;background:#fff;height:${on?34+Math.round(90*Math.abs(Math.sin(s.beat*0.8+i*1.1+0.7))):40}px`})),
      items:all.map(([id,k])=>({art:P[id].art,h:P[id].h,q:k?qty(id,k):'नहीं',no:!k,size,imgStyle:`display:block;opacity:${k?1:.35}`,
        style:'box-sizing:border-box;min-width:0;background:#fff;border-radius:24px;padding:18px 4px 16px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;color:#14161F'})),
      itemsStyle:`display:grid;gap:12px;grid-template-columns:repeat(${Math.min(n,3)},minmax(0,1fr));${n>2?'':s.step==='check'?'min-height:300px':'min-height:200px'}`,
      say:SAY[s.step]||'', sub:go?'8 मिनट में'+(s.gone.length?'। '+s.gone.map(id=>P[id].h).join(', ')+' नहीं।':'।'):'', sayStyle:`font-size:${s.step==='coming'?52:s.step==='check'?26:32}px;line-height:${s.step==='coming'?62:s.step==='check'?36:42}px;font-weight:${s.step==='check'?700:800};text-align:left`,
      waves:s.loud?'M15 9.2a4 4 0 0 1 0 5.6M17.6 6.6a7.6 7.6 0 0 1 0 10.8':'M15 9.2a4 4 0 0 1 0 5.6',
      barStyle:`height:100%;border-radius:7px;background:#14161F;width:${s.left/5*100}%;transition:width .9s linear`,
      wrong:()=>this.mic()
    };
  }
  render() { return <RashiView v={this.renderVals()} />; }
}
