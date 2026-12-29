// Share pictures (og:image), 1200 x 630: the page's title on black with a photo or a simple drawing beside it.
//   node scripts/build-share-pictures.mjs            all of them
//   node scripts/build-share-pictures.mjs work blog  just those
// Writes assets/share/<name>.jpg and points each page's og:image and twitter:image at it. Needs Google Chrome on this Mac.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import sharp from 'sharp';

const ROOT = resolve(import.meta.dirname, '..');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const file = (p) => `file://${join(ROOT, p)}`;
const G = '#06CC5D';
const photo = (src, pos = '50% 50%', o = 1) => `<div class="photo" style="background-image:url('${file(src)}');background-position:${pos};filter:brightness(${o})"></div>`;
const blog = (n, pos, o) => photo(`assets/blog/${n}`, pos, o);
const art = (svg) => `<div class="art"><svg viewBox="0 0 400 400" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" stroke-linejoin="round">${svg}</svg></div>`;
const tiles = (list, cls) => `<div class="tiles ${cls}">${list.map((p) => `<i style="background-image:url('${file(p)}')"></i>`).join('')}</div>`;
const site = (s) => `assets/work/${s}/site-desktop-800w.webp`;

const PAGES = {
  dashboard: { page: 'dashboard.html', title: 'Your dashboard', right: photo('assets/work/dashboard/hero.webp', '45% 40%') },
  work: { page: 'work.html', title: 'Websites, brands and tools we’ve built', right: tiles(['hex-hybrid-racing', 'blst', 'hammond-floorings', 'black-knives-catering', 'coastline-pools', 'mane'].map(site), 'sites') },
  contact: { page: 'contact.html', title: 'Let’s talk', right: art(`<path d="M60 80h210a26 26 0 0 1 26 26v96a26 26 0 0 1-26 26H150l-54 46v-46H60a26 26 0 0 1-26-26v-96a26 26 0 0 1 26-26z"/><path stroke="${G}" d="M330 168h8a26 26 0 0 1 26 26v84a26 26 0 0 1-26 26h-18v40l-48-40h-70a26 26 0 0 1-24-18"/><path d="M96 132h140M96 176h90"/>`) },
  blog: { page: 'blog.html', title: 'The PlainBlack blog', right: tiles(['the-laptop-nearly-went-out-the-window-1.png', 'what-tool-can-teach-you-about-marketing-1.jpg', 'google-ads-with-ai-do-you-need-to-hire-someone-1.png', 'paywalled-and-forgotten-1.webp', 'the-four-prompt-work-week-1.png', 'local-trust-1.jpg'].map((f) => `assets/blog/${f}`), 'sites') },
  privacy: { page: 'privacy.html', title: 'Privacy policy', right: art(`<rect x="80" y="180" width="240" height="170" rx="26"/><path d="M130 180v-50a70 70 0 0 1 140 0v50"/><circle cx="200" cy="252" r="18" stroke="${G}"/><path stroke="${G}" d="M200 270v34"/>`) },
  'ai-security': { page: 'ai-security.html', title: 'AI and security policy', right: art(`<path d="M200 40 330 88v104c0 82-54 138-130 168C124 330 70 274 70 192V88z"/><path stroke="${G}" d="m142 200 42 42 78-84"/>`) },
  challenge: { page: 'challenge.html', title: '30 products.<br>30 days.<br>All in public.', right: `<div class="days">${Array.from({ length: 30 }, (_, i) => `<b>${i + 1}</b>`).join('')}</div>` },
  'idea-engine': { page: 'idea-engine.html', title: 'Idea Engine', sub: 'Fire it up when you need ideas.', right: art(`<path d="M200 60a96 96 0 0 0-58 172c14 12 22 26 22 44h72c0-18 8-32 22-44a96 96 0 0 0-58-172z"/><path d="M168 312h64M180 346h40"/><path stroke="${G}" d="M200 8v22M72 60l16 16M328 60l-16 16M30 170h22M348 170h22M172 178l28 24 28-24M200 202v72"/>`) },
  'givesback-st-vincents-pc': { page: 'givesback/cases/st-vincents-pc.html', title: 'What GivesBack could look like for a school', right: art(`<path d="M50 340V190l150-90 150 90v150z"/><path d="M165 340v-78h70v78M92 226h36v36H92zM272 226h36v36h-36z"/><path d="M200 100V36"/><path stroke="${G}" d="M200 38h64l-16 20 16 20h-64"/><circle cx="200" cy="186" r="24" stroke="${G}"/>`) },
  'why-isnt-this-working': { page: 'tools/why-isnt-this-working/index.html', title: 'Why isn’t this working?', right: photo('assets/plainblack_asset_pack/website/card-1200x600/pb-why-isnt-this-working-card-1200x600.jpg', '72% 50%') },
  'fear-sells-until-it-doesnt': { title: 'Fear sells. Until it doesn’t.', right: blog('fear-sells-until-it-doesnt-1.jpg', '60% 50%') },
  'paywalled-and-forgotten': { title: 'How newspapers lost the online war', right: blog('paywalled-and-forgotten-1.webp') },
  'stop-writing-test-posts': { title: 'Stop writing test posts', right: `<div class="paper"><s>Test post 1</s><s>Test, please ignore</s><s>Lorem ipsum dolor</s><em>Publish</em></div>` },
  'the-font-fiasco': { title: 'How a bad typeface can destroy your logo', right: `<div class="fonts"><span>Trust us</span><span>Trust us</span></div>` },
  'ian-has-gone-off-the-deep-end': { title: 'Ian has gone off the deep end. But could this work?', right: blog('ian-has-gone-off-the-deep-end-1.webp', '78% 50%') },
  'the-human-touch': { title: 'Why the best agencies never forgot who they’re talking to', right: art(`<circle cx="112" cy="140" r="44"/><path d="M34 320v-34a78 78 0 0 1 156 0v34"/><circle cx="288" cy="140" r="44"/><path d="M210 320v-34a78 78 0 0 1 156 0v34"/><path stroke="${G}" d="M200 92c-34-24-46-36-46-54a24 24 0 0 1 46-10 24 24 0 0 1 46 10c0 18-12 30-46 54z"/>`) },
  'your-website-is-solving-the-wrong-problem': { title: 'Your website is solving the wrong problem', right: blog('your-website-is-solving-the-wrong-problem-1.jpg', '70% 50%') },
  'your-idea-nda-mca': { title: 'What an NDA can and can’t do', right: art(`<path d="M86 30h160l68 68v272H86z"/><path d="M246 30v68h68"/><path d="M126 150h148M126 196h148M126 242h92"/><path stroke="${G}" d="M126 322c18-34 30-34 30-10s14 18 26-4 20-12 22 2 14 12 34 2h40"/>`) },
  'worst-sales-promotion-in-history': { title: 'The Hoover flights promotion: check the cost of success', right: `<div class="tickets"><div><small>When you spend over £100</small>Flight 1</div><div><small>When you spend over £100</small>Flight 2</div></div>` },
  'ok-fine-do-it-yourself': { title: 'OK fine, do it yourself', sub: 'A small business website checklist', right: `<div class="list"><p>Domain</p><p>Website</p><p>Email</p><p>Bookings</p></div>` },
  'what-we-did-during-covid': { title: 'What we did during COVID, and what still matters', right: `<div class="year">20<br>20</div>` },
  'what-tool-can-teach-you-about-marketing': { title: 'What TOOL can teach you about marketing', right: blog('what-tool-can-teach-you-about-marketing-1.jpg', '50% 40%') },
  'you-never-get-a-second-chance': { title: 'You never get a second chance to make a first impression', right: blog('you-never-get-a-second-chance-1.webp', '72% 50%') },
  'most-people-are-dumb-fucks': { title: 'Most people are dumb f***s... wait, what?!', right: blog('most-people-are-dumb-fucks-3.webp', '35% 50%') },
  'perceived-value-and-the-art-of-sales': { title: 'Perceived value and the art of sales', right: blog('perceived-value-and-the-art-of-sales-1.webp', '40% 40%', 1.15) },
  'dont-lose-them-at-404': { title: 'Don’t lose them at 404', right: art(`<rect x="30" y="70" width="340" height="270" rx="24"/><path d="M30 130h340"/><path stroke="${G}" d="M62 100h1M92 100h1M122 100h1"/><text x="200" y="272" text-anchor="middle" font-size="118" font-weight="800" fill="#fff" stroke="none">404</text>`) },
  'wear-your-heart-on-your-sleeve': { title: 'Wear your heart on your sleeve', right: art(`<path d="M140 60 50 108 22 208l62 18 14-40v160h204V186l14 40 62-18-28-100-90-48c-10 34-34 48-60 48s-50-14-60-48z"/><path fill="${G}" stroke="${G}" d="M337 176c-18-12-24-19-24-29a13 13 0 0 1 24-6 13 13 0 0 1 24 6c0 10-6 17-24 29z"/>`) },
  'is-social-media-necessary': { title: 'Is social media necessary for my business?', right: art(`<rect x="110" y="20" width="180" height="360" rx="32"/><path d="M180 52h40"/><rect x="138" y="90" width="124" height="112" rx="12"/><path fill="${G}" stroke="${G}" d="M160 262c-18-12-24-19-24-29a13 13 0 0 1 24-6 13 13 0 0 1 24 6c0 10-6 17-24 29z"/><path d="M208 244h50M140 300h118M140 332h74"/>`) },
  'ai-chatbots-transforming-business': { title: 'Which AI chatbot fits which job', right: blog('ai-chatbots-transforming-business-1.jpg', '50% 50%') },
};
for (const [k, v] of Object.entries(PAGES)) v.page ||= `blog/${k}.html`;

const html = (p) => {
  const n = p.title.length, size = n < 22 ? 92 : n < 34 ? 78 : n < 46 ? 68 : 60;
  return `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Figtree:wght@500;800&display=block"><style>
*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;background:#050505;color:#fff;font-family:Figtree,Helvetica,sans-serif;position:relative;overflow:hidden}
.right{position:absolute;right:0;top:0;width:560px;height:630px}.photo{position:absolute;inset:0;background-size:cover}
.photo::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#050505 0,rgba(5,5,5,.35) 18%,transparent 34%)}
.left{position:absolute;left:64px;top:60px;bottom:56px;width:590px;display:flex;flex-direction:column;justify-content:space-between}
h1{font-size:${size}px;line-height:1.06;font-weight:800;letter-spacing:-.02em;text-wrap:balance}h2{font-size:32px;font-weight:500;line-height:1.3;margin-top:22px;color:#cfcfcf}
.logo{font-size:36px;font-weight:800;letter-spacing:-.01em}.logo i{display:inline-block;width:10px;height:10px;border-radius:50%;background:${G};margin-left:4px}
.art{position:absolute;inset:0;display:grid;place-items:center}.art svg{width:400px;height:400px}
.tiles{position:absolute;inset:34px 34px 34px 24px;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(3,1fr);gap:14px}.tiles i{background-size:cover;background-position:50% 30%;border-radius:10px}
.days{position:absolute;inset:60px 60px 60px 36px;display:grid;grid-template-columns:repeat(5,1fr);gap:12px}.days b{border:3px solid #4a4a4a;border-radius:12px;display:grid;place-items:center;font-size:28px;font-weight:800}.days b:last-child{background:${G};border-color:${G};color:#050505}
.paper{position:absolute;left:60px;right:70px;top:95px;bottom:95px;background:#f5f3ef;color:#777;border-radius:18px;padding:44px;font-size:38px;font-weight:500;display:flex;flex-direction:column;gap:24px}.paper s{text-decoration-thickness:5px;text-decoration-color:#c0392b}.paper em{margin-top:auto;align-self:flex-start;background:${G};color:#050505;font-style:normal;font-weight:800;border-radius:12px;padding:14px 30px}
.fonts{position:absolute;inset:70px 60px 70px 40px;display:grid;gap:24px}.fonts span{display:grid;place-items:center;border-radius:18px;font-size:92px}.fonts span:first-child{background:#f5f3ef;color:#050505;font-weight:800;letter-spacing:-.03em}.fonts span:last-child{background:#ffd93b;color:#d6227a;font-family:"Comic Sans MS"}
.tickets{position:absolute;inset:110px 50px 110px 30px;display:grid;gap:26px}.tickets div{background:#f5f3ef;color:#050505;border-radius:18px;border-left:26px solid ${G};padding:32px 40px;font-size:58px;font-weight:800;display:flex;flex-direction:column;justify-content:center}.tickets small{font-size:26px;font-weight:500;color:#555}
.list{position:absolute;left:60px;top:105px;right:60px;display:grid;gap:26px;font-size:50px;font-weight:800}.list p{display:flex;align-items:center;gap:26px}.list p::before{content:"";width:62px;height:62px;border-radius:14px;background:${G} url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23050505' stroke-width='3.4' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 13l4 4L19 7'/%3E%3C/svg%3E") center/44px no-repeat}
.year{position:absolute;inset:0;display:grid;place-items:center;font-size:290px;line-height:.86;font-weight:800;color:transparent;-webkit-text-stroke:6px ${G}}
</style><div class="right">${p.right}</div><div class="left"><div><h1>${p.title}</h1>${p.sub ? `<h2>${p.sub}</h2>` : ''}</div><div class="logo">PlainBlack<i></i></div></div>`;
};

const want = process.argv.slice(2), tmp = mkdtempSync(join(tmpdir(), 'share-'));
for (const [name, p] of Object.entries(PAGES)) {
  if (want.length && !want.includes(name)) continue;
  const src = join(tmp, `${name}.html`), png = join(tmp, `${name}.png`), out = `assets/share/${name}.jpg`;
  writeFileSync(src, html(p));
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', '--window-size=1200,630', '--virtual-time-budget=6000', `--screenshot=${png}`, `file://${src}`], { stdio: 'ignore' });
  await sharp(png).resize(1200, 630).jpeg({ quality: 84, mozjpeg: true }).toFile(join(ROOT, out));
  const at = join(ROOT, p.page);
  if (!existsSync(at)) throw new Error(`No page ${p.page}`);
  const url = `https://www.plainblackcreative.com/${out}`, was = readFileSync(at, 'utf8');
  let now = was.replace(/(<meta property="og:image" content=")[^"]*"/, `$1${url}"`);
  if (/name="twitter:image"/.test(now)) now = now.replace(/(<meta name="twitter:image" content=")[^"]*"/, `$1${url}"`);
  if (!now.includes(`og:image" content="${url}"`)) throw new Error(`${p.page} has no og:image to change`);
  if (now !== was) writeFileSync(at, now);
  console.log(name);
}
