import Link from "next/link";
import type { Cat } from "@/storefront/catalog";
import logo from "@/storefront/logo.png";
import LandingBag from "./LandingBag";
import Motion from "./Motion";
import { crop, HERO } from "./media";
import { Letters, Row } from "./type";

const RAYS = ["0,300", "0,470", "90,924", "1408,300", "1408,470", "1318,924"];

export default function Landing({ cats }: { cats: Cat[] }) {
  const link = (c: Cat) => <Link key={c.key} href={`/category/${c.slug}`} className="ld-wide">{c.label}</Link>;
  return (
    <main className="ld" id="ld">
      <section className="ld-hero">
        <div className="ld-panel">
          <svg className="ld-notch" viewBox="0 0 560 61" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 0 C34 0 46 6 60 22 L78 44 C88 56 98 61 116 61 L444 61 C462 61 472 56 482 44 L500 22 C514 6 526 0 560 0 Z" />
          </svg>
          <Link href="/" className="ld-logo" aria-label="CaptainMarket, home" style={{ maskImage: `url(${logo.src})` }} />

          <nav className="ld-nav ld-nav-l" data-in="nav" aria-label="Shop">
            <Link href="/category/all">Shop</Link>
            {cats.slice(0, 3).map(link)}
            <Link href="/search" className="ld-phone">Search</Link>
          </nav>
          <nav className="ld-nav ld-nav-r" data-in="nav" aria-label="More">
            {cats.slice(3, 5).map(link)}
            <Link href="/account" className="ld-pill ld-dark ld-wide ld-sign">Sign&nbsp; in / up</Link>
            <LandingBag />
          </nav>

          <svg className="ld-rays" data-in="rays" viewBox="0 0 1408 924" preserveAspectRatio="none" aria-hidden="true">
            {RAYS.map((to) => <path key={to} d={`M704 610L${to}`} vectorEffect="non-scaling-stroke" />)}
          </svg>

          <div className="ld-athlete">
            {/* The strip reveal needs the plain file at its own size, so next/image is not used here. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img {...HERO} alt="Young man in clear sport glasses and an orchid ribbed knit zip-up with a tall collar" fetchPriority="high" data-in="athlete" />
          </div>

          <h1 className="ld-h1" aria-label="Gear up every season, every workout!">
            <span className="ld-line" data-line="1" aria-hidden="true"><Letters text="GEAR UP EVERY SEASON" className="ld-lt" /></span>
            <span className="ld-line" data-line="2" aria-hidden="true"><Letters text="EVERY " className="ld-lt" /><Letters text="WORKOUT!" className="ld-lt" stencil /></span>
          </h1>

          <div className="ld-ctas" data-in="ctas">
            <Link href="/category/hoodies" className="ld-pill ld-dark">Shop now</Link>
            <Link href="/category/all" className="ld-pill ld-white">Explore all</Link>
          </div>

          <div className="ld-faces" data-in="copy" aria-hidden="true">
            {(["face1", "face2", "face3"] as const).map((f) => <span key={f} className="ld-crop" style={crop(f, [45, 45], [34, 34])} />)}
          </div>
          <p className="ld-copy" data-in="copy">
            Soft layers that move with you all day long. Hoodies, tees, denim and fragrance for early mornings and late city nights.
          </p>

          <a href="#looks" className="ld-video ld-crop" data-in="video" style={crop("group", [280, 187], [128, 86])} aria-label="See the looks">
            <span><svg viewBox="0 0 12 14" aria-hidden="true"><path d="M0 0 12 7 0 14Z" /></svg></span>
          </a>
        </div>
      </section>

      <section className="ld-collage" aria-label="Lookbook">
        <div className="ld-panel">
          <div className="ld-frame">
            <div className="ld-side-l ld-crop" data-in="side" style={crop("left", [218, 287], [108, 164])} />
            <div className="ld-side-r ld-crop" data-in="side" style={crop("right", [212, 281], [126, 168])} />
            <h2 className="ld-outline" data-in="side"><span>WORKOUT</span></h2>
            <Link href="/category/hoodies" className="ld-center" aria-label="Shop hoodies">
              <span className="ld-crop" data-in="center" style={crop("center", [380, 534], [230, 324])} />
            </Link>
            <p className="ld-p1" data-in="side">
              Warm hands, loose shoulders. Our hoodies and full zips hold heat without extra bulk, so you stay easy through the coldest days
            </p>
            <p className="ld-p2" data-in="side">Washed denim for every body, made for icy mornings and warm evenings.</p>
          </div>
        </div>
      </section>

      <section className="ld-marquee" id="looks">
        <div className="ld-panel">
          <Row text="FRESH FITS FOR" className="ld-row1" />
          <Row text="YOUR NEXT WORKOUT" className="ld-row2" />
          <Link href="/category/all" className="ld-card">
            {(["look1", "look2", "look3", "look4"] as const).map((l) => <span key={l} className="ld-look ld-crop" style={crop(l, [503, 699], [300, 417])} />)}
            <span className="ld-arch" />
            <span className="ld-head">
              <span className="ld-tag" data-in="tag">Level up</span>
              <span className="ld-h2" role="heading" aria-level={2} aria-label="With the latest in workout wear">
                <span className="ld-line" data-line="3" aria-hidden="true"><Letters text="WITH THE LATEST IN" className="ld-lt" /></span>
                <span className="ld-line" data-line="4" aria-hidden="true"><Letters text="WORKOUT" className="ld-lt" stencil /><Letters text=" WEAR" className="ld-lt" /></span>
              </span>
            </span>
          </Link>
        </div>
      </section>
      <Motion />
    </main>
  );
}
