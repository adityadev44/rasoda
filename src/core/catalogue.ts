/* Products, icons and money helpers, from the approved prototype. Prices are in rupees. */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { NON_VEG, SMALLER, shelf } from "./shelf";

export const cubes = (at: any, k: any, h: any) => ({a:at.map(([x,y]: number[])=>`M${x} ${y}l${k} ${-k/2} ${k} ${k/2} ${-k} ${k/2}z`).join(''),af:'#FBF5E3',b:at.map(([x,y]: number[])=>`M${x} ${y}l${k} ${k/2}v${h}l${-k} ${-k/2}z`).join(''),bf:'#E9DBB4',c:at.map(([x,y]: number[])=>`M${x+2*k} ${y}l${-k} ${k/2}v${h}l${k} ${-k/2}z`).join(''),cf:'#CDB985',d:'',df:'none',e:'',ef:'none'});
export const ci = (x: any, y: any, r: any) => `M${x-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0z`;
export const bag = (c: any, s: any, w: any, g: any) => ({a:'M16 13h32l4 41a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4z',af:c,b:'M41 13h7l4 41a4 4 0 0 1-4 4h-6z',bf:s,c:'M15 6h34v8H15z',cf:s,d:'M19 36a13 11 0 1 0 26 0a13 11 0 1 0-26 0z',df:w,e:ci(26,35,2.6)+ci(33,31,2.6)+ci(38,37,2.6)+ci(31,40,2.6),ef:g});
export const box = (c: any, s: any, l: any) => ({a:'M10 20h34v36H10z',af:c,b:'M44 20l10-7v36l-10 7z',bf:s,c:'M10 20l10-7h34l-10 7z',cf:l,d:'M16 29h22v12H16z',df:'#fff',e:'M19 33h16v3H19z',ef:s});
export const bottle = (c: any, s: any, cap: any, l: any) => ({a:'M20 26c0-5 5-6 5-11h14c0 5 5 6 5 11v28a4 4 0 0 1-4 4H24a4 4 0 0 1-4-4z',af:c,b:'M37 15h2c0 5 5 6 5 11v28a4 4 0 0 1-4 4h-3z',bf:s,c:'M25 6h14v9H25z',cf:cap,d:'M20 32h24v14H20z',df:l,e:'M25 37h14v3H25z',ef:s});
export const P: Record<string, any> = {
 dal:{n:'Toor dal',s:'dal',h:'तूर दाल',pk:'1 kg',u:1,ut:'kg',pr:170,art:bag('#E8A628','#BF7F12','#FFF1CC','#D98E12')},
 paneer:{n:'Paneer',s:'paneer',h:'पनीर',pk:'200 g',u:200,ut:'g',pr:95,art:cubes([[18,17],[5,33],[31,33]],14,14)},
 curd:{n:'Curd',s:'curd',h:'दही',pk:'400 g',u:400,ut:'g',pr:45,art:{a:'M14 24h36l-4 30a4 4 0 0 1-4 4H22a4 4 0 0 1-4-4z',af:'#FFFFFF',b:'M42 24h8l-4 30a4 4 0 0 1-4 4h-3z',bf:'#D5DBEA',c:'M11 14h42v10H11z',cf:'#3C62D9',d:'M16 34h32l-1.6 12H17.6z',df:'#3C62D9',e:ci(32,40,4),ef:'#fff'}},
 milk:{n:'Milk',s:'milk',h:'दूध',pk:'1 L',u:1,ut:'L',pr:66,art:{a:'M15 24h26v34H15z',af:'#FFFFFF',b:'M41 24l9 5v29h-9z',bf:'#CBD3E6',c:'M15 24l6-12h20l0 12z',cf:'#2F8FC4',d:'M15 38h26v11H15z',df:'#2F8FC4',e:'M41 12l9 17-9-5zM21 6h20v6H21z',ef:'#1F6C98'}},
 bread:{n:'Bread',s:'bread',h:'ब्रेड',pk:'400 g',u:400,ut:'g',pr:50,art:{a:'M8 27c0-9 9-13 24-13s24 4 24 13c0 4-2 6-4 7v18a4 4 0 0 1-4 4H16a4 4 0 0 1-4-4V34c-2-1-4-3-4-7z',af:'#B9702F',b:'M13 27c0-6 7-8 19-8s19 2 19 8c0 3-2 4-4 5v17a2 2 0 0 1-2 2H19a2 2 0 0 1-2-2V32c-2-1-4-2-4-5z',bf:'#F5DDB2',c:ci(27,33,1.8)+ci(37,29,1.8)+ci(34,42,1.8)+ci(24,43,1.5),cf:'#DDB67C',d:'',df:'none',e:'',ef:'none'}},
 cashew:{n:'Cashews',s:'cashews',h:'काजू',pk:'500 g',u:500,ut:'g',pr:475,art:bag('#8A3D2B','#632818','#FFF4DF','#E2BE84')},
 tomato:{n:'Tomatoes',s:'tomatoes',h:'टमाटर',pk:'500 g',u:500,ut:'g',pr:28,art:{a:ci(32,37,21),af:'#DE3B2B',b:'M45 21a21 21 0 0 1-22 35a24 24 0 0 0 22-35z',bf:'#B4261A',c:'M32 21l-12-3 8-3 4-9 4 9 8 3z',cf:'#3B8D3F',d:ci(23,31,3.4),df:'#F07C6D',e:'',ef:'none'}},
 onion:{n:'Onions',s:'onions',h:'प्याज़',pk:'1 kg',u:1,ut:'kg',pr:38,art:{a:'M32 8c2 9 21 13 21 29 0 12-9 19-21 19s-21-7-21-19C11 21 30 17 32 8z',af:'#A83A6B',b:'M32 8c2 9 21 13 21 29 0 12-9 19-21 19 9-5 12-12 12-20 0-13-11-17-12-28z',bf:'#7D2550',c:'M31 14c-3 9-12 12-12 23 0 8 3 13 7 16-7-3-11-9-11-16 0-13 14-15 16-23z',cf:'#C9668F',d:'M26 56h12l-3 4h-6z',df:'#C9A26B',e:'',ef:'none'}},
 potato:{n:'Potatoes',s:'potatoes',h:'आलू',pk:'1 kg',u:1,ut:'kg',pr:34,art:{a:'M12 40c-4-12 8-26 22-25 13 1 22 11 19 23-2 11-12 17-23 16-9 0-16-6-18-14z',af:'#C79A5B',b:'M46 19c8 5 9 13 7 19-2 11-12 17-23 16 14-3 22-17 16-35z',bf:'#A47839',c:ci(26,30,1.8)+ci(36,37,1.8)+ci(24,42,1.8)+ci(39,25,1.8),cf:'#7F5A26',d:'',df:'none',e:'',ef:'none'}},
 banana:{n:'Bananas',s:'bananas',h:'केले',pk:'6 pieces',u:6,ut:'pieces',pr:42,art:{a:'M13 14c0 22 16 38 40 36 4 0 4-6 0-7C37 41 25 29 21 13c-1-4-8-3-8 1z',af:'#F2C62F',b:'M13 14c0 22 16 38 40 36 2 0 3-2 3-4C35 48 19 35 15 11c-1 0-2 1-2 3z',bf:'#CF9C12',c:'M12 7h8l1 7h-8z',cf:'#6B4B16',d:'',df:'none',e:'',ef:'none'}},
 coriander:{n:'Coriander',s:'coriander',h:'धनिया',pk:'100 g',u:100,ut:'g',pr:15,art:{a:'M29 34h2v24h-2zM33 34h2v24h-2zM25 36l2-1 3 23h-2zM38 35l2 1-4 22h-2z',af:'#5E9C3F',b:ci(20,24,9)+ci(44,24,9)+ci(32,17,10),bf:'#3F8F3C',c:ci(27,29,8)+ci(39,30,7),cf:'#58AB4B',d:ci(28,15,3)+ci(18,22,2.6)+ci(42,22,3),df:'#7CC76A',e:'M24 45h16v4H24z',ef:'#D9702B'}},
 rice:{n:'Basmati rice',s:'rice',h:'चावल',pk:'1 kg',u:1,ut:'kg',pr:129,art:bag('#2C8A83','#1D645F','#FFFFFF','#D9D3C2')},
 oil:{n:'Sunflower oil',s:'oil',h:'तेल',pk:'1 L',u:1,ut:'L',pr:149,art:bottle('#F4C542','#D49A1B','#C5392B','#FFFFFF')},
 tea:{n:'Tea',s:'tea',h:'चाय',pk:'250 g',u:250,ut:'g',pr:140,art:box('#B5362C','#852219','#D9594E')},
 biscuit:{n:'Biscuits',s:'biscuits',h:'बिस्कुट',pk:'200 g',u:200,ut:'g',pr:35,art:{a:'M6 22h52v22H6z',af:'#E9782B',b:'M6 38h52v6H6z',bf:'#B9540F',c:'M6 22l-3 3 3 3-3 3 3 3-3 3 3 4zM58 22l3 3-3 3 3 3-3 3 3 3-3 4z',cf:'#B9540F',d:ci(32,33,13),df:'#EBC384',e:ci(28,30,1.6)+ci(36,30,1.6)+ci(32,37,1.6),ef:'#A26E2C'}},
 dish:{n:'Dishwash liquid',s:'dishwash',h:'बर्तन साबुन',pk:'500 ml',u:500,ut:'ml',pr:105,art:bottle('#59B457','#378A38','#1D3FB8','#FFFFFF')}
};
/** Words and stock of the products in shelf.ts. products.ts has them for the first 16. */
export const SHELF: Record<string, { stock: number; aliases: string[] }> = {};
for (const [id, n, s, h, u, ut, pr, stock, art, words] of shelf({ bag, box, bottle, ci })) {
  P[id] = { n, s, h, pk: `${u} ${ut === "pieces" && u === 1 ? "piece" : ut}`, u, ut, pr, art };
  SHELF[id] = { stock, aliases: words.split(", ").filter(Boolean) };
}
for (const [big, small] of Object.entries(SMALLER)) P[small].art = P[big].art;
for (const id of NON_VEG) P[id].mark = true;
/** The big pack's id for a small one. This is the id the words and the AI use. */
export const BIG: Record<string, string> = Object.fromEntries(Object.entries(SMALLER).map(([big, small]) => [small, big]));
export const bigOf = (id: string) => BIG[id] ?? id;
export const qty = (id: any, k: any) => { const p=P[id]; let v=p.u*k, u=p.ut; if(u==='g'&&v>=1000){v=v/1000;u='kg'} if(u==='ml'&&v>=1000){v=v/1000;u='L'} if(u==='pieces'&&v===1)u='piece'; return v+' '+u; };
export const rs = (v: number) => '₹'+v.toLocaleString('en-IN');
export const list = (a: string[]) => a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
export const cap = (t: string) => t.charAt(0).toUpperCase()+t.slice(1);
