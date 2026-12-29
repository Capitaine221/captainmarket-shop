// Mise en page du catalogue. Les données sont préparées par generate-catalog.mjs.
// Chaque photo est intégrée une seule fois (objet GALLERIES) ; les vignettes sont remplies en JS.

import { readFileSync } from 'node:fs';
import { createSearch } from './catalog-search.mjs';
import { buildMenu } from '../catalog-site/menu.mjs';

// Logo blanc sur fond transparent : utilisé comme masque, il prend la couleur voulue.
const LOGO = `data:image/png;base64,${readFileSync(new URL('./assets/catalog-logo.png', import.meta.url)).toString('base64')}`;

// Une couleur par catégorie, pour savoir d'un coup d'œil où l'on est.
// Toutes assez foncées pour porter du texte blanc.
const PALETTE = ['#3a36e0', '#d81e63', '#7b2ff2', '#c2410c', '#047857', '#0369a1', '#a21caf', '#b42318'];

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const plural = n => `${n} produit${n > 1 ? 's' : ''}`;

export function renderCatalog({ categories, products, productImages, cleanTitle, menu }) {
  const cats = categories.map((c, i) => ({ ...c, color: PALETTE[i % PALETTE.length] }));

  const galleries = {};
  for (const p of products) {
    galleries[p.id] = { title: cleanTitle(p.title), price: p.price || '', images: productImages.get(p.id) || [] };
  }

  function productCard(p, i) {
    const count = (productImages.get(p.id) || []).length;
    const title = escapeHtml(cleanTitle(p.title));
    return `<button class="card" data-pid="${p.id}" style="--i:${Math.min(i, 12)}">
      <span class="card-img">
        <img data-pid="${p.id}" alt="${title}">
        ${count > 1 ? `<span class="dots" aria-hidden="true">${'<i></i>'.repeat(Math.min(count, 8))}</span>` : ''}
      </span>
      <span class="card-text">
        <span class="card-title">${title}</span>
        ${p.price ? `<span class="card-price">${escapeHtml(p.price)}</span>` : ''}
        <span class="card-meta">${count > 1 ? `${count} photos` : '1 photo'}${p.isExtra ? ' <b class="exclusive">Exclusif catalogue</b>' : ''}</span>
      </span>
    </button>`;
  }

  const searchData = [
    ...products.map(p => ({
      id: p.id, title: galleries[p.id].title,
      other: cats.filter(c => c.products.some(x => x.id === p.id)).map(c => c.label).join(' '),
    })),
  ];
  const catData = cats.map(c => ({ id: c.slug, title: c.label, count: c.products.length, color: c.color }));

  const sections = cats.map((c, i) => {
    const prev = cats[i - 1];
    const next = cats[i + 1];
    return `<section class="page" id="page-${c.slug}" data-color="${c.color}" style="--c:${c.color}">
      <div class="banner">
        <div class="banner-text">
          <h2>${escapeHtml(c.label)}</h2>
          <p>${plural(c.products.length)}</p>
        </div>
        ${c.coverDataUri ? `<div class="banner-photo" style="background-image:url('${c.coverDataUri}')"></div>` : ''}
      </div>
      ${c.products.length
        ? `<div class="grid">${c.products.map(productCard).join('')}</div>`
        : `<p class="empty">Rien ici pour l'instant. Reviens bientôt.</p>`}
      <nav class="pager">
        ${prev ? `<button data-go="${prev.slug}" style="--c:${prev.color}">&larr; ${escapeHtml(prev.label)}</button>` : '<span></span>'}
        <button class="pager-home" data-go="home">Accueil</button>
        ${next ? `<button data-go="${next.slug}" style="--c:${next.color}">${escapeHtml(next.label)} &rarr;</button>` : '<span></span>'}
      </nav>
    </section>`;
  }).join('');

  const tiles = cats.map((c, i) => `<button class="tile${c.products.length ? '' : ' tile-empty'}" data-go="${c.slug}" style="--c:${c.color};--i:${Math.min(i, 12)}">
      ${c.coverDataUri ? `<span class="tile-photo" style="background-image:url('${c.coverDataUri}')"></span>` : ''}
      <span class="tile-label">
        <strong>${escapeHtml(c.label)}</strong>
        <small>${c.products.length ? plural(c.products.length) : 'Bientôt'}</small>
      </span>
    </button>`).join('');

  // Menu : liens du haut, puis les sections « Par type » et « Par marque » qui se déplient.
  const bySlug = new Map(cats.map(c => [c.slug, c]));
  const count = slug => bySlug.get(slug).products.length || 'Bientôt';
  const link = (slug, label) => `<button class="nav-link" data-go="${slug}" style="--c:${bySlug.get(slug).color}">
      <i></i><span>${escapeHtml(label)}</span><em>${count(slug)}</em>
    </button>`;
  const group = s => {
    if (!s.children.length) return link(s.slug, s.name);
    const own = bySlug.get(s.slug ?? s.children[0].slug);
    return `<details class="nav-group" name="nav" style="--c:${own.color}">
      <summary><i></i><span>${escapeHtml(s.name)}</span><em>${s.slug ? count(s.slug) : ''}</em></summary>
      <div class="nav-sub">${s.slug ? link(s.slug, 'Tout voir') : ''}${s.children.map(c => link(c.slug, c.name)).join('')}</div>
    </details>`;
  };
  const tree = buildMenu(cats.map(c => ({ slug: c.slug, name: c.label })), menu);
  const links = [
    tree.top.map(c => link(c.slug, c.name)).join(''),
    ...tree.parts.map(p => `<p class="nav-head">${p.title}</p>${p.sections.map(group).join('')}`),
    tree.others.length ? `<p class="nav-head">Autres</p>${tree.others.map(c => link(c.slug, c.name)).join('')}` : '',
  ].join('');

  // Trois photos flottantes en tête, prises dans des catégories différentes quand c'est possible.
  const featured = [];
  for (const c of cats) {
    const p = c.products.find(p => (productImages.get(p.id) || []).length && !featured.includes(p.id));
    if (p) featured.push(p.id);
    if (featured.length === 3) break;
  }
  const stack = featured.map((id, i) => `<img class="float f${i}" data-pid="${id}" alt="">`).join('');

  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>CaptainMarket Catalogue</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,800&family=Figtree:wght@400;500;700&display=swap" rel="stylesheet">
<style>
  :root{
    --logo:url(${LOGO});
    --bg:#f5f3ff; --surface:#ffffff; --ink:#18122f; --dim:#655e82; --line:#e2ddf5;
    --c:#3a36e0;
    --display:'Bricolage Grotesque','Trebuchet MS',sans-serif;
    --body:'Figtree','Segoe UI',Arial,sans-serif;
    --pad:clamp(16px,4vw,48px);
  }
  *{box-sizing:border-box;}
  html,body{margin:0;padding:0;background:var(--bg);color:var(--ink);font-family:var(--body);}
  body{overflow-x:hidden;}
  h1,h2{margin:0;font-family:var(--display);font-weight:800;letter-spacing:-.02em;line-height:.95;overflow-wrap:anywhere;}
  button{font-family:inherit;color:inherit;cursor:pointer;}
  button:focus-visible{outline:3px solid var(--ink);outline-offset:3px;}

  .topbar{position:sticky;top:0;z-index:20;display:flex;align-items:center;gap:14px;padding:12px var(--pad);background:rgba(245,243,255,.86);backdrop-filter:blur(12px);border-bottom:3px solid var(--c);transition:border-color .3s;}
  .menu-toggle{display:flex;align-items:center;gap:10px;background:var(--c);color:#fff;border:0;border-radius:999px;padding:10px 18px;font-weight:700;font-size:14px;transition:background .3s,transform .15s;}
  .menu-toggle:hover{transform:scale(1.04);}
  .brand{flex:0 0 auto;background:none;border:0;padding:0;}
  .logo{display:block;aspect-ratio:960/430;background:var(--ink);-webkit-mask:var(--logo) center/contain no-repeat;mask:var(--logo) center/contain no-repeat;}
  .brand .logo{width:112px;}
  .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;}

  /* La barre prend toute la place entre la loupe et le logo, par-dessus le bouton Catégories. */
  .middle{position:relative;flex:1;min-width:0;display:flex;align-items:center;min-height:43px;}
  .menu-toggle{white-space:nowrap;transition:background .3s,transform .15s,opacity .3s .2s,visibility 0s .2s;}
  .searching .menu-toggle{opacity:0;visibility:hidden;transform:scale(.85);transition:opacity .2s,transform .2s,visibility 0s .2s;}
  .search{position:absolute;inset:0;display:flex;align-items:center;}
  .search[hidden]{display:none;}
  .loupe{position:relative;z-index:2;display:flex;align-items:center;justify-content:center;width:42px;height:42px;border-radius:50%;border:0;background:var(--c);color:#fff;flex:0 0 auto;transition:background .3s,transform .15s;}
  .loupe svg{animation:swap .45s cubic-bezier(.3,1.6,.5,1);}
  .loupe:hover{transform:scale(1.07);}
  .loupe svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;}
  .loupe .i-close,.loupe[aria-expanded="true"] .i-open{display:none;}
  .loupe[aria-expanded="true"] .i-close{display:block;}
  #q{display:block;flex:0 0 auto;width:100%;font:inherit;font-size:16px;color:var(--ink);background:var(--surface);border:2px solid var(--line);border-radius:999px;padding:9px 18px;}
  #q:focus{outline:0;border-color:var(--c);}
  #q::placeholder{transition:color .25s;}
  #q.moving::placeholder{color:transparent;}
  #suggest{position:absolute;z-index:3;top:calc(100% + 8px);left:var(--pad);right:var(--pad);max-width:620px;max-height:70vh;overflow-y:auto;background:var(--surface);border:2px solid var(--line);border-radius:20px;box-shadow:0 20px 50px rgba(24,18,47,.2);padding:6px;}
  .hit{display:flex;align-items:center;gap:12px;width:100%;background:none;border:0;border-radius:14px;padding:7px;text-align:left;}
  .hit.on,.hit:hover{background:var(--bg);}
  .hit img,.hit i{width:42px;height:52px;border-radius:9px;object-fit:cover;flex:0 0 auto;background:var(--c);}
  .hit span{flex:1;min-width:0;font-size:14px;font-weight:700;line-height:1.25;}
  .hit small{display:block;font-weight:400;color:var(--dim);font-size:12.5px;}
  .hit.all{justify-content:center;color:var(--c);font-weight:700;font-size:14px;padding:12px;}
  .no-hit{padding:14px;color:var(--dim);font-size:14px;}
  .results-title{font-size:clamp(24px,3.4vw,40px);margin:26px 0 20px;}

  #backdrop{position:fixed;inset:0;background:rgba(24,18,47,.45);z-index:29;opacity:0;pointer-events:none;transition:opacity .25s;}
  #backdrop.open{opacity:1;pointer-events:auto;}
  #sidebar{position:fixed;top:0;bottom:0;left:0;width:310px;max-width:86vw;z-index:30;background:var(--surface);display:flex;flex-direction:column;border-radius:0 24px 24px 0;transform:translateX(-102%);visibility:hidden;transition:transform .3s cubic-bezier(.2,.8,.2,1),visibility .3s;}
  #sidebar.open{transform:none;visibility:visible;box-shadow:20px 0 60px rgba(24,18,47,.25);}
  .side-head{display:flex;justify-content:space-between;align-items:center;padding:20px 22px 12px;font-family:var(--display);font-weight:800;font-size:22px;}
  .side-close{background:var(--bg);border:0;border-radius:50%;width:36px;height:36px;font-size:22px;line-height:1;}
  .side-nav{overflow-y:auto;padding:4px 10px 24px;}
  .nav-link{display:flex;align-items:center;gap:12px;width:100%;background:none;border:0;border-radius:14px;text-align:left;font-size:14.5px;font-weight:500;padding:11px 12px;}
  .nav-link i{width:12px;height:12px;border-radius:4px;background:var(--c);flex:0 0 auto;}
  .nav-link span{flex:1;}
  .nav-link em{font-style:normal;font-size:12px;color:var(--dim);font-variant-numeric:tabular-nums;}
  .nav-link:hover{background:var(--bg);}
  .nav-link.active{background:var(--c);color:#fff;font-weight:700;}
  .nav-link.active i{background:#fff;}
  .nav-link.active em{color:#fff;}
  .nav-head{margin:16px 12px 4px;padding-top:14px;border-top:2px solid var(--line);font-size:11.5px;font-weight:700;letter-spacing:.09em;text-transform:uppercase;color:var(--dim);}
  .nav-group summary{display:flex;align-items:center;gap:12px;border-radius:14px;padding:11px 12px;font-size:14.5px;font-weight:500;cursor:pointer;list-style:none;user-select:none;}
  .nav-group summary::-webkit-details-marker{display:none;}
  .nav-group summary:hover{background:var(--bg);}
  .nav-group summary:focus-visible{outline:3px solid var(--ink);outline-offset:-3px;}
  .nav-group summary i{width:12px;height:12px;border-radius:4px;background:var(--c);flex:0 0 auto;}
  .nav-group summary span{flex:1;}
  .nav-group summary em{font-style:normal;font-size:12px;color:var(--dim);font-variant-numeric:tabular-nums;}
  .nav-group summary::after{content:'';width:7px;height:7px;margin:0 3px;border:solid var(--dim);border-width:0 2px 2px 0;rotate:-45deg;transition:rotate .25s;}
  .nav-group[open] summary::after{rotate:45deg;}
  .nav-group[open] summary,.nav-group:has(.active) summary{font-weight:700;}
  .nav-sub{margin-left:17px;padding-left:8px;border-left:2px solid var(--line);}
  .nav-group[open] .nav-sub{animation:unfold .28s cubic-bezier(.2,.8,.2,1);}
  .nav-sub .nav-link{font-size:14px;padding:9px 12px;}
  .nav-sub .nav-link i{display:none;}

  .hero{position:relative;margin:20px var(--pad) 0;border-radius:32px;overflow:hidden;color:#fff;background:linear-gradient(120deg,#3a36e0,#7b2ff2,#d81e63,#3a36e0);background-size:300% 100%;animation:drift 18s ease-in-out infinite;min-height:380px;display:grid;grid-template-columns:1.2fr 1fr;align-items:center;}
  .hero-text{padding:clamp(24px,5vw,64px);min-width:0;}
  .hero .logo{width:min(100%,500px);background:#fff;}
  .hero p{margin:18px 0 28px;font-size:clamp(15px,1.6vw,19px);max-width:34ch;}
  .hero-cta{background:#fff;color:var(--ink);border:0;border-radius:999px;padding:14px 26px;font-weight:700;font-size:15px;transition:transform .15s;}
  .hero-cta:hover{transform:translateY(-3px);}
  .stack{position:relative;align-self:stretch;min-height:300px;}
  .float{position:absolute;width:52%;aspect-ratio:3/4;object-fit:cover;border-radius:22px;border:5px solid #fff;box-shadow:0 24px 50px rgba(24,18,47,.4);rotate:var(--r);animation:bob 6s ease-in-out infinite;}
  .f0{left:0;top:14%;--r:-10deg;}
  .f1{left:24%;top:7%;--r:2deg;z-index:2;animation-delay:-2s;}
  .f2{right:3%;top:20%;--r:12deg;animation-delay:-4s;}

  main{padding:0 var(--pad) 56px;}
  .page{display:none;}
  .page.visible{display:block;}

  .tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:18px;padding-top:28px;}
  .tile{position:relative;height:230px;border:0;border-radius:24px;overflow:hidden;padding:0;background:var(--c);color:#fff;text-align:left;transition:transform .25s cubic-bezier(.2,.8,.2,1),box-shadow .25s;animation:rise .5s cubic-bezier(.2,.8,.2,1) backwards;animation-delay:calc(var(--i) * 45ms);}
  .tile:hover{transform:translateY(-6px);box-shadow:0 18px 34px rgba(24,18,47,.22);}
  .tile-photo{position:absolute;inset:0;background:center/cover no-repeat;transition:transform .5s;}
  .tile:hover .tile-photo{transform:scale(1.09);}
  .tile-label{position:absolute;left:0;right:0;bottom:0;padding:54px 18px 16px;background:linear-gradient(transparent,var(--c) 68%);display:flex;flex-direction:column;gap:3px;}
  .tile strong{font-family:var(--display);font-weight:800;font-size:21px;line-height:1.05;}
  .tile small{font-size:13px;font-weight:500;}
  .tile-empty .tile-photo{display:none;}
  .tile-empty{opacity:.55;}

  .banner{display:flex;margin:22px 0 26px;min-height:200px;border-radius:28px;overflow:hidden;background:var(--c);color:#fff;}
  .banner-text{flex:1;min-width:0;padding:clamp(20px,4vw,44px);align-self:center;}
  .banner h2{font-size:clamp(28px,4.6vw,62px);}
  .banner p{margin:12px 0 0;font-weight:500;}
  .banner-photo{width:42%;background:center/cover no-repeat;clip-path:polygon(16% 0,100% 0,100% 100%,0 100%);}

  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:20px;}
  .card{display:flex;flex-direction:column;text-align:left;padding:8px;background:var(--surface);border:2px solid var(--line);border-radius:24px;transition:transform .25s cubic-bezier(.2,.8,.2,1),border-color .2s,box-shadow .25s;animation:rise .5s cubic-bezier(.2,.8,.2,1) backwards;animation-delay:calc(var(--i) * 45ms);}
  .card:hover{transform:translateY(-6px);border-color:var(--c);box-shadow:0 18px 34px rgba(24,18,47,.16);}
  .card-img{position:relative;display:block;width:100%;aspect-ratio:3/4;border-radius:17px;overflow:hidden;background:#161317;}
  .card-img img{width:100%;height:100%;object-fit:cover;transition:transform .45s;}
  .card:hover .card-img img{transform:scale(1.05);}
  .dots{position:absolute;left:0;right:0;bottom:10px;display:flex;justify-content:center;gap:5px;}
  .dots i{width:7px;height:7px;border-radius:99px;background:rgba(255,255,255,.45);transition:width .2s,background .2s;}
  .dots i.on{width:20px;background:#fff;}
  .card-text{display:flex;flex-direction:column;gap:5px;padding:12px 8px 8px;}
  .card-title{font-weight:700;font-size:15px;line-height:1.3;}
  .card-price{font-family:var(--display);font-weight:800;font-size:19px;font-variant-numeric:tabular-nums;}
  .card-meta{font-size:12.5px;color:var(--dim);display:flex;gap:8px;flex-wrap:wrap;align-items:center;}
  .exclusive{background:#ffd23f;color:var(--ink);border-radius:99px;padding:2px 9px;font-size:11px;}
  .empty{padding:56px 20px;text-align:center;border:3px dashed var(--line);border-radius:28px;color:var(--dim);font-weight:500;}

  .pager{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;margin-top:40px;}
  .pager button{background:var(--c);color:#fff;border:0;border-radius:999px;padding:13px 20px;font-weight:700;font-size:13.5px;transition:transform .15s;}
  .pager button:hover{transform:translateY(-3px);}
  .pager .pager-home{background:var(--surface);color:var(--ink);border:2px solid var(--line);}
  footer{text-align:center;color:var(--dim);font-size:13px;padding:0 var(--pad) 40px;}

  #lightbox{position:fixed;inset:0;z-index:100;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:64px 16px 20px;background:rgba(18,13,38,.95);color:#fff;}
  #lightbox.visible{display:flex;animation:fade .2s;}
  .lb-stage{position:relative;width:min(94vw,820px);flex:1;min-height:0;}
  .lb-stage img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;touch-action:pan-y;}
  .lb-btn{position:absolute;display:flex;align-items:center;justify-content:center;width:48px;height:48px;border:0;border-radius:50%;background:#fff;color:var(--ink);font-size:28px;line-height:1;z-index:2;}
  .lb-close{top:14px;right:16px;}
  .lb-prev,.lb-next{top:calc(50% - 24px);}
  .lb-prev{left:0;}
  .lb-next{right:0;}
  .lb-title{font-family:var(--display);font-weight:800;font-size:19px;text-align:center;}
  .lb-thumbs{display:flex;gap:8px;max-width:100%;overflow-x:auto;padding:4px;}
  .lb-thumbs button{flex:0 0 auto;width:54px;height:70px;padding:0;border:3px solid transparent;border-radius:12px;overflow:hidden;background:#000;opacity:.55;}
  .lb-thumbs button.on{border-color:#ffd23f;opacity:1;}
  .lb-thumbs img{width:100%;height:100%;object-fit:cover;}

  @keyframes rise{from{opacity:0;transform:translateY(26px);}to{opacity:1;transform:none;}}
  @keyframes bob{0%,100%{translate:0 -8px;}50%{translate:0 10px;}}
  @keyframes drift{0%,100%{background-position:0 0;}50%{background-position:100% 0;}}
  @keyframes fade{from{opacity:0;}to{opacity:1;}}
  @keyframes unfold{from{opacity:0;translate:0 -8px;}}
  @keyframes swap{from{opacity:0;rotate:-90deg;scale:.4;}}

  @media (max-width:720px){
    .topbar{gap:10px;}
    .brand .logo{width:96px;}
    .hero{grid-template-columns:1fr;border-radius:24px;min-height:0;}
    .stack{min-height:270px;margin:0 16px;}
    .float{width:46%;}
    .tiles{grid-template-columns:1fr 1fr;gap:12px;}
    .tile{height:180px;border-radius:20px;}
    .tile strong{font-size:17px;}
    .grid{grid-template-columns:1fr 1fr;gap:10px;}
    .card{border-radius:18px;padding:5px;}
    .card-img{border-radius:13px;}
    .card-title{font-size:13.5px;}
    .banner{min-height:150px;border-radius:22px;}
    .banner-photo{width:34%;}
  }
  @media (max-width:380px){
    .menu-toggle span{display:none;}
  }
  @media (prefers-reduced-motion:reduce){
    *,*::before,*::after{animation:none!important;transition:none!important;}
  }
</style>
</head>
<body>

<div id="backdrop"></div>
<aside id="sidebar" aria-label="Catégories">
  <div class="side-head">Catégories <button class="side-close" aria-label="Fermer le menu">&times;</button></div>
  <nav class="side-nav">
    <button class="nav-link active" data-go="home" style="--c:#3a36e0"><i></i><span>Accueil</span><em></em></button>
    ${links}
  </nav>
</aside>

<header class="topbar">
  <button type="button" class="loupe" aria-label="Ouvrir la recherche" aria-expanded="false" aria-controls="search">
    <svg class="i-open" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>
    <svg class="i-close" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>
  </button>
  <div class="middle">
    <button class="menu-toggle" aria-label="Catégories">&#9776;<span>Catégories</span></button>
    <form class="search" id="search" role="search" autocomplete="off" hidden>
      <input id="q" type="search" placeholder="Que cherches-tu ?" aria-label="Chercher un produit" role="combobox" aria-expanded="false" aria-controls="suggest" enterkeyhint="search">
    </form>
  </div>
  <button class="brand" data-go="home" aria-label="CaptainMarket, accueil"><i class="logo" aria-hidden="true"></i></button>
  <div id="suggest" role="listbox" hidden></div>
</header>

<div class="hero" id="hero">
  <div class="hero-text">
    <h1><i class="logo" aria-hidden="true"></i><span class="sr">Captain Market</span></h1>
    <p>Le catalogue complet : ${plural(products.length)}, toutes les photos.</p>
    <button class="hero-cta">Choisir une catégorie</button>
  </div>
  <div class="stack" aria-hidden="true">${stack}</div>
</div>

<main>
  <section class="page visible" id="page-home" data-color="#3a36e0"><div class="tiles">${tiles}</div></section>
  ${sections}
  <section class="page" id="page-search" data-color="#3a36e0" style="--c:#3a36e0">
    <h2 class="results-title" id="results-title"></h2>
    <div class="grid" id="results"></div>
  </section>
</main>

<footer>CaptainMarket, catalogue de secours.</footer>

<div id="lightbox" role="dialog" aria-modal="true" aria-label="Photos du produit">
  <button class="lb-btn lb-close" aria-label="Fermer">&times;</button>
  <div class="lb-stage">
    <img id="lb-img" alt="">
    <button class="lb-btn lb-prev" aria-label="Photo précédente">&#8249;</button>
    <button class="lb-btn lb-next" aria-label="Photo suivante">&#8250;</button>
  </div>
  <div class="lb-title" id="lb-title"></div>
  <div class="lb-thumbs" id="lb-thumbs"></div>
</div>

<script>
(function(){
  var GALLERIES = ${JSON.stringify(galleries)};
  var $ = function(s){ return document.querySelector(s); };
  var $$ = function(s){ return document.querySelectorAll(s); };
  var sidebar = $('#sidebar'), backdrop = $('#backdrop'), box = $('#lightbox');
  var gallery = null, index = 0;

  $$('img[data-pid]').forEach(function(img){
    var g = GALLERIES[img.dataset.pid];
    if(g && g.images[0]) img.src = g.images[0];
  });

  function setMenu(open){
    sidebar.classList.toggle('open', open);
    backdrop.classList.toggle('open', open);
  }

  function showPage(slug){
    var page = document.getElementById('page-' + slug);
    if(!page){ slug = 'home'; page = $('#page-home'); }
    $$('.page').forEach(function(el){ el.classList.toggle('visible', el === page); });
    $$('.nav-link').forEach(function(el){ el.classList.toggle('active', el.dataset.go === slug); });
    // Déplie la section de la page affichée, si aucune section ouverte ne la montre déjà.
    var group = $('.nav-group:has(.active)');
    if(group && !$('.nav-group[open] .active')) group.open = true;
    $('#hero').style.display = slug === 'home' ? '' : 'none';
    document.documentElement.style.setProperty('--c', page.dataset.color);
    window.scrollTo(0, 0);
    if(history.replaceState) history.replaceState(null, '', '#' + slug);
    setMenu(false);
  }

  function render(){
    $('#lb-img').src = gallery.images[index] || '';
    $('#lb-title').textContent = gallery.title + (gallery.price ? ' · ' + gallery.price : '');
    var many = gallery.images.length > 1;
    $('.lb-prev').style.display = many ? '' : 'none';
    $('.lb-next').style.display = many ? '' : 'none';
    $$('#lb-thumbs button').forEach(function(b, i){ b.classList.toggle('on', i === index); });
  }
  function openBox(id){
    gallery = GALLERIES[id];
    index = 0;
    var thumbs = $('#lb-thumbs');
    thumbs.textContent = '';
    if(gallery.images.length > 1) gallery.images.forEach(function(src, i){
      var b = document.createElement('button');
      var img = document.createElement('img');
      img.src = src; img.alt = 'Photo ' + (i + 1);
      b.appendChild(img);
      b.onclick = function(){ index = i; render(); };
      thumbs.appendChild(b);
    });
    render();
    box.classList.add('visible');
    document.body.style.overflow = 'hidden';
    $('.lb-close').focus();
  }
  function closeBox(){
    box.classList.remove('visible');
    document.body.style.overflow = '';
  }
  function step(dir){
    var n = gallery.images.length;
    if(n < 2) return;
    index = (index + dir + n) % n;
    render();
  }

  $$('[data-go]').forEach(function(el){ el.addEventListener('click', function(){ showPage(el.dataset.go); }); });
  $('.menu-toggle').onclick = function(){ setMenu(true); };
  $('.hero-cta').onclick = function(){ setMenu(true); };
  $('.side-close').onclick = function(){ setMenu(false); };
  backdrop.onclick = function(){ setMenu(false); };
  $('.lb-close').onclick = closeBox;
  $('.lb-prev').onclick = function(){ step(-1); };
  $('.lb-next').onclick = function(){ step(1); };
  box.addEventListener('click', function(e){ if(e.target === box) closeBox(); });

  var startX = null;
  $('#lb-img').addEventListener('pointerdown', function(e){ startX = e.clientX; });
  $('#lb-img').addEventListener('pointerup', function(e){
    if(startX !== null && Math.abs(e.clientX - startX) > 40) step(e.clientX < startX ? 1 : -1);
    startX = null;
  });
  $('#lb-img').addEventListener('dragstart', function(e){ e.preventDefault(); });

  // Cartes : clic pour ouvrir, survol à la souris pour faire défiler les photos.
  var canHover = window.matchMedia('(hover: hover)').matches
    && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function wireCard(card){
    var g = GALLERIES[card.dataset.pid];
    var img = card.querySelector('img');
    var dots = card.querySelectorAll('.dots i');
    var timer = null, i = 0;
    function show(n){
      i = n;
      img.src = g.images[n] || '';
      dots.forEach(function(d, k){ d.classList.toggle('on', k === n % dots.length); });
    }
    if(dots.length) dots[0].classList.add('on');
    card.addEventListener('click', function(){ openBox(card.dataset.pid); });
    if(!canHover || g.images.length < 2) return;
    card.addEventListener('mouseenter', function(){
      clearInterval(timer);
      timer = setInterval(function(){ show((i + 1) % g.images.length); }, 900);
    });
    card.addEventListener('mouseleave', function(){ clearInterval(timer); show(0); });
  }
  $$('.card').forEach(wireCard);

  // Recherche : propositions pendant la frappe, puis page de résultats.
  ${createSearch.toString()}
  var CATS = ${JSON.stringify(catData)};
  var findProducts = createSearch(${JSON.stringify(searchData)});
  var findCats = createSearch(CATS);
  var input = $('#q'), suggest = $('#suggest'), active = -1;

  function closeSuggest(){
    suggest.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    active = -1;
  }
  function hit(label, detail, src, color, action){
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'hit'; b.setAttribute('role', 'option');
    var visual = document.createElement(src ? 'img' : 'i');
    if(src){ visual.src = src; visual.alt = ''; } else { visual.style.background = color; }
    var text = document.createElement('span');
    text.textContent = label;
    var small = document.createElement('small');
    small.textContent = detail;
    text.appendChild(small);
    b.appendChild(visual); b.appendChild(text);
    b.onclick = action;
    return b;
  }
  function showResults(){
    var query = input.value.trim();
    var ids = findProducts(query);
    var grid = $('#results');
    grid.textContent = '';
    ids.forEach(function(id){
      var source = document.querySelector('.page .card[data-pid="' + id + '"]');
      if(!source) return;
      var card = source.cloneNode(true);
      card.querySelector('img').src = GALLERIES[id].images[0] || '';
      card.querySelectorAll('.dots i').forEach(function(d){ d.classList.remove('on'); });
      grid.appendChild(card);
      wireCard(card);
    });
    $('#results-title').textContent = grid.children.length
      ? grid.children.length + ' résultat' + (grid.children.length > 1 ? 's' : '') + ' pour « ' + query + ' »'
      : 'Rien trouvé pour « ' + query + ' ». Essaie un autre mot.';
    closeSuggest();
    input.blur();
    showPage('search');
  }
  function update(){
    var query = input.value.trim();
    suggest.textContent = '';
    active = -1;
    if(!query) return closeSuggest();
    findCats(query).slice(0, 2).forEach(function(slug){
      var c = CATS.filter(function(x){ return x.id === slug; })[0];
      suggest.appendChild(hit(c.title, 'Catégorie · ' + c.count + ' produit' + (c.count > 1 ? 's' : ''), null, c.color, function(){
        input.value = ''; closeSuggest(); showPage(slug);
      }));
    });
    var ids = findProducts(query);
    ids.slice(0, 6).forEach(function(id){
      var g = GALLERIES[id];
      suggest.appendChild(hit(g.title, g.price, g.images[0], null, function(){ closeSuggest(); openBox(id); }));
    });
    if(ids.length > 6){
      var all = document.createElement('button');
      all.type = 'button'; all.className = 'hit all';
      all.textContent = 'Voir les ' + ids.length + ' résultats';
      all.onclick = showResults;
      suggest.appendChild(all);
    }
    if(!suggest.children.length){
      var none = document.createElement('div');
      none.className = 'no-hit';
      none.textContent = 'Rien trouvé. Essaie un autre mot.';
      suggest.appendChild(none);
    }
    suggest.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  }
  var loupe = $('.loupe'), searchForm = $('#search'), topbar = $('.topbar'), motion = null;
  // Sur un petit écran, l'invite longue ne tient pas entre la loupe et le logo.
  if(window.matchMedia('(max-width: 720px)').matches) input.placeholder = 'Chercher…';

  function clamp(n){ return Math.max(0, Math.min(1, n)); }
  function smooth(t){ return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  // Ressort amorti : part de 0, dépasse un peu 1, puis se pose.
  function spring(t, z){
    if(t >= 1) return 1;
    var k = Math.sqrt(1 - z * z), w = 7 / z * k;
    return 1 - Math.exp(-7 * t) * (Math.cos(w * t) + z / k * Math.sin(w * t));
  }

  // La barre sort de derrière la loupe, s'étire jusqu'au logo et y retourne.
  function playSearch(open){
    if(!input.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      if(motion){ motion.cancel(); motion = null; }
      searchForm.hidden = !open;
      return;
    }
    // Un clic en pleine animation repart de la position actuelle, sans saut.
    var style = getComputedStyle(input), running = !!motion;
    var full = searchForm.clientWidth, h = input.offsetHeight;
    var gap = parseFloat(getComputedStyle(topbar).columnGap) || 0;
    var away = -(gap + loupe.offsetWidth / 2 + h / 2);
    var accent = getComputedStyle(loupe).backgroundColor;
    var surface = getComputedStyle(document.documentElement).getPropertyValue('--surface').trim();
    var start = running
      ? { w: input.offsetWidth, x: new DOMMatrixReadOnly(style.transform).m41, bg: style.backgroundColor, line: style.borderTopColor }
      : { w: open ? h : full, x: open ? away : 0, bg: open ? accent : style.backgroundColor, line: open ? accent : style.borderTopColor };
    if(motion){ motion.cancel(); motion = null; }

    // Le rebond dépasse d'environ 12 px, quelle que soit la largeur, pour ne pas toucher le logo.
    var over = Math.log(Math.min(.12, 12 / Math.max(1, full - start.w)));
    var z = Math.max(.55, Math.min(.85, -over / Math.sqrt(Math.PI * Math.PI + over * over)));
    var frames = [], N = 48;
    for(var n = 0; n <= N; n++){
      var t = n / N, w, x, squash;
      if(open){
        w = start.w + (full - start.w) * spring(t, z);
        x = start.x * (1 - smooth(clamp(t / .35)));
        squash = 1 - .16 * Math.sin(Math.PI * clamp(t / .5));
      } else {
        w = start.w + (h - start.w) * smooth(clamp(t / .82));
        x = start.x + (away - start.x) * smooth(clamp((t - .6) / .4));
        squash = 1 - .16 * Math.sin(Math.PI * t);
      }
      frames.push({ offset: t, width: w + 'px', transform: 'translateX(' + x + 'px) scaleY(' + squash + ')' });
    }
    frames[0].backgroundColor = start.bg; frames[0].borderColor = start.line;
    var mid = frames[N / 2];
    mid.backgroundColor = open ? surface : start.bg; mid.borderColor = open ? accent : start.line;
    frames[N].backgroundColor = open ? surface : accent; frames[N].borderColor = accent;

    input.classList.add('moving');
    var anim = motion = input.animate(frames, { duration: open ? 720 : 480, fill: 'both' });
    loupe.animate(open
      ? [{ transform: 'scale(1)' }, { transform: 'scale(.82)', offset: .3 }, { transform: 'scale(1.1)', offset: .65 }, { transform: 'scale(1)' }]
      : [{ transform: 'scale(1)' }, { transform: 'scale(1)', offset: .6 }, { transform: 'scale(1.22)', offset: .82 }, { transform: 'scale(1)' }],
      { duration: open ? 420 : 620, easing: 'ease-out' });
    anim.onfinish = function(){
      if(motion !== anim) return;
      if(!open) searchForm.hidden = true;
      anim.cancel();
      motion = null;
      input.classList.remove('moving');
    };
  }
  function setSearch(open){
    if(open === (loupe.getAttribute('aria-expanded') === 'true')) return;
    loupe.setAttribute('aria-expanded', String(open));
    loupe.setAttribute('aria-label', open ? 'Fermer la recherche' : 'Ouvrir la recherche');
    topbar.classList.toggle('searching', open);
    if(open){
      searchForm.hidden = false;
      input.focus({ preventScroll: true });
      playSearch(true);
      return;
    }
    input.value = '';
    input.blur();
    closeSuggest();
    playSearch(false);
    if($('#page-search').classList.contains('visible')) showPage('home');
  }
  loupe.onclick = function(e){ e.stopPropagation(); setSearch(loupe.getAttribute('aria-expanded') !== 'true'); };
  input.addEventListener('input', update);
  input.addEventListener('focus', update);
  input.addEventListener('keydown', function(e){
    var options = suggest.querySelectorAll('.hit');
    if(e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); setSearch(false); loupe.focus(); return; }
    if(suggest.hidden || !options.length || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp' && e.key !== 'Enter')) return;
    if(e.key === 'Enter'){
      if(active >= 0){ e.preventDefault(); options[active].click(); }
      return;
    }
    e.preventDefault();
    active = e.key === 'ArrowDown' ? (active + 1) % options.length : (active <= 0 ? options.length : active) - 1;
    options.forEach(function(o, i){ o.classList.toggle('on', i === active); });
    options[active].scrollIntoView({ block: 'nearest' });
  });
  $('.search').addEventListener('submit', function(e){ e.preventDefault(); if(input.value.trim()) showResults(); });
  document.addEventListener('click', function(e){ if(e.target !== input && !suggest.contains(e.target)) closeSuggest(); });

  document.addEventListener('keydown', function(e){
    if(box.classList.contains('visible')){
      if(e.key === 'Escape') closeBox();
      if(e.key === 'ArrowLeft') step(-1);
      if(e.key === 'ArrowRight') step(1);
      return;
    }
    if(e.key === 'Escape') setMenu(false);
  });
  window.addEventListener('hashchange', function(){ showPage(location.hash.slice(1) || 'home'); });
  if(location.hash) showPage(location.hash.slice(1));
})();
</script>
</body>
</html>`;
}
