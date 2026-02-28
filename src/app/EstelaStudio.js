import { useState, useRef, useEffect, useCallback } from "react";

const CANVAS_W = 630;
const CANVAS_H = 700;

const SWATCHES = [
  "#F5E6E0","#E8A598","#B8D4C8","#A8C5D8",
  "#F0D9C8","#D4C5B8","#C8D4D8","#E8D8C8",
  "#D8C8D4","#C8D8C8","#FFFFFF","#2D2A26",
];

const PATS = [
  { id:"solid",   icon:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width={17} height={17}><rect x="3" y="3" width="18" height="18" rx="3"/></svg> },
  { id:"circle",  icon:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width={17} height={17}><circle cx="12" cy="12" r="9"/></svg> },
  { id:"stripe",  icon:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width={17} height={17}><line x1="8" y1="3" x2="8" y2="21"/><line x1="12" y1="3" x2="12" y2="21"/><line x1="16" y1="3" x2="16" y2="21"/></svg> },
  { id:"layered", icon:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width={17} height={17}><polygon points="12,2 22,8.5 12,15 2,8.5"/><polyline points="2,12 12,18.5 22,12"/><polyline points="2,15.5 12,22 22,15.5"/></svg> },
];

/* ── DRAWING ── */
function drawBg(ctx, W, H, type, bgCol, patCol, scale, rotation) {
  ctx.save();
  ctx.translate(W/2, H/2);
  ctx.rotate(rotation * Math.PI / 180);
  ctx.translate(-W/2, -H/2);

  ctx.fillStyle = bgCol;
  ctx.fillRect(-W, -H, W*3, H*3);
  const sc = scale / 100;
  if (type !== "solid") {
    if (type === "circle") {
      const step = Math.round(28 * sc), r = Math.round(9 * sc);
      ctx.fillStyle = patCol; ctx.globalAlpha = 0.85;
      for (let y = -H; y < H*2; y += step)
        for (let x = -W; x < W*2; x += step) {
          ctx.beginPath(); ctx.arc(x+step/2, y+step/2, r, 0, Math.PI*2); ctx.fill();
        }
      ctx.globalAlpha = 1;
    }
    if (type === "stripe") {
      const stripeW = Math.round(22*sc), gap = Math.round(18*sc), period = stripeW+gap;
      ctx.fillStyle = patCol; ctx.globalAlpha = 0.9;
      for (let x = -W*2; x < W*2; x += period) ctx.fillRect(x, -H, stripeW, H*3);
      ctx.globalAlpha = 1;
    }
    if (type === "layered") {
      const cell = Math.round(38*sc);
      ctx.strokeStyle = patCol; ctx.lineWidth = 1.4; ctx.globalAlpha = 0.28;
      for (let d = -H*2; d < W*2+H*2; d += cell) {
        ctx.beginPath(); ctx.moveTo(d,-H); ctx.lineTo(d+H*2,H*2); ctx.stroke();
      }
      for (let d = -W*2; d < W*2+H*2; d += cell) {
        ctx.beginPath(); ctx.moveTo(d,-H); ctx.lineTo(d-H*2,H*2); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}

/* ── Seeded pseudo-random ── */
function seededRand(seed) {
  let s = seed;
  return () => { s = (s * 1664525 + 1013904223) & 0xffffffff; return (s >>> 0) / 0xffffffff; };
}

/* ── Color extraction ── */
function extractColors(desc) {
  const d = desc.toLowerCase();
  const colorMap = {
    rose:"#D4768A",gül:"#D4768A",pink:"#E898A8",pembe:"#E898A8",
    red:"#C85858",kırmızı:"#C85858",coral:"#E07868",mercan:"#E07868",
    orange:"#E09060",turuncu:"#E09060",peach:"#F0B898",şeftali:"#F0B898",
    gold:"#C8A050",altın:"#C8A050",yellow:"#D8C060",sarı:"#D8C060",
    sage:"#7BA888",sage:"#7BA888",green:"#4A9660",yeşil:"#4A9660",
    teal:"#3E9898",mint:"#6AC8A0",sky:"#5EA8C8",
    blue:"#4070B8",mavi:"#4070B8",navy:"#2A4060",lacivert:"#2A4060",
    indigo:"#5060A0",lavender:"#A888C8",lavanta:"#A888C8",
    purple:"#7850A0",mor:"#7850A0",lilac:"#B080C0",leylak:"#B080C0",
    cream:"#E8D8A8",krem:"#E8D8A8",beige:"#C8B880",bej:"#C8B880",
    ivory:"#EEE0C0",white:"#F0F0F0",beyaz:"#F0F0F0",
    gray:"#909090",gri:"#909090",black:"#282420",siyah:"#282420",
    brown:"#8B6040",kahve:"#8B6040",burgundy:"#7A2840",bordo:"#7A2840",
  };
  const colors = [];
  for (const [w,c] of Object.entries(colorMap))
    if (d.includes(w) && !colors.includes(c)) colors.push(c);
  if (colors.length === 0) colors.push("#C87B6A","#B0D0C0","#E8C8A8");
  if (colors.length === 1) colors.push(colors[0],"#F0E8E0");
  return colors;
}

/* ── Motif drawers ── */
function drawRose(ctx, r, colors, rng) {
  // Full detailed rose with layered petals
  const petals = 5;
  const layers = 3;
  for (let layer = layers; layer >= 0; layer--) {
    const lr = r * (0.4 + layer * 0.18);
    const col = colors[layer % colors.length];
    const rotOff = (layer * Math.PI) / petals;
    ctx.globalAlpha = 0.55 + layer * 0.12;
    for (let p = 0; p < petals; p++) {
      const a = (p / petals) * Math.PI * 2 + rotOff;
      const px = Math.cos(a) * lr * 0.55;
      const py = Math.sin(a) * lr * 0.55;
      ctx.beginPath();
      ctx.ellipse(px, py, lr * 0.52, lr * 0.32, a, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
    }
  }
  // center
  ctx.globalAlpha = 0.9;
  const cg = ctx.createRadialGradient(0, -r*0.08, 0, 0, 0, r*0.22);
  cg.addColorStop(0, "#FFE8E0"); cg.addColorStop(1, colors[0]);
  ctx.beginPath(); ctx.arc(0, 0, r * 0.22, 0, Math.PI*2);
  ctx.fillStyle = cg; ctx.fill();
  // stamens
  ctx.globalAlpha = 0.7;
  for (let i = 0; i < 8; i++) {
    const a = (i/8)*Math.PI*2;
    ctx.beginPath();
    ctx.arc(Math.cos(a)*r*0.12, Math.sin(a)*r*0.12, r*0.025, 0, Math.PI*2);
    ctx.fillStyle = "#D4A050"; ctx.fill();
  }
}

function drawFlower(ctx, r, colors, rng) {
  // Simple open flower
  const petals = 5 + Math.floor(rng()*3);
  for (let p = 0; p < petals; p++) {
    const a = (p/petals)*Math.PI*2 - Math.PI/2;
    const col = colors[p % colors.length];
    ctx.save();
    ctx.rotate(a);
    const pg = ctx.createLinearGradient(0, 0, 0, -r*0.85);
    pg.addColorStop(0, col); pg.addColorStop(1, colors[(Math.floor(colors.length/2))] || col);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-r*0.28, -r*0.3, -r*0.22, -r*0.8, 0, -r*0.88);
    ctx.bezierCurveTo( r*0.22, -r*0.8,  r*0.28, -r*0.3, 0, 0);
    ctx.fillStyle = pg; ctx.globalAlpha = 0.82; ctx.fill();
    ctx.restore();
  }
  // center circle
  const cg = ctx.createRadialGradient(-r*0.05,-r*0.05,0,0,0,r*0.24);
  cg.addColorStop(0,"#FFF8E0"); cg.addColorStop(1,"#E8C050");
  ctx.beginPath(); ctx.arc(0,0,r*0.24,0,Math.PI*2);
  ctx.fillStyle=cg; ctx.globalAlpha=1; ctx.fill();
}

function drawLeaf(ctx, r, colors, rng) {
  const col = colors[0];
  // main leaf
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.bezierCurveTo(r*0.6, -r*0.5, r*0.6, r*0.5, 0, r);
  ctx.bezierCurveTo(-r*0.6, r*0.5, -r*0.6, -r*0.5, 0, -r);
  const lg = ctx.createLinearGradient(0,-r,0,r);
  lg.addColorStop(0, col); lg.addColorStop(0.5, colors[1]||col); lg.addColorStop(1, col);
  ctx.fillStyle = lg; ctx.globalAlpha = 0.8; ctx.fill();
  // vein
  ctx.beginPath(); ctx.moveTo(0,-r*0.9); ctx.lineTo(0,r*0.9);
  ctx.strokeStyle="rgba(255,255,255,0.4)"; ctx.lineWidth=r*0.05; ctx.stroke();
  for(let i=1;i<=3;i++){
    const y=-r*0.5+i*r*0.35;
    ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(r*0.38,y-r*0.1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(-r*0.38,y-r*0.1); ctx.stroke();
  }
}

function drawDiamond(ctx, r, colors, rng) {
  // Layered diamond
  for (let l = 0; l < 3; l++) {
    const lr = r * (1 - l*0.25);
    const col = colors[l % colors.length];
    ctx.beginPath();
    ctx.moveTo(0,-lr); ctx.lineTo(lr*0.7,0); ctx.lineTo(0,lr); ctx.lineTo(-lr*0.7,0);
    ctx.closePath();
    ctx.fillStyle = col; ctx.globalAlpha = 0.6 + l*0.12; ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.3)"; ctx.lineWidth = 1; ctx.stroke();
  }
}

function drawHexagon(ctx, r, colors, rng) {
  for (let l = 0; l < 2; l++) {
    const lr = r * (1 - l*0.3);
    ctx.beginPath();
    for (let s = 0; s < 6; s++) {
      const a = (s/6)*Math.PI*2 - Math.PI/6;
      s===0 ? ctx.moveTo(Math.cos(a)*lr,Math.sin(a)*lr)
            : ctx.lineTo(Math.cos(a)*lr,Math.sin(a)*lr);
    }
    ctx.closePath();
    ctx.fillStyle = colors[l%colors.length]; ctx.globalAlpha = 0.65+l*0.15; ctx.fill();
    if(l===0){ctx.strokeStyle="rgba(255,255,255,0.25)";ctx.lineWidth=1.5;ctx.stroke();}
  }
}

function drawStar(ctx, r, colors, rng) {
  const pts = 5 + Math.floor(rng()*3);
  ctx.beginPath();
  for (let i = 0; i < pts*2; i++) {
    const a = (i/pts/2)*Math.PI*2 - Math.PI/2;
    const lr = i%2===0 ? r : r*0.42;
    i===0 ? ctx.moveTo(Math.cos(a)*lr,Math.sin(a)*lr)
           : ctx.lineTo(Math.cos(a)*lr,Math.sin(a)*lr);
  }
  ctx.closePath();
  const sg = ctx.createRadialGradient(0,-r*0.2,0,0,0,r);
  sg.addColorStop(0,"rgba(255,255,255,0.6)"); sg.addColorStop(1,colors[0]);
  ctx.fillStyle = sg; ctx.globalAlpha = 0.85; ctx.fill();
  ctx.strokeStyle="rgba(255,255,255,0.35)";ctx.lineWidth=1;ctx.stroke();
}

function drawPaisley(ctx, r, colors, rng) {
  ctx.beginPath();
  ctx.moveTo(0, -r*0.8);
  ctx.bezierCurveTo(r*0.6,-r*0.8, r*0.9,0, r*0.3,r*0.5);
  ctx.bezierCurveTo(0,r*0.9, -r*0.5,r*0.7, -r*0.4,r*0.2);
  ctx.bezierCurveTo(-r*0.6,-r*0.2, -r*0.3,-r*0.9, 0,-r*0.8);
  const pg = ctx.createLinearGradient(0,-r,0,r);
  pg.addColorStop(0,colors[0]); pg.addColorStop(1,colors[1]||colors[0]);
  ctx.fillStyle = pg; ctx.globalAlpha = 0.78; ctx.fill();
  // inner curl
  ctx.beginPath();
  ctx.arc(0, r*0.15, r*0.2, 0, Math.PI*2);
  ctx.fillStyle = colors[1]||"rgba(255,255,255,0.4)"; ctx.globalAlpha=0.5; ctx.fill();
}

function drawButterfly(ctx, r, colors, rng) {
  // top wings
  for(let side of [-1,1]){
    ctx.save(); ctx.scale(side,1);
    ctx.beginPath();
    ctx.moveTo(0,0);
    ctx.bezierCurveTo(r*0.2,-r*0.8, r*0.9,-r*0.9, r*0.85,-r*0.3);
    ctx.bezierCurveTo(r*0.8, r*0.1, r*0.3, r*0.2, 0, 0);
    ctx.fillStyle=colors[0]; ctx.globalAlpha=0.75; ctx.fill();
    // lower wing
    ctx.beginPath();
    ctx.moveTo(0,0);
    ctx.bezierCurveTo(r*0.3,r*0.1, r*0.7,r*0.5, r*0.5,r*0.8);
    ctx.bezierCurveTo(r*0.2,r*0.95, 0,r*0.6, 0,0);
    ctx.fillStyle=colors[1]||colors[0]; ctx.globalAlpha=0.65; ctx.fill();
    ctx.restore();
  }
  // body
  ctx.beginPath(); ctx.ellipse(0,0,r*0.07,r*0.5,0,0,Math.PI*2);
  ctx.fillStyle="#2C2420"; ctx.globalAlpha=0.8; ctx.fill();
}

function drawWave(ctx, r, colors, rng) {
  for(let l=0;l<4;l++){
    const y = -r*0.6 + l*r*0.4;
    ctx.beginPath();
    ctx.moveTo(-r,y);
    for(let x=-r;x<=r;x+=r*0.1){
      ctx.lineTo(x, y + Math.sin((x/r)*Math.PI*2)*r*0.15);
    }
    ctx.strokeStyle=colors[l%colors.length];
    ctx.lineWidth=r*0.12; ctx.globalAlpha=0.55+l*0.05; ctx.stroke();
  }
}

function drawAI(ctx, W, H, desc, dScale, rotation) {
  if (!desc) return;
  const sc = dScale / 100;
  const d  = desc.toLowerCase();
  const colors = extractColors(desc);
  const rng = seededRand(desc.length * 1337 + desc.charCodeAt(0) * 31);

  /* ── Detect motif type ── */
  const isRose       = /rose|gül|rosa|roos/.test(d);
  const isFloral     = /floral|flower|çiçek|blossom|petal|bloom|daisy|tulip|lale|papatya/.test(d);
  const isLeaf       = /leaf|leaves|yaprak|botanical|fern|vine|ivy/.test(d);
  const isDiamond    = /diamond|elmas|rhombus/.test(d);
  const isHex        = /hexagon|altıgen|honeycomb|petek/.test(d);
  const isStar       = /star|yıldız|starburst/.test(d);
  const isPaisley    = /paisley|şal|cashmere|damask/.test(d);
  const isButterfly  = /butterfly|kelebek/.test(d);
  const isWave       = /wave|dalga|ocean|sea|deniz|water|su/.test(d);
  const isGeo        = /geometric|geometrik|triangle|üçgen|square|kare|polygon/.test(d);
  const isVintage    = /vintage|retro|antique|antika|victorian|baroque/.test(d);
  const isAbstract   = /abstract|soyut|modern|minimal/.test(d);

  /* ── Choose motif drawer ── */
  let drawMotif;
  if      (isRose)      drawMotif = drawRose;
  else if (isButterfly) drawMotif = drawButterfly;
  else if (isWave)      drawMotif = drawWave;
  else if (isPaisley)   drawMotif = drawPaisley;
  else if (isLeaf)      drawMotif = drawLeaf;
  else if (isDiamond)   drawMotif = drawDiamond;
  else if (isHex)       drawMotif = drawHexagon;
  else if (isStar)      drawMotif = drawStar;
  else if (isGeo)       drawMotif = drawDiamond;
  else if (isFloral)    drawMotif = drawFlower;
  else                  drawMotif = drawFlower; // default

  /* ── Layout: scattered or grid ── */
  const isGrid = /grid|kafes|repeat|tekrar|pattern|tiled|allover/.test(d) || isGeo || isHex;

  ctx.save();
  ctx.translate(W/2, H/2);
  ctx.rotate(rotation * Math.PI / 180);
  ctx.translate(-W/2, -H/2);

  const baseSize = Math.min(W, H) * 0.085 * sc;

  if (isGrid) {
    /* Grid / tile layout */
    const cols = Math.ceil(W / (baseSize * 2.8));
    const rows = Math.ceil(H / (baseSize * 2.8));
    const stepX = W / cols;
    const stepY = H / rows;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const x = stepX * col + stepX/2;
        const y = stepY * row + stepY/2;
        const jx = (rng()-0.5) * stepX * 0.18;
        const jy = (rng()-0.5) * stepY * 0.18;
        const sz = baseSize * (0.8 + rng()*0.4);
        const rot = isHex||isDiamond ? 0 : (rng()-0.5)*20;
        const colIdx = (row+col)%colors.length;
        const rowColors = [colors[colIdx], colors[(colIdx+1)%colors.length], colors[(colIdx+2)%colors.length]];
        ctx.save();
        ctx.translate(x+jx, y+jy);
        ctx.rotate(rot * Math.PI/180);
        ctx.globalAlpha = 0.75 + rng()*0.2;
        drawMotif(ctx, sz, rowColors, rng);
        ctx.restore();
      }
    }
  } else {
    /* Scattered layout — large + small motifs */
    const bigCount  = Math.floor(18 + rng()*12);
    const smCount   = Math.floor(30 + rng()*20);

    /* Big motifs */
    for (let i = 0; i < bigCount; i++) {
      const x   = rng() * W;
      const y   = rng() * H;
      const sz  = baseSize * (0.9 + rng()*0.8);
      const rot = (rng()-0.5) * (isVintage ? 30 : 60);
      const colIdx = Math.floor(rng()*colors.length);
      const mc = [colors[colIdx], colors[(colIdx+1)%colors.length], colors[(colIdx+2)%colors.length]];
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot * Math.PI/180);
      ctx.globalAlpha = 0.65 + rng()*0.25;
      drawMotif(ctx, sz, mc, rng);
      ctx.restore();
    }

    /* Secondary motif (leaf/dot accents) */
    const secondDrawer = isLeaf ? drawRose : drawLeaf;
    for (let i = 0; i < Math.floor(smCount*0.4); i++) {
      const x  = rng() * W;
      const y  = rng() * H;
      const sz = baseSize * (0.3 + rng()*0.4);
      const rot = rng() * 360;
      const mc = [colors[(Math.floor(rng()*colors.length)+1)%colors.length]];
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot * Math.PI/180);
      ctx.globalAlpha = 0.35 + rng()*0.25;
      secondDrawer(ctx, sz, mc, rng);
      ctx.restore();
    }

    /* Tiny accent dots */
    for (let i = 0; i < smCount; i++) {
      const x = rng() * W;
      const y = rng() * H;
      const r = (1.5 + rng()*4) * sc;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI*2);
      ctx.fillStyle = colors[Math.floor(rng()*colors.length)];
      ctx.globalAlpha = 0.15 + rng()*0.2;
      ctx.fill();
    }
  }

  /* ── Vintage overlay: subtle texture ── */
  if (isVintage) {
    ctx.globalAlpha = 0.04;
    for (let i = 0; i < 800; i++) {
      const x = rng()*W, y = rng()*H;
      ctx.beginPath(); ctx.arc(x, y, rng()*1.5, 0, Math.PI*2);
      ctx.fillStyle = "#8B6040"; ctx.fill();
    }
  }

  ctx.restore();
}

function drawGrid(ctx, W, H) {
  const step = 50;
  ctx.save();
  ctx.strokeStyle = "rgba(100,120,180,0.25)";
  ctx.lineWidth = 0.8;
  ctx.setLineDash([4, 4]);
  for (let x = 0; x <= W; x += step) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  for (let y = 0; y <= H; y += step) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.restore();
}

/* ── STYLES ── */
const CSS = `
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
html,body{height:100%;overflow:hidden;}
:root{
  --s:#E8896A; --sdk:#D97858;
  --bg:#EAE5DE; --panel:#FFF;
  --bdr:rgba(0,0,0,0.07); --ink:#2C2420; --mu:#9A8E88;
  --track:#E0D8D0; --rp:18px; --r:10px;
}
::-webkit-scrollbar{width:3px;}
::-webkit-scrollbar-thumb{background:#D8D0C8;border-radius:2px;}
@keyframes spin{to{transform:rotate(360deg);}}
@keyframes tileIn{from{opacity:0;transform:scale(0.97)}to{opacity:1;transform:scale(1)}}

#root2{display:flex;width:100vw;height:100vh;background:var(--bg);font-family:'DM Sans',system-ui,sans-serif;overflow:hidden;}

#sb{width:380px;min-width:380px;height:100vh;padding:18px 13px;display:flex;flex-direction:column;}
#card{flex:1;background:var(--panel);border-radius:var(--rp);box-shadow:0 4px 28px rgba(0,0,0,0.09),0 1px 4px rgba(0,0,0,0.05);display:flex;flex-direction:column;overflow:hidden;min-height:0;}

.brand{padding:20px 22px 15px;border-bottom:1px solid var(--bdr);flex-shrink:0;text-align:center;}
.brand h1{font-family:'Playfair Display',serif;font-size:25px;font-weight:500;color:var(--ink);letter-spacing:-0.01em;line-height:1;}
.brand p{font-size:11px;color:var(--mu);margin-top:5px;letter-spacing:0.04em;}

.ctrl{flex:1;overflow-y:auto;overflow-x:hidden;padding:14px 17px 0;display:flex;flex-direction:column;gap:12px;}

.sl{display:flex;align-items:center;gap:6px;font-size:11px;font-weight:500;color:var(--mu);margin-bottom:7px;}
.sl svg{width:13px;height:13px;flex-shrink:0;}

.pb{background:#FAF7F4;border:1.5px solid rgba(0,0,0,0.08);border-radius:var(--r);padding:9px 11px;transition:border-color .2s;}
.pb:focus-within{border-color:var(--s);background:#fff;}
.pb textarea{width:100%;background:transparent;border:none;outline:none;font-family:'DM Sans',sans-serif;font-size:12.5px;color:var(--ink);line-height:1.55;resize:none;}
.pb textarea::placeholder{color:#C0B8B0;}

.gbtn{all:unset;width:100%;background:linear-gradient(135deg,var(--s),#D4956A);color:#fff;border-radius:var(--r);padding:11px 0;display:flex;align-items:center;justify-content:center;gap:7px;font-family:'DM Sans',sans-serif;font-size:13.5px;font-weight:500;cursor:pointer;transition:all .2s;box-shadow:0 3px 14px rgba(232,137,106,.3);}
.gbtn:hover:not(:disabled){transform:translateY(-1px);box-shadow:0 6px 20px rgba(232,137,106,.4);}
.gbtn:disabled{opacity:.55;cursor:not-allowed;}

.dv{height:1px;background:var(--bdr);}

.pbtns{display:flex;gap:7px;}
.pbt{all:unset;flex:1;height:40px;display:flex;align-items:center;justify-content:center;border-radius:9px;border:1.5px solid rgba(0,0,0,0.09);background:#FAF7F4;cursor:pointer;transition:all .18s;color:var(--mu);}
.pbt:hover{background:#EEE9E4;}
.pbt.on{background:var(--s);border-color:var(--s);color:#fff;box-shadow:0 3px 10px rgba(232,137,106,.3);}

.cg{display:grid;grid-template-columns:repeat(6,1fr);gap:5px;margin-bottom:8px;}
.sw{width:100%;aspect-ratio:1;border-radius:7px;cursor:pointer;border:2px solid transparent;transition:all .14s;}
.sw:hover{transform:scale(1.1);}
.sw.on{border-color:var(--ink);box-shadow:0 0 0 2px #fff inset;}

.ccr{display:flex;align-items:center;gap:7px;font-size:12px;color:var(--mu);}
.csw{width:22px;height:22px;border-radius:5px;border:1.5px solid rgba(0,0,0,0.1);cursor:pointer;flex-shrink:0;}
.csw:hover{transform:scale(1.08);}
.hx{font-size:11.5px;font-family:monospace;color:var(--ink);letter-spacing:.03em;}

.ss{display:flex;flex-direction:column;gap:4px;}
.zr{display:flex;align-items:center;gap:7px;}
.zb{all:unset;width:25px;height:25px;display:flex;align-items:center;justify-content:center;border-radius:7px;cursor:pointer;color:var(--mu);transition:background .14s;flex-shrink:0;}
.zb svg{width:15px;height:15px;}
.zb:hover{background:rgba(0,0,0,0.06);}
input[type=range]{-webkit-appearance:none;flex:1;height:4px;border-radius:2px;outline:none;cursor:pointer;}
input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:16px;border-radius:50%;background:#fff;border:2px solid var(--s);box-shadow:0 1px 4px rgba(0,0,0,.18);cursor:pointer;transition:transform .14s;}
input[type=range]::-webkit-slider-thumb:hover{transform:scale(1.15);}
.sv{text-align:center;font-size:11.5px;color:var(--mu);}

/* ── CANVAS TOOLS BAR ── */
.tools{display:flex;gap:6px;align-items:center;}
.tbtn{all:unset;height:34px;padding:0 11px;display:flex;align-items:center;gap:5px;border-radius:8px;border:1.5px solid rgba(0,0,0,0.09);background:#FAF7F4;cursor:pointer;font-family:'DM Sans',sans-serif;font-size:11.5px;color:var(--mu);transition:all .18s;white-space:nowrap;}
.tbtn svg{width:13px;height:13px;flex-shrink:0;}
.tbtn:hover{background:#EEE9E4;color:var(--ink);}
.tbtn.on{background:var(--s);border-color:var(--s);color:#fff;}
.tbtn:disabled{opacity:.4;cursor:not-allowed;}
.tsep{width:1px;height:22px;background:var(--bdr);flex-shrink:0;}

.ci{padding:10px 17px 14px;font-size:11.5px;color:var(--mu);line-height:1.8;text-align:center;border-top:1px solid var(--bdr);flex-shrink:0;}

/* canvas area */
#ca{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;position:relative;overflow:hidden;gap:16px;}
#ca::before{content:'';position:absolute;inset:0;background-image:radial-gradient(circle,rgba(0,0,0,0.048) 1px,transparent 1px);background-size:26px 26px;pointer-events:none;}

/* top toolbar floating */
#toolbar{position:absolute;top:20px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:6px;background:rgba(255,255,255,0.92);backdrop-filter:blur(12px);border:1.5px solid rgba(0,0,0,0.08);border-radius:12px;padding:6px 10px;box-shadow:0 4px 16px rgba(0,0,0,0.08);z-index:10;}

#cw{position:relative;transform-origin:center center;transition:transform .28s ease;flex-shrink:0;}
canvas{display:block;border-radius:5px;box-shadow:0 16px 56px rgba(0,0,0,0.13),0 3px 14px rgba(0,0,0,0.07);}

.cl{position:absolute;font-family:'DM Sans',sans-serif;font-size:10.5px;color:#B8B0A8;letter-spacing:.05em;pointer-events:none;white-space:nowrap;}
.ct{top:-19px;left:50%;transform:translateX(-50%);}
.cbm{bottom:-19px;left:50%;transform:translateX(-50%);}
.clf{left:-40px;top:50%;transform:translateY(-50%) rotate(-90deg);}
.crr{right:-54px;top:50%;transform:translateY(-50%);display:flex;flex-direction:column;align-items:center;gap:3px;}
.crr .v{writing-mode:vertical-rl;transform:rotate(180deg);}
.crr .s{font-size:9px;opacity:.4;writing-mode:vertical-rl;transform:rotate(180deg);}

#lov{position:absolute;inset:0;background:rgba(250,247,244,.88);backdrop-filter:blur(4px);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;border-radius:5px;pointer-events:none;opacity:0;transition:opacity .25s;}
#lov.on{opacity:1;pointer-events:all;}
.sp{width:32px;height:32px;border:3px solid rgba(232,137,106,.2);border-top-color:var(--s);border-radius:50%;animation:spin .75s linear infinite;}
.lt{font-family:'Playfair Display',serif;font-size:13px;color:var(--s);letter-spacing:.06em;}

#dln{all:unset;display:flex;align-items:center;gap:8px;background:rgba(255,255,255,0.93);backdrop-filter:blur(12px);border:1.5px solid rgba(0,0,0,0.09);color:var(--ink);padding:10px 22px;border-radius:12px;font-family:'DM Sans',sans-serif;font-size:13px;font-weight:500;cursor:pointer;transition:all .2s;box-shadow:0 3px 14px rgba(0,0,0,0.08);flex-shrink:0;z-index:2;}
#dln svg{width:14px;height:14px;}
#dln:hover{background:#fff;transform:translateY(-2px);box-shadow:0 8px 24px rgba(0,0,0,0.12);}

/* tile preview modal */
#tile-modal{position:fixed;inset:0;background:rgba(0,0,0,0.5);backdrop-filter:blur(6px);display:flex;align-items:center;justify-content:center;z-index:100;padding:30px;}
#tile-inner{background:#fff;border-radius:18px;padding:24px;max-width:90vw;max-height:90vh;display:flex;flex-direction:column;gap:16px;animation:tileIn .25s ease;}
#tile-inner h2{font-family:'Playfair Display',serif;font-size:20px;color:var(--ink);text-align:center;}
#tile-inner p{font-size:12px;color:var(--mu);text-align:center;}
.tile-canvas-wrap{overflow:auto;border-radius:10px;border:1px solid var(--bdr);}
.tile-close{all:unset;align-self:center;padding:10px 28px;background:var(--s);color:#fff;border-radius:10px;font-family:'DM Sans',sans-serif;font-size:13px;font-weight:500;cursor:pointer;transition:all .2s;}
.tile-close:hover{background:var(--sdk);transform:translateY(-1px);}
`;

export default function EstelaStudio() {
  const [prompt,setPrompt]       = useState("");
  const [loading,setLoading]     = useState(false);
  const [bgPat,setBgPat]         = useState("solid");
  const [bgCol,setBgCol]         = useState("#F5D5C8");
  const [bgHex,setBgHex]         = useState("#F5D5C8");
  const [patCol,setPatCol]       = useState("#FFFFFF");
  const [patHex,setPatHex]       = useState("#FFFFFF");
  const [patScale,setPatScale]   = useState(90);
  const [dScale,setDScale]       = useState(100);
  const [zoom,setZoom]           = useState(75);
  const [hasDesign,setHasDesign] = useState(false);
  const [curPrompt,setCurPrompt] = useState("");

  // New tool states
  const [showGrid,setShowGrid]   = useState(false);
  const [rotation,setRotation]   = useState(0);
  const [showTile,setShowTile]   = useState(false);
  const [history,setHistory]     = useState([]);   // undo stack
  const [future,setFuture]       = useState([]);   // redo stack

  const canvasRef  = useRef(null);
  const tileRef    = useRef(null);
  const ovRef      = useRef(null);
  const bgInRef    = useRef(null);
  const ptInRef    = useRef(null);

  const showPat = bgPat !== "solid";

  /* ── Save state snapshot for undo ── */
  const snapshot = useCallback(() => {
    const state = { bgPat, bgCol, patCol, patScale, dScale, rotation, curPrompt, hasDesign };
    setHistory(h => [...h.slice(-19), state]);
    setFuture([]);
  }, [bgPat, bgCol, patCol, patScale, dScale, rotation, curPrompt, hasDesign]);

  /* ── Undo ── */
  const undo = useCallback(() => {
    setHistory(h => {
      if (h.length === 0) return h;
      const prev = h[h.length - 1];
      const rest = h.slice(0, -1);
      setFuture(f => [{ bgPat, bgCol, patCol, patScale, dScale, rotation, curPrompt, hasDesign }, ...f]);
      setBgPat(prev.bgPat); setBgCol(prev.bgCol); setBgHex(prev.bgCol);
      setPatCol(prev.patCol); setPatHex(prev.patCol);
      setPatScale(prev.patScale); setDScale(prev.dScale);
      setRotation(prev.rotation); setCurPrompt(prev.curPrompt);
      setHasDesign(prev.hasDesign);
      return rest;
    });
  }, [bgPat, bgCol, patCol, patScale, dScale, rotation, curPrompt, hasDesign]);

  /* ── Redo ── */
  const redo = useCallback(() => {
    setFuture(f => {
      if (f.length === 0) return f;
      const next = f[0];
      const rest = f.slice(1);
      setHistory(h => [...h, { bgPat, bgCol, patCol, patScale, dScale, rotation, curPrompt, hasDesign }]);
      setBgPat(next.bgPat); setBgCol(next.bgCol); setBgHex(next.bgCol);
      setPatCol(next.patCol); setPatHex(next.patCol);
      setPatScale(next.patScale); setDScale(next.dScale);
      setRotation(next.rotation); setCurPrompt(next.curPrompt);
      setHasDesign(next.hasDesign);
      return rest;
    });
  }, [bgPat, bgCol, patCol, patScale, dScale, rotation, curPrompt, hasDesign]);

  /* ── Keyboard shortcuts ── */
  useEffect(() => {
    const handler = (e) => {
      if (e.key === "z" && (e.metaKey || e.ctrlKey) && !e.shiftKey) { e.preventDefault(); undo(); }
      if ((e.key === "y" && (e.metaKey || e.ctrlKey)) || (e.key === "z" && (e.metaKey || e.ctrlKey) && e.shiftKey)) { e.preventDefault(); redo(); }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [undo, redo]);

  /* ── Rotate 90° ── */
  const rotate90 = () => {
    snapshot();
    setRotation(r => (r + 90) % 360);
  };

  /* ── Main redraw ── */
  const redraw = useCallback(() => {
    const c = canvasRef.current; if (!c) return;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
    drawBg(ctx, CANVAS_W, CANVAS_H, bgPat, bgCol, patCol, patScale, rotation);
    if (hasDesign && curPrompt) drawAI(ctx, CANVAS_W, CANVAS_H, curPrompt, dScale, rotation);
    if (showGrid) drawGrid(ctx, CANVAS_W, CANVAS_H);
  }, [bgPat, bgCol, patCol, patScale, dScale, hasDesign, curPrompt, showGrid, rotation]);

  useEffect(() => { redraw(); }, [redraw]);

  /* ── Tile preview: draw 3×3 tiled version ── */
  useEffect(() => {
    if (!showTile || !tileRef.current || !canvasRef.current) return;
    const src = canvasRef.current;
    const tc = tileRef.current;
    const TILE = 3;
    tc.width  = src.width  * TILE;
    tc.height = src.height * TILE;
    const ctx = tc.getContext("2d");
    for (let row = 0; row < TILE; row++)
      for (let col = 0; col < TILE; col++)
        ctx.drawImage(src, col * src.width, row * src.height);
  }, [showTile, bgPat, bgCol, patCol, patScale, dScale, hasDesign, curPrompt, rotation]);

  const zp  = ((zoom-25)/(200-25))*100;
  const psp = ((patScale-50)/(300-50))*100;
  const dsp = ((dScale-10)/(200-10))*100;

  const generate = async () => {
    if (!prompt.trim() || loading) return;
    snapshot();
    const msg = prompt.trim(); setPrompt(""); setLoading(true);
    if (ovRef.current) ovRef.current.classList.add("on");
    try {
      await fetch("/api/generate", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({prompt:msg}) });
      setCurPrompt(msg); setHasDesign(true);
    } catch(e) { console.error(e); }
    if (ovRef.current) ovRef.current.classList.remove("on");
    setLoading(false);
  };

  const download = () => {
    const c = canvasRef.current; if (!c) return;
    const a = document.createElement("a"); a.href = c.toDataURL("image/png"); a.download = "estela-design.png"; a.click();
  };

  const adj = (d) => setZoom(z => Math.min(200, Math.max(25, z+d)));

  /* ── helper: snapshot on meaningful changes ── */
  const set = (setter) => (val) => { snapshot(); setter(val); };

  return (<>
    <style>{CSS}</style>
    <div id="root2">

      {/* ── SIDEBAR ── */}
      <div id="sb">
        <div id="card">
          <div className="brand">
            <h1>Estela</h1>
            <p>AI Fabric Design Studio</p>
          </div>

          <div className="ctrl">
            {/* Prompt */}
            <div>
              <div className="sl">
                <svg viewBox="0 0 24 24" fill="none" stroke="#E8896A" strokeWidth="1.8"><path d="M12 2L13.5 8.5L20 10L13.5 11.5L12 18L10.5 11.5L4 10L10.5 8.5Z"/></svg>
                AI Design Prompt
              </div>
              <div className="pb">
                <textarea rows={4} value={prompt}
                  onChange={e=>setPrompt(e.target.value)}
                  onKeyDown={e=>{ if(e.key==="Enter"&&(e.metaKey||e.ctrlKey)) generate(); }}
                  placeholder="Describe your fabric pattern... e.g., 'Elegant floral motifs with roses and leaves in a vintage style'"
                />
              </div>
            </div>

            <button className="gbtn" onClick={generate} disabled={loading||!prompt.trim()}>
              {loading
                ? <><div style={{width:13,height:13,border:"2px solid rgba(255,255,255,.35)",borderTopColor:"#fff",borderRadius:"50%",animation:"spin .7s linear infinite"}}/>Weaving Design…</>
                : <><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width={14} height={14}><path d="M12 2L13.5 8.5L20 10L13.5 11.5L12 18L10.5 11.5L4 10L10.5 8.5Z"/></svg>Generate Pattern</>
              }
            </button>

            <div className="dv"/>

            {/* Canvas Tools */}
            <div>
              <div className="sl">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>
                Canvas Araçları
              </div>
              <div className="tools">
                {/* Undo */}
                <button className="tbtn" onClick={undo} disabled={history.length===0} title="Geri Al (Ctrl+Z)">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 00-9-9 9 9 0 00-6 2.3L3 13"/></svg>
                </button>
                {/* Redo */}
                <button className="tbtn" onClick={redo} disabled={future.length===0} title="İleri Al (Ctrl+Y)">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 7v6h-6"/><path d="M3 17a9 9 0 019-9 9 9 0 016 2.3L21 13"/></svg>
                </button>

                <div className="tsep"/>

                {/* Rotate */}
                <button className="tbtn" onClick={rotate90} title="90° Döndür">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 2v6h-6"/><path d="M3 12a9 9 0 0115-6.7L21 8"/></svg>
                  {rotation > 0 && <span style={{fontSize:10}}>{rotation}°</span>}
                </button>

                <div className="tsep"/>

                {/* Grid */}
                <button className={`tbtn${showGrid?" on":""}`} onClick={()=>setShowGrid(g=>!g)} title="Grid Göster/Gizle">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 3h18v18H3z"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/></svg>
                  Grid
                </button>

                <div className="tsep"/>

                {/* Tile preview */}
                <button className="tbtn" onClick={()=>setShowTile(true)} title="Kumaşta Önizle">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="8" height="8"/><rect x="13" y="3" width="8" height="8"/><rect x="3" y="13" width="8" height="8"/><rect x="13" y="13" width="8" height="8"/></svg>
                </button>
              </div>
            </div>

            <div className="dv"/>

            {/* BG Pattern */}
            <div>
              <div className="sl">Background Pattern</div>
              <div className="pbtns">
                {PATS.map(p=>(
                  <button key={p.id} className={`pbt${bgPat===p.id?" on":""}`}
                    onClick={()=>{ snapshot(); setBgPat(p.id); }}>{p.icon}</button>
                ))}
              </div>
            </div>

            {/* BG Color */}
            <div>
              <div className="sl">
                <svg viewBox="0 0 24 24" fill="none" strokeWidth="1.8">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10c1.1 0 2-.9 2-2 0-.53-.21-1.01-.54-1.36-.32-.34-.51-.81-.51-1.29 0-1.1.9-2 2-2h2.34c2.58 0 4.71-2.13 4.71-4.71C22 6.22 17.52 2 12 2z" fill="none" stroke="#6DB38A"/>
                  <circle cx="6.5" cy="11.5" r="1.5" fill="#E87C6A" stroke="none"/>
                  <circle cx="9.5" cy="7.5" r="1.5" fill="#6DB38A" stroke="none"/>
                  <circle cx="14.5" cy="7.5" r="1.5" fill="#E8C46A" stroke="none"/>
                  <circle cx="17.5" cy="11.5" r="1.5" fill="#6B9EC9" stroke="none"/>
                </svg>
                Background Color
              </div>
              <div className="cg">
                {SWATCHES.map(c=>(
                  <div key={c} className={`sw${bgCol===c?" on":""}`}
                    style={{background:c,...(c==="#FFFFFF"?{border:"2px solid #E0DAD4"}:{})}}
                    onClick={()=>{ snapshot(); setBgCol(c); setBgHex(c); }}/>
                ))}
              </div>
              <div className="ccr">
                <span>Custom:</span>
                <div className="csw" style={{background:bgHex}} onClick={()=>bgInRef.current?.click()}/>
                <input ref={bgInRef} type="color" value={bgHex}
                  onChange={e=>{ setBgHex(e.target.value); setBgCol(e.target.value); }}
                  style={{position:"absolute",opacity:0,pointerEvents:"none",width:0,height:0}}/>
                <span className="hx">{bgHex.toUpperCase()}</span>
              </div>
            </div>

            {/* Pattern Color */}
            {showPat&&(
              <div>
                <div className="sl">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#ccc" strokeWidth="2" width={13} height={13}><circle cx="12" cy="12" r="10"/></svg>
                  Pattern Color
                </div>
                <div className="cg">
                  {SWATCHES.map(c=>(
                    <div key={c} className={`sw${patCol===c?" on":""}`}
                      style={{background:c,...(c==="#FFFFFF"?{border:"2px solid #E0DAD4"}:{})}}
                      onClick={()=>{ snapshot(); setPatCol(c); setPatHex(c); }}/>
                  ))}
                </div>
                <div className="ccr">
                  <span>Custom:</span>
                  <div className="csw" style={{background:patHex}} onClick={()=>ptInRef.current?.click()}/>
                  <input ref={ptInRef} type="color" value={patHex}
                    onChange={e=>{ setPatHex(e.target.value); setPatCol(e.target.value); }}
                    style={{position:"absolute",opacity:0,pointerEvents:"none",width:0,height:0}}/>
                  <span className="hx">{patHex.toUpperCase()}</span>
                </div>
              </div>
            )}

            {/* Pattern Scale */}
            {showPat&&(
              <div className="ss">
                <div className="sl">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#E88A6A" strokeWidth="2" width={13} height={13}><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>
                  Pattern Scale
                </div>
                <input type="range" min={50} max={300} value={patScale}
                  style={{background:`linear-gradient(to right,var(--s) ${psp}%,var(--track) ${psp}%)`}}
                  onChange={e=>setPatScale(Number(e.target.value))}/>
                <div className="sv">{patScale}%</div>
              </div>
            )}

            {/* Design Scale */}
            {hasDesign&&(
              <div className="ss">
                <div className="sl">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#E88A6A" strokeWidth="2" width={13} height={13}><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>
                  Design Scale
                </div>
                <input type="range" min={10} max={200} value={dScale}
                  style={{background:`linear-gradient(to right,var(--s) ${dsp}%,var(--track) ${dsp}%)`}}
                  onChange={e=>setDScale(Number(e.target.value))}/>
                <div className="sv">{dScale}%</div>
              </div>
            )}

            {/* Canvas Zoom */}
            <div className="ss">
              <div className="sl">Canvas Zoom</div>
              <div className="zr">
                <button className="zb" onClick={()=>adj(-10)}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="8" y1="11" x2="14" y2="11"/></svg>
                </button>
                <input type="range" min={25} max={200} value={zoom}
                  style={{background:`linear-gradient(to right,var(--s) ${zp}%,var(--track) ${zp}%)`}}
                  onChange={e=>setZoom(Number(e.target.value))}/>
                <button className="zb" onClick={()=>adj(10)}>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="8" y1="11" x2="14" y2="11"/><line x1="11" y1="8" x2="11" y2="14"/></svg>
                </button>
              </div>
              <div className="sv">{zoom}%</div>
            </div>

          </div>{/* /ctrl */}

          {/* Fixed bottom info */}
          <div className="ci">
            <p>Canvas: 110cm × 90cm</p>
            <p>Print-ready resolution</p>
          </div>

        </div>
      </div>

      {/* ── CANVAS AREA ── */}
      <div id="ca">
        <div id="cw" style={{transform:`scale(${zoom/100})`}}>
          <canvas ref={canvasRef} width={CANVAS_W} height={CANVAS_H}/>
          <div ref={ovRef} id="lov">
            <div className="sp"/><div className="lt">Weaving Design…</div>
          </div>
          <div className="cl ct">90 cm</div>
          <div className="cl cbm">90 cm</div>
          <div className="cl clf">110 cm</div>
          <div className="cl crr"><span className="v">110 cm</span><span className="s">www.estela.com.tr</span></div>
        </div>

        <button id="dln" onClick={download}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="7 10 12 15 17 10"/>
            <line x1="12" y1="15" x2="12" y2="3"/>
          </svg>
          Download Design
        </button>
      </div>

      {/* ── TILE PREVIEW MODAL ── */}
      {showTile&&(
        <div id="tile-modal" onClick={e=>{ if(e.target.id==="tile-modal") setShowTile(false); }}>
          <div id="tile-inner">
            <h2>Kumaş Önizleme</h2>
            <p>Desenin kumaşta tekrarlandığında nasıl görüneceği</p>
            <div className="tile-canvas-wrap">
              <canvas ref={tileRef} style={{display:"block",maxWidth:"70vw",maxHeight:"60vh",objectFit:"contain"}}/>
            </div>
            <button className="tile-close" onClick={()=>setShowTile(false)}>Kapat</button>
          </div>
        </div>
      )}

    </div>
  </>);
}