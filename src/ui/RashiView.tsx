/* Converted by script from the approved prototype. This is the design.
   Do not restyle, reword or reorder anything here. Change behaviour in the screen that uses it. */
import { Fragment } from "react";
import { css } from "./css";

/* eslint-disable @typescript-eslint/no-explicit-any */
export function RashiView({ v }: { v: any }) {
  return (
<div style={css(`position: relative; box-sizing: border-box; ${v.frame} overflow: hidden; background: ${v.ground}; color: ${v.ink}; transition: background .3s; font-family: 'Anek Devanagari', 'Anek Latin', system-ui, sans-serif; padding: 24px 20px 28px; display: flex; flex-direction: column; gap: 16px`)}>
<header style={css("display: flex; align-items: center; justify-content: center; gap: 10px; min-height: 36px")}>
<svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true"><path d="M3 14L14 4l11 10v11h-7v-7h-8v7H3z" fill={v.ink} /></svg>
<span style={css("font-size: 22px; line-height: 30px; font-weight: 700")}>{"कोकिलाबेन का रसोड़ा"}</span>
</header>
{v.talk ? (<>
<div style={css(`flex: 1; display: flex; flex-direction: column; align-items: center; ${v.talkStyle ?? "justify-content: center; gap: 36px"}`)}>
<button type="button" onClick={v.mic} aria-label={v.micLabel} style={css(v.micStyle)}>
{v.listening ? (<>
<span style={css("display: flex; align-items: center; gap: 12px; height: 130px")}>{v.bars.map((b: any, bIndex: number) => (<Fragment key={bIndex}><span style={css(b.style)}></span></Fragment>))}</span>
</>) : null}
{v.idle ? (<>
<svg width="132" height="132" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><rect x="9" y="2.6" width="6" height="11.4" rx="3" fill="#FFFFFF" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.2M9 21.2h6" /></svg>
</>) : null}
</button>
<p aria-live="polite" style={css(`margin: 0; ${v.talkTextStyle ?? "font-size: 52px; line-height: 64px"}; font-weight: 800; text-align: center`)}>{v.talkText}</p>
{v.now ? (
<section aria-label={v.now.title} style={css("width: 100%; flex: none; display: flex; flex-direction: column; gap: 10px")}>
<h2 style={css("margin: 0; font-size: 24px; line-height: 32px; font-weight: 700")}>{v.now.title}</h2>
<div style={css("display: grid; gap: 10px; grid-template-columns: repeat(3, minmax(0, 1fr))")}>
{v.now.items.map((i: any, iIndex: number) => (<div key={iIndex} style={css("box-sizing: border-box; min-width: 0; background: #fff; border-radius: 20px; padding: 10px 4px 8px; display: flex; flex-direction: column; align-items: center; color: #14161F")}>
<svg width="56" height="56" viewBox="0 0 64 64" aria-hidden="true"><path d={i.art.a} fill={i.art.af} /><path d={i.art.b} fill={i.art.bf} /><path d={i.art.c} fill={i.art.cf} /><path d={i.art.d} fill={i.art.df} /><path d={i.art.e} fill={i.art.ef} /></svg>
<span style={css("font-size: 19px; line-height: 26px; font-weight: 700; text-align: center")}>{i.h}</span>
<span style={css("font-size: 17px; line-height: 22px; font-weight: 500; font-family: 'Anek Latin', system-ui, sans-serif")}>{i.q}</span>
</div>))}
</div>
</section>
) : null}
</div>
</>) : null}
{v.shows ? (<>
<div style={css("flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 18px")}>
<div style={css(v.itemsStyle)}>
{v.items.map((i: any, iIndex: number) => (<Fragment key={iIndex}>
<div style={css(i.style)}>
<span style={css("position: relative; display: block")}><svg width={i.size} height={i.size} viewBox="0 0 64 64" aria-hidden="true" style={css(i.imgStyle)}><path d={i.art.a} fill={i.art.af} /><path d={i.art.b} fill={i.art.bf} /><path d={i.art.c} fill={i.art.cf} /><path d={i.art.d} fill={i.art.df} /><path d={i.art.e} fill={i.art.ef} /></svg>{i.no ? (<><svg width="100%" height="100%" viewBox="0 0 24 24" fill="none" stroke="#14161F" strokeWidth="3" strokeLinecap="round" aria-hidden="true" style={css("position: absolute; inset: 0")}><path d="M4 4l16 16M20 4L4 20" /></svg></>) : null}</span>
<span style={css("font-size: 23px; line-height: 31px; font-weight: 700; text-align: center")}>{i.h}</span>
<span style={css("font-size: 20px; line-height: 26px; font-weight: 500; font-family: 'Anek Latin', system-ui, sans-serif")}>{i.q}</span>
</div>
</Fragment>))}
</div>
{v.after ? (<>
<div style={css("display: flex; justify-content: center")}>
<svg width={v.picW} height={v.picH ?? 150} viewBox={v.picBox} fill="none" stroke={v.ink} strokeWidth={v.picLine} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={v.picFill} fill={v.ink} /><path d={v.pic} /></svg>
</div>
</>) : null}
<button type="button" onClick={v.hear} aria-label="फिर से सुनिए" style={css("display: flex; align-items: center; justify-content: center; gap: 14px; width: 100%; min-height: 84px; padding: 6px 8px; border: 0; background: transparent; color: inherit; font: inherit; cursor: pointer")}>
<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke={v.ink} strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" style={css("flex: none")}><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill={v.ink} /><path d={v.waves} /></svg>
<span style={css("display: flex; flex-direction: column; text-align: left")}><span aria-live="polite" style={css(v.sayStyle)}>{v.say}</span>{v.sub ? (<><span style={css("font-size: 26px; line-height: 36px; font-weight: 700")}>{v.sub}</span></>) : null}</span>
</button>
{v.checking ? (<>
<div style={css("display: flex; flex-direction: column; gap: 18px; margin-top: auto")}>
<div style={css("height: 14px; border-radius: 7px; background: #E5A800; overflow: hidden")}><div style={css(v.barStyle)}></div></div>
<button type="button" onClick={v.wrong} style={css("display: flex; align-items: center; justify-content: center; gap: 16px; width: 100%; min-height: 104px; border: 0; border-radius: 24px; background: #14161F; color: #FFFFFF; font: inherit; font-size: 36px; font-weight: 800; cursor: pointer")}>
<svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="3.4" strokeLinecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg>
<span>{"गलत है"}</span>
</button>
</div>
</>) : null}
{v.after ? (<>
<div style={css("display: flex; align-items: center; justify-content: center; margin-top: auto")}>
<button type="button" onClick={v.again} aria-label="कुछ और बोलिए" style={css("box-sizing: border-box; width: 104px; height: 104px; border-radius: 50%; background: #1D3FB8; display: grid; place-items: center; cursor: pointer; border: 4px solid #FFFFFF")}>
<svg width="52" height="52" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="#FFFFFF" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" /></svg>
</button>
</div>
</>) : null}
</div>
</>) : null}
</div>
  );
}
