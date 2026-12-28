/* Converted by script from the approved prototype. This is the design.
   Do not restyle, reword or reorder anything here. Change behaviour in the screen that uses it. */
import { Fragment } from "react";
import { css } from "./css";

/* eslint-disable @typescript-eslint/no-explicit-any */
export function KokilabenView({ v }: { v: any }) {
  return (
<div style={css(v.rootStyle)}>
<div style={css(v.scrollStyle)}>
<div style={css(v.fieldStyle)}>
<header style={css("display: flex; align-items: center; justify-content: space-between; gap: 12px; height: 52px; color: #FFFFFF")}>
<div style={css("display: flex; align-items: center; gap: 12px")}>
<svg width="134" height="36" viewBox="0 0 239 64" role="img" aria-label="Rasoda"><g fill="#FFFFFF"><path d="M12 37h33v9.500a10.500 10.500 0 0 1-10.500 10.500h-12a10.500 10.500 0 0 1-10.500-10.500z" /><path d="M10 34.200c0-5.200 4.500-8.700 10-8.700h17c5.500 0 10 3.500 10 8.700z" /><path d="M48.600 36.200h9.900a2.900 2.900 0 0 1 0 5.800h-9.900z" /><path d="M8.400 37.400H6.300a2.300 2.300 0 0 0 0 4.600h2.100z" /><rect x="25" y="19.300" width="7" height="4.200" rx="1.400" /><path d="M94.35 49.50 93.85 43.67Q93.72 42.15 93.28 41.25Q92.83 40.35 91.95 39.95Q91.08 39.55 89.65 39.55L82.90 39.52V32.67L89.85 32.65Q92.03 32.65 93.00 31.74Q93.97 30.82 93.97 28.90V28.47Q93.97 26.55 93.03 25.64Q92.08 24.72 89.85 24.72H82.88V17.55H91.17Q97.30 17.55 100.12 19.82Q102.95 22.10 102.95 26.47V27.05Q102.95 30.38 101.19 32.11Q99.42 33.85 96.00 33.98V35.27L94.60 34.08Q97.58 34.27 99.21 35.26Q100.85 36.25 101.64 38.06Q102.42 39.88 102.75 42.60L103.60 49.50ZM76.60 49.50V17.55H85.38V35.15L85.42 38.50V49.50ZM120.40 49.50 120.65 43.20 120.48 42.98V35.33L120.40 34.42Q120.40 32.70 119.29 31.89Q118.18 31.07 115.50 31.07Q113.08 31.07 110.84 31.65Q108.60 32.22 106.55 32.97L107.28 26.25Q108.53 25.70 110.05 25.24Q111.58 24.77 113.38 24.50Q115.18 24.22 117.20 24.22Q120.62 24.22 122.91 25.01Q125.20 25.80 126.55 27.24Q127.90 28.67 128.49 30.65Q129.08 32.62 129.08 35.00V49.50ZM112.78 50.10Q109.08 50.10 107.19 48.21Q105.30 46.33 105.30 42.85V42.23Q105.30 38.52 107.56 36.77Q109.83 35.02 114.80 34.40L121.08 33.60L121.60 38.65L116.28 39.42Q114.83 39.62 114.26 40.11Q113.70 40.60 113.70 41.55V41.65Q113.70 42.52 114.29 43.08Q114.88 43.62 116.25 43.62Q117.40 43.62 118.24 43.31Q119.08 43.00 119.64 42.48Q120.20 41.95 120.53 41.33L121.78 44.33H120.35Q119.98 46.00 119.16 47.30Q118.35 48.60 116.83 49.35Q115.30 50.10 112.78 50.10ZM141.90 50.12Q138.97 50.12 136.57 49.65Q134.17 49.17 132.42 48.52L131.70 41.25Q133.65 42.00 136.04 42.61Q138.42 43.23 141.12 43.23Q143.10 43.23 143.84 42.90Q144.57 42.58 144.57 41.85V41.80Q144.57 41.25 144.15 40.92Q143.72 40.60 142.66 40.31Q141.60 40.02 139.72 39.60Q136.65 38.88 134.85 37.86Q133.05 36.85 132.27 35.40Q131.50 33.95 131.50 31.95V31.75Q131.50 27.95 134.24 26.09Q136.97 24.22 142.22 24.22Q145.05 24.22 147.39 24.71Q149.72 25.20 151.32 25.90L152.05 32.67Q150.22 31.95 147.97 31.46Q145.72 30.97 143.38 30.97Q142.03 30.97 141.29 31.11Q140.55 31.25 140.27 31.52Q140.00 31.80 140.00 32.20V32.25Q140.00 32.70 140.35 33.01Q140.70 33.33 141.68 33.62Q142.65 33.92 144.53 34.38Q147.60 35.08 149.52 35.92Q151.45 36.77 152.35 38.14Q153.25 39.50 153.25 41.83V41.98Q153.25 46.12 150.47 48.12Q147.70 50.12 141.90 50.12ZM167.53 50.25Q161.35 50.25 158.21 47.24Q155.07 44.23 155.07 38.88V35.75Q155.07 30.27 158.22 27.20Q161.38 24.12 167.53 24.12Q173.70 24.12 176.84 27.20Q179.97 30.27 179.97 35.75V38.88Q179.97 44.23 176.85 47.24Q173.72 50.25 167.53 50.25ZM167.53 43.30Q169.30 43.30 170.21 42.24Q171.12 41.17 171.12 39.20V35.40Q171.12 33.27 170.21 32.17Q169.30 31.07 167.53 31.07Q165.78 31.07 164.85 32.17Q163.93 33.27 163.93 35.40V39.20Q163.93 41.17 164.85 42.24Q165.78 43.30 167.53 43.30ZM191.00 50.10Q186.75 50.10 184.56 47.24Q182.38 44.38 182.38 38.65V36.02Q182.38 30.20 184.56 27.24Q186.75 24.27 191.25 24.27Q193.45 24.27 194.90 25.02Q196.35 25.77 197.19 27.12Q198.02 28.47 198.35 30.32H200.62L198.62 35.45Q198.60 34.15 198.16 33.24Q197.72 32.33 196.91 31.83Q196.10 31.32 194.90 31.32Q193.12 31.32 192.20 32.38Q191.27 33.42 191.27 35.52V38.55Q191.27 40.67 192.21 41.74Q193.15 42.80 195.02 42.80Q195.95 42.80 196.69 42.47Q197.42 42.15 197.95 41.58Q198.47 41.00 198.77 40.25L200.95 44.05H198.50Q198.15 45.75 197.30 47.12Q196.45 48.50 194.92 49.30Q193.40 50.10 191.00 50.10ZM198.52 49.50 198.77 43.08 198.62 41.85V32.00V30.88L198.52 23.65V16.52H207.32V49.50ZM225.27 49.50 225.52 43.20 225.35 42.98V35.33L225.27 34.42Q225.27 32.70 224.16 31.89Q223.05 31.07 220.37 31.07Q217.95 31.07 215.71 31.65Q213.47 32.22 211.42 32.97L212.15 26.25Q213.40 25.70 214.92 25.24Q216.45 24.77 218.25 24.50Q220.05 24.22 222.07 24.22Q225.50 24.22 227.79 25.01Q230.07 25.80 231.42 27.24Q232.77 28.67 233.36 30.65Q233.95 32.62 233.95 35.00V49.50ZM217.65 50.10Q213.95 50.10 212.06 48.21Q210.17 46.33 210.17 42.85V42.23Q210.17 38.52 212.44 36.77Q214.70 35.02 219.67 34.40L225.95 33.60L226.47 38.65L221.15 39.42Q219.70 39.62 219.14 40.11Q218.57 40.60 218.57 41.55V41.65Q218.57 42.52 219.16 43.08Q219.75 43.62 221.12 43.62Q222.27 43.62 223.11 43.31Q223.95 43.00 224.51 42.48Q225.07 41.95 225.40 41.33L226.65 44.33H225.22Q224.85 46.00 224.04 47.30Q223.22 48.60 221.70 49.35Q220.17 50.10 217.65 50.10Z" /></g><g fill="#FFC93C"><rect x="16.300" y="9.200" width="4.400" height="8.200" rx="2.200" /><rect x="26.300" y="3.200" width="4.400" height="13" rx="2.200" /><rect x="36.300" y="9.200" width="4.400" height="8.200" rx="2.200" /></g></svg>
<span style={css("font-size: 14px; line-height: 18px; padding-top: 8px; color: #D3DAFF")}>{v.dateText}</span>
</div>
<button type="button" onClick={v.openMenu} style={css("min-height: 44px; padding: 0 4px; border: 0; background: transparent; color: #FFFFFF; font: inherit; font-size: 14px; text-decoration: underline; text-underline-offset: 3px; cursor: pointer")}>{v.menuText}</button>
</header>
{v.isCard ? (<>
<section style={css("background: #FFFFFF; border-radius: 18px; padding: 16px 16px 4px; display: flex; flex-direction: column; gap: 8px; color: #14161F")}>
<div>
<h1 style={css("margin: 0; font-size: 20px; line-height: 24px; font-weight: 700; letter-spacing: -0.01em")}>{v.cardTitle}</h1>
<p style={css("margin: 2px 0 0; font-size: 15px; line-height: 20px; color: #565B6B")}>{v.cardSub}</p>
</div>
{v.fromCook ? (<>
<button type="button" onClick={v.play} aria-label="Play Rashi's voice note" style={css("display: flex; align-items: center; gap: 12px; width: 100%; min-height: 56px; padding: 8px 12px 8px 8px; border: 0; border-radius: 14px; background: #ECEFFF; color: #14161F; font: inherit; text-align: left; cursor: pointer")}>
<span style={css("flex: none; width: 40px; height: 40px; border-radius: 50%; background: #1D3FB8; display: grid; place-items: center")}>
<svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d={v.playIcon} fill="#FFFFFF" /></svg>
</span>
<span style={css("flex: 1; min-width: 0; font-size: 16px; line-height: 20px; text-wrap: balance")}>{v.quote}</span>
</button>
</>) : null}
<div style={css("display: flex; flex-direction: column")}>
{v.lines.map((l: any, lIndex: number) => (<Fragment key={lIndex}>
<div style={css("border-bottom: 1px solid #E7E8EC")}>
<button type="button" onClick={l.toggle} style={css(l.rowStyle)}>
<span style={css("flex: none; width: 46px; height: 46px; border-radius: 12px; background: #F3F2F0; display: grid; place-items: center")}>
<svg width="38" height="38" viewBox="0 0 64 64" aria-hidden="true"><path d={l.art.a} fill={l.art.af} /><path d={l.art.b} fill={l.art.bf} /><path d={l.art.c} fill={l.art.cf} /><path d={l.art.d} fill={l.art.df} /><path d={l.art.e} fill={l.art.ef} /></svg>
</span>
<span style={css("flex: 1; min-width: 0; display: flex; flex-direction: column")}>
<span style={css(l.nameStyle)}>{l.label}</span>
<span style={css(l.whyStyle)}>{l.reason}</span>
</span>
<span style={css(l.nameStyle)}>{l.price}</span>
</button>
{l.open ? (<>
<div style={css("display: flex; align-items: center; justify-content: space-between; padding: 0 0 10px 58px")}>
<div style={css("display: flex; align-items: center; gap: 4px; background: #ECEFFF; border-radius: 12px")}>
<button type="button" onClick={l.less} aria-label="One less" style={css("width: 48px; height: 44px; border: 0; background: transparent; color: #1D3FB8; font: inherit; font-size: 24px; font-weight: 700; cursor: pointer")}>{"−"}</button>
<span style={css("min-width: 24px; text-align: center; font-size: 17px; font-weight: 700")}>{l.packs}</span>
<button type="button" onClick={l.more} aria-label="One more" style={css("width: 48px; height: 44px; border: 0; background: transparent; color: #1D3FB8; font: inherit; font-size: 24px; font-weight: 700; cursor: pointer")}>{"+"}</button>
</div>
<button type="button" onClick={l.drop} style={css("min-height: 44px; padding: 0 4px; border: 0; background: transparent; color: #14161F; font: inherit; font-size: 16px; font-weight: 600; text-decoration: underline; text-underline-offset: 3px; cursor: pointer")}>{"Remove"}</button>
</div>
</>) : null}
</div>
</Fragment>))}
</div>
{v.typing ? (
<form onSubmit={v.sendTyped} style={css(v.typeRowStyle)}>
<label style={css("flex: 1; min-width: 0; display: flex; flex-direction: column; text-align: left")}><span style={css("font-size: 14px; line-height: 20px; font-weight: 500; color: #565B6B")}>{v.typeNote}</span><input type="text" enterKeyHint="done" autoComplete="off" value={v.typed} onChange={v.onType} placeholder={v.typeHint} style={css("width: 100%; height: 26px; padding: 0; border: 0; outline: 0; background: transparent; font: inherit; font-size: 16px; font-weight: 600; color: #14161F")} /></label>
<button type="submit" style={css("flex: none; min-width: 64px; min-height: 44px; border: 0; border-radius: 12px; background: #1D3FB8; color: #FFFFFF; font: inherit; font-size: 16px; font-weight: 700; cursor: pointer")}>{"Done"}</button>
</form>
) : (
<button type="button" onClick={v.mic} style={css(v.micRowStyle)}>
<span style={css(v.micDotStyle)}>
{v.listening ? (<>
<span style={css("display: flex; align-items: center; gap: 3px; height: 22px")}>
{v.bars.map((b: any, bIndex: number) => (<Fragment key={bIndex}><span style={css(b.style)}></span></Fragment>))}
</span>
</>) : null}
{v.notListening ? (<>
<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#1D3FB8" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="#1D3FB8" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" /></svg>
</>) : null}
</span>
<span style={css("flex: 1; min-width: 0; display: flex; flex-direction: column; text-align: left")}>
<span style={css(v.micTopStyle)}>{v.micTop}</span>
<span style={css(v.micMainStyle)}>{v.micMain}</span>
</span>
</button>
)}
<button type="button" onClick={v.order} style={css("width: 100%; min-height: 54px; border: 0; border-radius: 14px; background: #1D3FB8; color: #FFFFFF; font: inherit; font-size: 20px; font-weight: 700; cursor: pointer")}>{v.orderText}</button>
<div style={css("display: flex; align-items: center; justify-content: space-between; gap: 12px")}>
<button type="button" onClick={v.notNow} style={css("min-height: 44px; padding: 0 4px; border: 0; background: transparent; color: #14161F; font: inherit; font-size: 16px; font-weight: 600; text-decoration: underline; text-underline-offset: 3px; cursor: pointer")}>{v.laterText}</button>
<span style={css("font-size: 13px; color: #5F6472")}>{"Demo store. Nothing is charged."}</span>
</div>
</section>
</>) : null}
{v.isPlaced ? (<>
<div style={css("display: flex; flex-direction: column; gap: 12px")}>
<section style={css("background: #FFFFFF; border-radius: 18px; padding: 18px 16px 10px; color: #14161F; display: flex; flex-direction: column; gap: 10px")}>
<div>
<h1 style={css("margin: 0; font-size: 24px; line-height: 28px; font-weight: 700; letter-spacing: -0.01em")}>{v.placedTitle}</h1>
<p style={css("margin: 4px 0 0; font-size: 17px; line-height: 23px; color: #565B6B")}>{v.placedSub}</p>
</div>
{v.fromCook ? (<>
<button type="button" onClick={v.playReply} style={css("display: flex; align-items: center; gap: 12px; width: 100%; min-height: 52px; padding: 6px 12px 6px 6px; border: 0; border-radius: 14px; background: #ECEFFF; color: #14161F; font: inherit; text-align: left; cursor: pointer")}>
<span style={css("flex: none; width: 40px; height: 40px; border-radius: 50%; background: #1D3FB8; display: grid; place-items: center")}><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d={v.replyIcon} fill="#FFFFFF" /></svg></span>
<span style={css("font-size: 16px; line-height: 20px")}>{"Rashi was told: "}<strong>{v.told}</strong></span>
</button>
</>) : null}
<button type="button" onClick={v.openWhy} style={css("align-self: flex-start; min-height: 44px; padding: 0 2px; border: 0; background: transparent; color: #565B6B; font: inherit; font-size: 15px; text-decoration: underline; text-underline-offset: 3px; cursor: pointer")}>{"How AI made this order"}</button>
</section>
{v.offer ? (<>
<section style={css("background: #FFFFFF; border-radius: 18px; padding: 18px 16px 6px; color: #14161F; display: flex; flex-direction: column; gap: 6px")}>
<h2 style={css("margin: 0; font-size: 22px; line-height: 26px; font-weight: 700; letter-spacing: -0.01em")}>{"Next time Rashi says dal is finished, send it?"}</h2>
<p style={css("margin: 0 0 8px; font-size: 16px; line-height: 22px; color: #565B6B")}>{v.offerText}</p>
<button type="button" onClick={v.always} style={css("width: 100%; min-height: 54px; border: 0; border-radius: 14px; background: #1D3FB8; color: #FFFFFF; font: inherit; font-size: 20px; font-weight: 700; cursor: pointer")}>{"Yes, send it"}</button>
<button type="button" onClick={v.keepAsking} style={css("align-self: center; min-height: 48px; padding: 0 12px; border: 0; background: transparent; color: #14161F; font: inherit; font-size: 16px; font-weight: 600; text-decoration: underline; text-underline-offset: 3px; cursor: pointer")}>{"Keep asking me"}</button>
</section>
</>) : null}
{v.canSkip ? (<>
<p style={css(v.savedStyle)}>{v.savedText}</p>
<button type="button" onClick={v.nextWeek} style={css("width: 100%; min-height: 56px; border: 0; border-radius: 14px; background: #FFFFFF; color: #1D3FB8; font: inherit; font-size: 20px; font-weight: 700; cursor: pointer")}>{"See next week"}</button>
</>) : null}
</div>
</>) : null}
{v.isWaiting ? (<>
<div style={css("display: flex; flex-direction: column; gap: 12px")}>
<button type="button" onClick={v.reopen} style={css("display: flex; align-items: center; justify-content: space-between; gap: 12px; width: 100%; min-height: 72px; padding: 12px 16px; border: 0; border-radius: 18px; background: #FFFFFF; color: #14161F; font: inherit; text-align: left; cursor: pointer")}>
<span style={css("font-size: 20px; line-height: 24px; font-weight: 700")}>{"Rashi's list is waiting"}</span>
<span style={css("font-size: 16px; font-weight: 700; color: #1D3FB8")}>{"Open"}</span>
</button>
<p style={css("margin: 0 4px; font-size: 16px; line-height: 22px; color: #FFFFFF")}>{"Rashi was told: “Abhi nahi. Kokilaben baad mein dekhengi.”"}</p>
</div>
</>) : null}
{v.isAuto ? (<>
<section style={css(v.autoStyle)}>
<p style={css("margin: 0; font-size: 17px; line-height: 24px; color: #D3DAFF")}>{v.autoQuote}</p>
<h1 style={css("margin: 0; font-size: 46px; line-height: 48px; font-weight: 800; letter-spacing: -0.02em; text-wrap: balance")}>{v.autoTitle}</h1>
<p style={css("margin: 0; font-size: 20px; line-height: 26px")}>{"You didn't have to do anything."}</p>
<button type="button" onClick={v.undo} style={css("align-self: flex-start; min-width: 96px; min-height: 48px; margin-top: 8px; padding: 0 20px; border: 2px solid #FFFFFF; border-radius: 14px; background: transparent; color: #FFFFFF; font: inherit; font-size: 17px; font-weight: 700; cursor: pointer")}>{"Undo"}</button>
</section>
</>) : null}
{v.isCancelled ? (<>
<section style={css(v.autoStyle)}>
<h1 style={css("margin: 0; font-size: 40px; line-height: 44px; font-weight: 800; letter-spacing: -0.02em")}>{"Dal cancelled."}</h1>
<p style={css("margin: 0; font-size: 18px; line-height: 25px; color: #D3DAFF")}>{"Rashi was told: “Dal ab nahi aa rahi.”"}</p>
{v.canStop ? (<>
<button type="button" onClick={v.stopRule} style={css("align-self: flex-start; min-height: 52px; padding: 0 20px; border: 0; border-radius: 14px; background: #FFFFFF; color: #1D3FB8; font: inherit; font-size: 18px; font-weight: 700; cursor: pointer")}>{"Ask me again next time"}</button>
</>) : null}
{v.stopped ? (<>
<p style={css("margin: 0; font-size: 20px; line-height: 26px")}>{"Next time Rashi asks for dal, you decide."}</p>
</>) : null}
</section>
</>) : null}
</div>
<main style={css(v.storeStyle)}>
<div style={css("display: flex; gap: 10px")}>
<div style={css("flex: 1; min-width: 0; display: flex; align-items: center; gap: 10px; height: 50px; padding: 0 14px; border: 1.5px solid #C9CCD6; border-radius: 14px; background: #FFFFFF")}>
<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#565B6B" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M16.5 16.5L21 21" /></svg>
<label style={css("flex: 1; min-width: 0")}><span style={css("position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%)")}>{"Search products"}</span><input type="search" value={v.query} onChange={v.search} placeholder="Search dal, milk, tomatoes" style={css("width: 100%; height: 44px; border: 0; outline-offset: 4px; background: transparent; font: inherit; font-size: 16px; color: #14161F")} /></label>
</div>
{v.storeMic ? (<>
<button type="button" onClick={v.mic} aria-label="Say what you need" style={css(v.storeMicStyle)}>
{v.listening ? (<>
<span style={css("display: flex; align-items: center; gap: 3px; height: 22px")}>{v.bars.map((b: any, bIndex: number) => (<Fragment key={bIndex}><span style={css(b.style)}></span></Fragment>))}</span>
</>) : null}
{v.notListening ? (<>
<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="#FFFFFF" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" /></svg>
</>) : null}
</button>
</>) : null}
</div>
{v.storeMic ? (<>
{v.typing ? (
<form onSubmit={v.sendTyped} style={css(v.typeRowStyle)}>
<label style={css("flex: 1; min-width: 0; display: flex; flex-direction: column; text-align: left")}><span style={css("font-size: 14px; line-height: 20px; font-weight: 500; color: #565B6B")}>{v.typeNote}</span><input type="text" enterKeyHint="done" autoComplete="off" value={v.typed} onChange={v.onType} placeholder={v.typeHint} style={css("width: 100%; height: 26px; padding: 0; border: 0; outline: 0; background: transparent; font: inherit; font-size: 16px; font-weight: 600; color: #14161F")} /></label>
<button type="submit" style={css("flex: none; min-width: 64px; min-height: 44px; border: 0; border-radius: 12px; background: #1D3FB8; color: #FFFFFF; font: inherit; font-size: 16px; font-weight: 700; cursor: pointer")}>{"Done"}</button>
</form>
) : (<p style={css("margin: 0; font-size: 16px; line-height: 22px; color: #14161F")}>{v.storeMicText}</p>)}
</>) : null}
<div style={css(v.gridStyle)}>
{v.products.map((p: any, pIndex: number) => (<Fragment key={pIndex}>
<article style={css("display: flex; flex-direction: column; gap: 6px")}>
<div style={css("position: relative; height: 104px; border-radius: 14px; background: #F3F2F0; display: grid; place-items: center")}>
{p.mark ? (<svg width="18" height="18" viewBox="0 0 18 18" role="img" aria-label="Non-veg" style={css("position: absolute; top: 8px; right: 8px")}><rect x="1" y="1" width="16" height="16" rx="2" fill="#FFFFFF" stroke="#8F2B12" strokeWidth="1.6" /><path d="M9 4.6l4.4 8H4.600z" fill="#8F2B12" /></svg>) : null}
<svg width="72" height="72" viewBox="0 0 64 64" aria-hidden="true"><path d={p.art.a} fill={p.art.af} /><path d={p.art.b} fill={p.art.bf} /><path d={p.art.c} fill={p.art.cf} /><path d={p.art.d} fill={p.art.df} /><path d={p.art.e} fill={p.art.ef} /></svg>
</div>
<h3 style={css("margin: 0; font-size: 16px; line-height: 20px; font-weight: 600")}>{p.n}</h3>
<div style={css("display: flex; align-items: center; justify-content: space-between; gap: 6px")}>
<span style={css("display: flex; flex-direction: column; font-size: 14px; line-height: 18px; color: #565B6B")}><span>{p.pk}</span><strong style={css("font-size: 16px; line-height: 20px; color: #14161F")}>{p.price}</strong></span>
{p.count ? (
<div role="group" aria-label={`${p.n}, ${p.count} in cart`} style={css("flex: 0 1 112px; min-width: 0; display: flex; align-items: center; justify-content: space-between; height: 44px; border-radius: 12px; background: #1D3FB8; color: #FFFFFF")}>
<button type="button" onClick={p.less} aria-label={`One less ${p.name ?? p.n}`} style={css("flex: 1 1 42px; min-width: 32px; height: 44px; padding: 0; border: 0; background: transparent; color: inherit; font: inherit; font-size: 22px; font-weight: 700; cursor: pointer")}>{"−"}</button>
<span aria-live="polite" style={css("flex: none; min-width: 18px; text-align: center; font-size: 16px; font-weight: 700")}>{p.count}</span>
<button type="button" onClick={p.more} disabled={p.full} aria-label={`One more ${p.name ?? p.n}`} style={css(`flex: 1 1 42px; min-width: 32px; height: 44px; padding: 0; border: 0; background: transparent; color: inherit; font: inherit; font-size: 22px; font-weight: 700; cursor: pointer; opacity: ${p.full ? 0.4 : 1}`)}>{"+"}</button>
</div>
) : (<button type="button" onClick={p.add} aria-label={p.addLabel} style={css(p.addStyle)}>{p.addText}</button>)}
</div>
</article>
</Fragment>))}
</div>
{v.noMatch ? (<><p style={css("margin: 0; font-size: 16px; line-height: 22px")}>{"Nothing matches “"}{v.query}{"”."}</p></>) : null}
</main>
</div>
{v.why ? (<>
<div style={css("position: absolute; inset: 0; background: rgba(12,18,48,0.55); display: flex; align-items: flex-end; justify-content: center")}>
<section aria-label="Why" style={css("width: 100%; max-width: 520px; background: #FFFFFF; border-radius: 22px 22px 0 0; padding: 22px 20px 16px; color: #14161F; display: flex; flex-direction: column; gap: 14px")}>
<h2 style={css("margin: 0; font-size: 24px; line-height: 28px; font-weight: 700")}>{"How AI made this order"}</h2>
{v.whyRows.map((w: any, wIndex: number) => (<Fragment key={wIndex}>
<div style={css("display: flex; flex-direction: column")}><span style={css("font-size: 15px; line-height: 20px; color: #565B6B")}>{w.k}</span><span style={css("font-size: 17px; line-height: 23px; font-weight: 600")}>{w.v}</span></div>
</Fragment>))}
<p style={css("margin: 0; font-size: 14px; line-height: 19px; color: #565B6B")}>{v.whyNote}</p>
<button type="button" onClick={v.closeWhy} style={css("width: 100%; min-height: 52px; border: 0; border-radius: 14px; background: #1D3FB8; color: #FFFFFF; font: inherit; font-size: 18px; font-weight: 700; cursor: pointer")}>{"Close"}</button>
</section>
</div>
</>) : null}
{v.sheet}
</div>
  );
}
