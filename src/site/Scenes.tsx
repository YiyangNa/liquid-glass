import {createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type ReactNode} from 'react';
import {createPortal} from 'react-dom';
import {Glass, GlassContainer, GlassEdge, GlassLayer, GlassRoot, useGlassSizeClass, Vibrant} from '../glass/react';
import {ScrollView} from '../glass/scrollView';
import {frameLoop, frameNow, present} from '../glass/frame';
import {Button} from '../glass/button';
import {Menu, MenuDivider, MenuItem, MenuSubmenu} from '../glass/menu';
import {ContextMenu} from '../glass/contextMenu';
import {BarFrame, Toolbar, ToolbarGroup, ToolbarItem, ToolbarSpacer} from '../glass/toolbar';
import {Tab, TabSection, TabView} from '../glass/tabView';
import {SearchBar} from '../glass/search';
import {Sheet} from '../glass/sheet';
import {Alert} from '../glass/alert';
import {ConfirmationDialog, Popover} from '../glass/popover';
import {EditMenu} from '../glass/editMenu';
import {Toggle} from '../glass/toggle';
import {Slider} from '../glass/slider';
import {Picker} from '../glass/picker';
import {NavigationPage, NavigationStack} from '../glass/navigation';
import {BackgroundExtension, NavigationSplitView, SidebarItem, SidebarList, SidebarSection, type SplitVisibility} from '../glass/splitView';
import {photoURL, thumbURL} from './photos';
import {scalePath, WORDMARK} from './wordmark';
import {HINT_PERIOD, hintKeyframes, lockFoot, PAUSE} from './lockHint';
import {continuousRectPath} from '../glass/supercircle';
import {MusicApp} from './apps/Music';
import {PhotosApp} from './apps/Photos';
import {NotesApp} from './apps/Notes';
import {ShopApp} from './apps/Shop';
import {Album, Check, ChevronRight, CodeIcon, Copy, Folder, GitHub, Grid, Heart, House, Lens, Npm, PadIcon, PhoneIcon, Place, Plus, Share, Stack, Sun, Trash} from './apps/icons';

export const REPO = 'https://github.com/robinWongM/liquid-glass';
export const NPM = 'https://www.npmjs.com/package/@robinwongm/liquid-glass';
export type Screen = {w: number; h: number; regular: boolean; column: number; gap: number};
export type SceneProps = {dark: boolean; screen: Screen; go: (id: string) => void};
const span = (screen: Screen, n: number) => (screen.regular ? Math.floor((screen.column - (n - 1) * screen.gap) / n) : screen.column);

export const Overlays = createContext<HTMLElement | null>(null);
function Over({children}: {children: ReactNode}) { const host = useContext(Overlays); return host ? createPortal(children, host) : null; }
const SAFE: [number, number, number, number] = [12, 0, 12, 0];

export const lockHeight = (screen: Screen) => Math.round(Math.max(screen.regular ? 600 : 560, screen.h));
const SHEET = {corner: 62, project: .15, slow: -306, past: .6, near: 62, covered: 1.24,
  scene: {k: (2 * Math.PI / .36276) ** 2, c: 2 * .9815 * 2 * Math.PI / .36276}, scale: {k: 109.662271, c: 16.755161}};
const unit = (v: number) => Math.max(0, Math.min(1, v));
function spring(s: {x: number; v: number}, to: number, {k, c}: {k: number; c: number}, dt: number) {
  for (let t = dt; t > 0; t -= .004) { const h = Math.min(.004, t); s.v += (-k * (s.x - to) - c * s.v) * h; s.x += s.v * h; }
}
export function Rest({screen, children}: {screen: Screen; children: ReactNode}) {
  const H = lockHeight(screen);
  return <><div className="site-rest" style={{marginTop: -H}}>{children}</div><div style={{height: H}} /><div className="site-snap" style={{top: H}} /></>;
}

export function Code({text}: {text: string}) {
  const [copied, setCopied] = useState(false);
  useEffect(() => { if (!copied) return; const t = setTimeout(() => setCopied(false), 1400); return () => clearTimeout(t); }, [copied]);
  return (
    <div className="site-code">
      <pre><code>{text}</code></pre>
      <span className="site-copy"><Button size="small" border="circle" icon={copied ? <Check size={20} /> : <Copy size={18} />} aria-label={copied ? 'Copied' : 'Copy'}
        onClick={() => { navigator.clipboard?.writeText(text).then(() => setCopied(true), () => {}); }} /></span>
    </div>
  );
}
function CodeButton({text}: {text: string}) {
  const [open, setOpen] = useState(false), anchor = useRef<HTMLSpanElement>(null), compact = useGlassSizeClass() === 'compact';
  return <>
    <span ref={anchor} className="tile-code"><Button size="small" border="circle" icon={<CodeIcon size={20} />} aria-label="Code" onClick={() => setOpen(true)} /></span>
    <Over>{compact
      ? <Sheet open={open} onOpenChange={setOpen} detents={['medium', 'large']} safeArea={[12, 0, 0, 0]}><ScrollView><div className="site-code-sheet"><Code text={text} /></div></ScrollView></Sheet>
      : <Popover open={open} onOpenChange={setOpen} anchor={anchor} safeArea={SAFE} aria-label="Code"><div className="site-code-popover"><Code text={text} /></div></Popover>}</Over>
  </>;
}
function Section({id, title, children}: {id: string; title: string; children: ReactNode}) {
  return (
    <section className="sec">
      <header id={id} className="sec-head"><h2>{title}</h2></header>
      {children}
    </section>
  );
}
const Tiles = ({children}: {children: ReactNode}) => <div className="tiles">{children}</div>;
const backdrop = (photo: string, dim = 0) => `${dim ? `linear-gradient(rgba(0, 8, 24, ${dim}), rgba(0, 8, 24, ${dim})), ` : ''}url(${photoURL(photo)})`;
const RADIUS = 28;
function Tile({w, h, name, hint, tools, code, photo, dim, at, size, screen, children}: {w: number; h: number; name?: ReactNode; hint?: string; tools?: ReactNode; code?: string;
  photo?: string; dim?: number; at?: string; size?: string; screen?: {dark: boolean}; children: ReactNode}) {
  const back = photo ? <div className="tile-back" style={{backgroundImage: backdrop(photo, dim), backgroundPosition: at, backgroundSize: size}} /> : null;
  return (
    <figure className="tile" style={{width: w}}>
      {screen
        ? <GlassRoot dark={screen.dark} idiom="phone" horizontalSizeClass="compact" radius={RADIUS} className="tile-stage tile-screen" style={{width: w, height: h}}>{back}{children}</GlassRoot>
        : <div className="tile-stage" style={{height: h}}>{back}{children}</div>}
      <Caption name={name} hint={hint} tools={tools} code={code} />
    </figure>
  );
}
const Caption = ({name, hint, tools, code}: {name?: ReactNode; hint?: string; tools?: ReactNode; code?: string}) => (
  <figcaption className="tile-foot">
    <span className="tile-name">{name}{hint ? <i>{hint}</i> : null}</span>
    <span className="tile-tools">{tools}{code ? <CodeButton text={code} /> : null}</span>
  </figcaption>
);
type Kind = 'phone' | 'pad';
function Kinds({kind, onChange}: {kind: Kind; onChange: (k: Kind) => void}) {
  return (
    <Glass radius={18} className="site-kinds" role="group" aria-label="Device">
      {(['phone', 'pad'] as const).map((k) => (
        <button key={k} type="button" className="site-kind" aria-pressed={kind === k} aria-label={k === 'phone' ? 'iPhone' : 'iPad'} title={k === 'phone' ? 'iPhone' : 'iPad'}
          onClick={() => onChange(k)}>{k === 'phone' ? <PhoneIcon /> : <PadIcon />}</button>
      ))}
    </Glass>
  );
}
function Device({w, h, start = 'phone', both, dark, name, hint, tools, code, children}: {w: number; h: number; start?: Kind; both?: boolean; dark: boolean; name?: ReactNode; hint?: string;
  tools?: ReactNode; code?: string; children: (pad: boolean) => ReactNode}) {
  const can = !!both && w >= 668, [kind, setKind] = useState<Kind>(start), pad = can && kind === 'pad';
  const sw = pad ? w : w - 2 * Math.round((w - Math.min(w, SCREENS.phone.w)) / 2);
  return (
    <figure className="tile" style={{width: w}}>
      <div className="tile-device" style={{height: h}}>
        <GlassRoot dark={dark} idiom={pad ? 'pad' : 'phone'} horizontalSizeClass={pad ? 'regular' : 'compact'} radius={RADIUS} className="tile-stage tile-screen"
          style={{position: 'absolute', left: (w - sw) / 2, top: 0, width: sw, height: h}}>{children(pad)}</GlassRoot>
      </div>
      <Caption name={name} hint={hint} tools={can || tools ? <>{can && <Kinds kind={kind} onChange={setKind} />}{tools}</> : undefined} code={code} />
    </figure>
  );
}
const Center = ({children}: {children: ReactNode}) => <div className="stage-center">{children}</div>;
const COARSE = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const FOLLOW = {k: 170, c: 15.6, stretch: .1, fast: 800};
let followed = false; const onFollowed = new Set<() => void>();
function Follow({size, home = [0, 0], hint, ...glass}: {size: [number, number]; home?: [number, number]; hint?: string} & Omit<Parameters<typeof Glass>[0], 'style' | 'className' | 'children'>) {
  const el = useRef<HTMLDivElement>(null), [w, h] = size, [hx, hy] = home, [told, setTold] = useState(followed);
  useEffect(() => { const f = () => setTold(true); onFollowed.add(f); return () => { onFollowed.delete(f); }; }, []);
  useEffect(() => {
    const g = el.current!, stage = g.closest<HTMLElement>('.tile-stage')!, loop = frameLoop(() => g);
    const s = {x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, last: 0, run: false, held: -1, grab: [0, 0]};
    const tick = (now: number) => {
      const dt = Math.min(.05, (now - s.last) / 1000); s.last = now;
      for (let t = dt; t > 0; t -= .004) {
        const k = Math.min(.004, t);
        s.vx += (-FOLLOW.k * (s.x - s.tx) - FOLLOW.c * s.vx) * k; s.x += s.vx * k;
        s.vy += (-FOLLOW.k * (s.y - s.ty) - FOLLOW.c * s.vy) * k; s.y += s.vy * k;
      }
      const speed = Math.hypot(s.vx, s.vy), done = Math.hypot(s.x - s.tx, s.y - s.ty) < .05 && speed < .5;
      if (done) Object.assign(s, {x: s.tx, y: s.ty, vx: 0, vy: 0});
      const e = FOLLOW.stretch * Math.min(1, speed / FOLLOW.fast), a = speed > 1 ? (s.vx * s.vx - s.vy * s.vy) / (speed * speed) : 0;
      present(g, {x: s.x || undefined, y: s.y || undefined, scale: e > .002 ? [1 + e * a, 1 - e * a] : undefined});
      return s.run = !done;
    };
    const go = () => { if (!s.run) { s.run = true; s.last = frameNow(); loop.start(tick); } };
    const aim = (e: PointerEvent, dx = 0, dy = 0) => {
      const r = stage.getBoundingClientRect(), mx = r.width / 2, my = r.height / 2;
      s.tx = Math.max(-mx, Math.min(mx, e.clientX - r.left - r.width / 2 - dx)) - hx; s.ty = Math.max(-my, Math.min(my, e.clientY - r.top - r.height / 2 - dy)) - hy; go();
      if (s.held >= 0 && !followed && Math.hypot(s.tx, s.ty) > 24) { followed = true; onFollowed.forEach((f) => f()); }
    };
    const home = () => { s.held = -1; s.tx = s.ty = 0; go(); };
    const down = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' || !g.contains(e.target as Node)) return;
      const r = stage.getBoundingClientRect();
      s.held = e.pointerId; s.grab = [e.clientX - r.left - r.width / 2 - hx - s.x, e.clientY - r.top - r.height / 2 - hy - s.y];
    };
    const move = (e: PointerEvent) => { if (e.pointerType === 'mouse') aim(e); else if (e.pointerId === s.held) aim(e, s.grab[0], s.grab[1]); };
    const up = (e: PointerEvent) => { if (e.pointerId === s.held) home(); };
    const leave = (e: PointerEvent) => { if (e.pointerType === 'mouse') home(); };
    stage.addEventListener('pointerdown', down); stage.addEventListener('pointermove', move); stage.addEventListener('pointerup', up);
    stage.addEventListener('pointercancel', up); stage.addEventListener('pointerleave', leave);
    return () => {
      stage.removeEventListener('pointerdown', down); stage.removeEventListener('pointermove', move); stage.removeEventListener('pointerup', up);
      stage.removeEventListener('pointercancel', up); stage.removeEventListener('pointerleave', leave);
      loop.stop(); present(g, {x: undefined, y: undefined, scale: undefined});
    };
  }, [w, h, hx, hy]);
  return <Glass {...glass} ref={el} snap={false} className="stage-piece" style={{left: `calc(50% + ${Math.round(hx - w / 2)}px)`, top: `calc(50% + ${Math.round(hy - h / 2)}px)`, width: w, height: h, touchAction: 'none'}}>
    {hint && COARSE ? <span className="stage-hint" data-told={told || undefined}><Vibrant tone="secondary-label">{hint}</Vibrant></span> : null}</Glass>;
}
const attrs = (list: [string, string | number | boolean | undefined][]) => list.map(([k, x]) => (x === undefined || x === false ? '' : x === true ? ` ${k}` : typeof x === 'number' ? ` ${k}={${x}}` : ` ${k}=${x.startsWith('{') ? x : `"${x}"`}`)).join('');
const IMPORT = (names: string) => `import {${names}} from '@robinwongm/liquid-glass';\n\n`;
const BAR = {left: 16, right: 16, bottom: 16};

const star = (s: number) => {
  const c = s / 2, pts: string[] = [];
  for (let i = 0; i < 10; i++) { const r = (i % 2 ? .215 : .49) * s, a = -Math.PI / 2 + i * Math.PI / 5; pts.push(`${(c + r * Math.cos(a)).toFixed(2)} ${(c + .03 * s + r * Math.sin(a)).toFixed(2)}`); }
  return `M${pts.join('L')}Z`;
};
const SHAPES = ['Rounded', 'Circle', 'Star', '9:41'];
const shapeLabel = (o: string) => o === '9:41' ? o : <svg role="img" aria-label={o} width="18" height="18" viewBox="0 0 18 18" style={{display: 'block'}} fill="currentColor">
  {o === 'Rounded' ? <rect x="1" y="3" width="16" height="12" rx="4" /> : o === 'Circle' ? <circle cx="9" cy="9" r="7.5" /> : <path d={star(18)} />}</svg>;
const SHAPE_OPTIONS = SHAPES.map((o) => ({value: o, label: shapeLabel(o)})), MATERIALS = [{value: 'regular', label: 'Regular'}, {value: 'clear', label: 'Clear'}];
const KNOBS = 72;
document.documentElement.classList.add('site-photos-wait');
const releasePhotos = () => document.documentElement.classList.remove('site-photos-wait');
addEventListener('scroll', releasePhotos, {once: true, capture: true});
setTimeout(releasePhotos, 12000);
function Hero({screen}: SceneProps) {
  const video = useRef<HTMLVideoElement>(null), section = useRef<HTMLElement>(null), back = useRef<HTMLDivElement>(null), group = useRef<HTMLDivElement>(null), out = useRef<HTMLDivElement>(null), hintLabel = useRef<HTMLSpanElement>(null), hint = useRef<Animation[]>([]), hintBar = useRef<HTMLSpanElement>(null);
  const narrow = !screen.regular, [amount, setAmount] = useState(0), [corner, setCorner] = useState(0), W = screen.w, H = lockHeight(screen), view = screen.h;
  const k = Math.min((narrow ? W * .66 : Math.min(W * .4, 520)) / WORDMARK.w, H * .44 / WORDMARK.h), tw = Math.round(WORDMARK.w * k), th = Math.round(WORDMARK.h * k);
  const shape = useMemo(() => scalePath(WORDMARK.d, tw / WORDMARK.w), [tw]);
  const foot = useMemo(() => lockFoot(W), [W]), noteW = narrow ? foot.note.w : Math.min(500, W - 48), noteLive = useMemo(() => ({spacing: 8, scheme: 'dark' as const, material: {size: [noteW, 24] as [number, number], progress: 1}}), [noteW]);
  const noteX = narrow ? foot.note.x : Math.round((W - noteW) / 2), actionX = noteX + foot.action.side - foot.note.x;
  const radius = useMemo((): [number, number, number, number] => [0, 0, corner, corner], [corner]);
  const hole = useMemo(() => `path(evenodd, "M0 0H${W}V${2 * H}H0Z ${continuousRectPath(0, 0, W, H, radius)}")`, [W, H, radius]);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const k = hintKeyframes(), timing = {duration: HINT_PERIOD * 1000, delay: PAUSE * 1000, iterations: Infinity};
    const a = hint.current = [hintBar.current!.animate(k.bar, timing), hintLabel.current!.animate(k.label, timing)];
    if (back.current!.style.visibility === 'hidden') a.forEach((x) => x.pause());
    return () => { a.forEach((x) => x.cancel()); hint.current = []; };
  }, []);
  useEffect(() => {
    const v = video.current!;
    v.muted = true;
    if (v.readyState >= 4) releasePhotos(); else for (const e of ['canplaythrough', 'error']) v.addEventListener(e, releasePhotos, {once: true});
  }, []);
  useLayoutEffect(() => {
    const s = section.current!.closest<HTMLElement>('.site-scroll')!, rest = s.querySelector<HTMLElement>('.site-rest')!, v = video.current!, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const open0 = !(H - s.scrollTop > SHEET.past * H);
    const st = {open: open0, q: {x: open0 ? 1 : 0, v: 0}, scale: {x: open0 ? 1 : SHEET.covered, v: 0}, run: false, last: 0, track: [] as [number, number][]};
    const loop = frameLoop(() => rest);
    const show = () => {
      const alpha = 1 - unit((st.q.x - .2) / .8), y = s.scrollTop, tall = rest.offsetHeight;
      present(group.current, {opacity: alpha < 1 ? alpha : undefined});
      back.current!.style.visibility = alpha > 0 ? '' : 'hidden';
      if (!still) { if (alpha > 0) { if (v.paused) v.play().catch(() => {}); } else if (!v.paused) v.pause(); }
      for (const a of hint.current) { if (alpha > 0) { if (a.playState === 'paused') a.play(); } else if (a.playState === 'running') a.pause(); }
      rest.style.visibility = alpha < 1 ? '' : 'hidden';
      const z = Math.abs(st.scale.x - 1) < .0005 || !(alpha < 1) ? 1 : st.scale.x, centre = view / 2 + Math.max(0, y - H);
      rest.style.transformOrigin = `50% ${centre}px`;
      rest.style.transform = z === 1 ? '' : `scale(${z})`;
      present(rest, z === 1 ? {scale: undefined, y: undefined} : {scale: [z, z], y: (centre - tall / 2) * (1 - z)});
    };
    const tick = (now: number) => {
      const dt = Math.min(.05, (now - st.last) / 1000), to = st.open ? 1 : 0, z = st.open ? 1 : SHEET.covered; st.last = now;
      spring(st.q, to, SHEET.scene, dt); spring(st.scale, z, SHEET.scale, dt);
      const done = Math.abs(st.q.x - to) < .001 && Math.abs(st.q.v) < .01 && Math.abs(st.scale.x - z) < .0005 && Math.abs(st.scale.v) < .005;
      if (done) { st.q = {x: to, v: 0}; st.scale = {x: z, v: 0}; }
      show();
      return st.run = !done;
    };
    const on = () => {
      const now = performance.now(), y = s.scrollTop;
      st.track.push([now, y]); while (st.track.length > 2 && now - st.track[0][0] > 100) st.track.shift();
      const [t0, y0] = st.track[0], vel = now > t0 ? -(y - y0) / (now - t0) * 1000 : 0, bottom = H - y;
      const presented = (vel >= SHEET.slow && bottom + SHEET.project * vel > SHEET.past * H) || bottom > H - SHEET.near;
      const open = y >= H ? true : y <= 0 ? false : st.open ? !(vel > 0 && presented) : vel < 0 && !presented;
      if (open !== st.open) {
        st.open = open;
        st.q.v = Math.max(-10, Math.min(10, -vel / H));
        if (!st.run) { st.run = true; st.last = frameNow(); loop.start(tick); }
      }
      s.toggleAttribute('data-lock-snap', y < H);
      out.current!.style.transform = `translateY(${-Math.min(y, H)}px)`;
      setAmount(Math.round(unit(4 * y / H) * 64) / 64);
      setCorner(Math.min(SHEET.corner, Math.max(0, Math.round(y))));
      if (!st.run) show();
    };
    on(); show(); s.addEventListener('scroll', on, {passive: true});
    return () => { s.removeEventListener('scroll', on); loop.stop(); present(group.current, {opacity: undefined}); present(rest, {scale: undefined, y: undefined}); s.removeAttribute('data-lock-snap'); rest.style.visibility = rest.style.transform = ''; };
  }, [H, view]);
  return (
    <>
      <section ref={section} id="glass" className="hero" style={{width: W, height: H, marginLeft: -(W - screen.column) / 2}}>
        <h1 className="site-hidden">Liquid Glass: the iOS 26 material, for React</h1>
        <GlassContainer spacing={0} live={DARK}>
          <Glass variant="text" shape={shape} aria-hidden="true" style={{position: 'absolute', left: Math.round((W - tw) / 2), top: Math.round(Math.max(narrow ? 92 : 96, H * .13)), width: tw, height: th}} />
        </GlassContainer>
        { }
        <GlassEdge radius={radius} amount={amount} style={{pointerEvents: 'auto'}} />
        <GlassContainer spacing={8} live={noteLive}>
          <Glass variant="clear" radius={23.5} className={narrow ? 'hero-note' : 'hero-note hero-note-pad'} style={{left: noteX, width: noteW, bottom: foot.note.bottom}}>
            <Glass variant="clear" radius={8.5} className="hero-note-icon"><Lens size={24} color="rgba(255, 255, 255, .92)" /></Glass>
            <span className="hero-note-title">Liquid Glass is now on the web</span>
            <span className="hero-note-body">Powered by WebGPU and <span style={{whiteSpace: 'nowrap'}}>HTML-in-Canvas.</span></span>
            <span data-lg-scheme="dark" style={{display: 'contents'}}><Vibrant tone="notification-date" className="hero-note-time">now</Vibrant></span>
          </Glass>
        </GlassContainer>
        <GlassLayer aria-hidden="true" className={narrow ? 'hero-hint' : 'hero-hint hero-hint-pad'}>
          <span ref={hintLabel} className="hero-hint-label">Swipe up to open</span>
          <span ref={hintBar} className="hero-hint-bar" style={narrow ? {width: foot.bar, marginLeft: -foot.bar / 2} : undefined} />
        </GlassLayer>
        { }
        <GlassContainer spacing={0} live={DARK}>
          <Glass variant="clear" interactive radius="circle" className="hero-action" style={{left: actionX, bottom: foot.action.bottom}}><a href={REPO} aria-label="GitHub"><GitHub size={27} /></a></Glass>
          <Glass variant="clear" interactive radius="circle" className="hero-action" style={{left: noteX + noteW - (actionX - noteX) - foot.action.size, bottom: foot.action.bottom}}><a href={NPM} aria-label="npm"><Npm size={22} /></a></Glass>
        </GlassContainer>
      </section>
      <div ref={back} className="lock-back" style={{width: W, height: H, marginTop: -H, marginLeft: -(W - screen.column) / 2}}>
        <div ref={group} data-lg-group="">
          <GlassRoot dark idiom="phone" horizontalSizeClass="compact" className="hero-screen" style={{width: W, height: H}}>
            <video ref={video} className="hero-video" src="/site/hero.mp4" poster="/site/hero.jpg" muted loop playsInline preload="auto" aria-hidden="true" />
            <div className="hero-dim" />
            <div ref={out} className="hero-out" style={{height: 2 * H, clipPath: hole}} />
          </GlassRoot>
        </div>
      </div>
    </>
  );
}
const DARK = {spacing: 0, scheme: 'dark' as const};

function Material({screen}: SceneProps) {
  const [shape, setShape] = useState('Rounded'), [material, setMaterial] = useState('regular'), k = screen.regular ? 1 : .72, px = (v: number) => Math.round(v * k), wide = screen.regular ? 480 : 400;
  const size: [number, number] = shape === 'Rounded' ? [px(280), px(176)] : shape === 'Circle' ? [px(200), px(200)] : shape === 'Star' ? [px(250), px(250)] : [px(330), Math.round(px(330) * WORDMARK.h / WORDMARK.w)];
  const text = shape === '9:41', clear = material === 'clear';
  const glassCode = text ? `${IMPORT('Glass')}// outline: the text's glyphs as SVG path data, in the box's px\n<Glass variant="text" shape={outline} style={{width: ${size[0]}, height: ${size[1]}}} />`
    : `${IMPORT('Glass')}${shape === 'Star' ? '// star: SVG path data, in the box\'s px\n' : ''}<Glass${attrs([['variant', clear ? 'clear' : undefined], ['radius', shape === 'Rounded' ? 44 : shape === 'Circle' ? 'circle' : undefined], ['shape', shape === 'Star' ? '{star}' : undefined], ['interactive', true]])} style={{width: ${size[0]}, height: ${size[1]}}} />`;
  const [spacing, setSpacing] = useState(48), d = screen.regular ? 100 : 72, w = span(screen, 2), h = screen.regular ? 440 : 360;
  const step = d + 60, up = -KNOBS / 2;
  return (
    <Section id="material" title="Material">
      <Tiles>
        <Tile w={screen.column} h={wide} photo="pebbles" name="Glass" code={glassCode}>
          {text ? <Follow key="text" size={size} home={[0, up]} variant="text" shape={scalePath(WORDMARK.d, size[0] / WORDMARK.w)} />
            : <Follow key={shape} size={size} home={[0, up]} hint="Drag me" variant={clear ? 'clear' : undefined} radius={shape === 'Circle' ? 'circle' : 44} shape={shape === 'Star' ? star(size[0]) : undefined} interactive />}
          <div className="stage-knobs">
            <Glass radius={22} className="stage-knob"><Picker options={SHAPE_OPTIONS} selection={shape} onChange={setShape} width={screen.regular ? 216 : 172} aria-label="Shape" /></Glass>
            <Glass radius={22} className="stage-knob"><Picker options={MATERIALS} selection={material} onChange={setMaterial} disabled={text} aria-label="Material" /></Glass>
          </div>
        </Tile>
        <Tile w={w} h={h} name="GlassContainer" photo="shoreline"
          code={`${IMPORT('Glass, GlassContainer')}<GlassContainer spacing={${spacing}}>\n  <Glass radius="circle" style={{width: ${d}, height: ${d}}} />\n  <Glass radius="circle" style={{width: ${d}, height: ${d}}} />\n  <Glass radius="circle" style={{width: ${d}, height: ${d}}} />\n</GlassContainer>`}>
          <GlassContainer spacing={spacing} animation={null}>
            <Glass radius="circle" className="stage-piece" style={{left: `calc(50% - ${step + d / 2}px)`, top: `calc(50% - ${d / 2 - up}px)`, width: d, height: d}} />
            <Glass radius="circle" className="stage-piece" style={{left: `calc(50% + ${step - d / 2}px)`, top: `calc(50% - ${d / 2 - up}px)`, width: d, height: d}} />
            <Follow size={[d, d]} home={[0, up]} hint="Drag" radius="circle" interactive />
          </GlassContainer>
          <div className="stage-knobs">
            <Glass radius={22} className="stage-knob stage-knob-row"><Vibrant tone="secondary-label">Spacing</Vibrant>
              <Slider value={spacing / 96} onChange={(v) => setSpacing(Math.round(v * 96))} aria-label="Spacing" style={{width: screen.regular ? 180 : 150}} /><Vibrant tone="label" className="stage-knob-value">{spacing}</Vibrant></Glass>
          </div>
        </Tile>
        <Tile w={w} h={h} name="Vibrant" photo="tide" dim={.3} screen={{dark: true}}
          code={`${IMPORT('Glass, Vibrant')}<Glass radius={28} variant="clear">\n  <Vibrant tone="label">Label</Vibrant>\n  <Vibrant tone="secondary-label">Secondary Label</Vibrant>\n  <Vibrant tone="tab-label">Vibrant</Vibrant>\n  <Vibrant tone="blue">Blue</Vibrant>\n</Glass>`}>
          <Center>
            <Glass radius={28} variant="clear" style={{width: 250, height: 152}}>
              <div className="stage-vibrant">
                <Vibrant tone="label">Label</Vibrant>
                <Vibrant tone="secondary-label">Secondary Label</Vibrant>
                <Vibrant tone="tab-label">Vibrant</Vibrant>
                <Vibrant tone="blue">Blue</Vibrant>
              </div>
            </Glass>
          </Center>
        </Tile>
      </Tiles>
    </Section>
  );
}

const RANGES = ['Day', 'Week', 'Month'];
function Controls({screen}: SceneProps) {
  const [wifi, setWifi] = useState(true), [level, setLevel] = useState(.5), [range, setRange] = useState('Week'), [done, setDone] = useState(false);
  const w = span(screen, 2), h = screen.regular ? 440 : 360, panel = Math.min(340, w - 32);
  return (
    <Section id="controls" title="Controls">
      <Tiles>
        <Tile w={w} h={h} name="Toggle, Slider, Picker" photo="moons"
          code={`${IMPORT('Picker, Slider, Toggle')}<Toggle checked={on} onChange={setOn} aria-label="Wi-Fi" />\n<Slider value={value} onChange={setValue} aria-label="Brightness" />\n<Picker options={['Day', 'Week', 'Month'].map((v) => ({value: v, label: v}))}\n  selection={range} onChange={setRange} aria-label="Range" />`}>
          <Center>
            <Glass radius={34} className="stage-panel" style={{width: panel}}>
              <div className="stage-panel-row"><Vibrant tone="label">Wi-Fi</Vibrant><Toggle checked={wifi} onChange={setWifi} aria-label="Wi-Fi" /></div>
              <div className="stage-panel-row"><Vibrant tone="secondary-label"><Sun size={18} /></Vibrant><Slider value={level} onChange={setLevel} aria-label="Brightness" style={{width: panel - 118}} /><Vibrant tone="secondary-label"><Sun size={26} /></Vibrant></div>
              <div className="stage-panel-row"><Picker options={RANGES.map((o) => ({value: o, label: o}))} selection={range} onChange={setRange} width={panel - 40} aria-label="Range" /></div>
            </Glass>
          </Center>
        </Tile>
        <Tile w={w} h={h} name="Button" photo="eucalyptus"
          code={`${IMPORT('Button, GlassContainer')}// The same glassId across the change: Done morphs into the check.\n<GlassContainer spacing={8}>\n  <Button glassId="cancel">Cancel</Button>\n  {done\n    ? <Button variant="prominent" border="circle" icon={<Check />} aria-label="Undo" glassId="done" onClick={() => setDone(false)} />\n    : <Button variant="prominent" glassId="done" onClick={() => setDone(true)}>Done</Button>}\n</GlassContainer>`}>
          <Center>
            <GlassContainer spacing={8}><div className="stage-row">
              <Button glassId="cancel">Cancel</Button>
              {done ? <Button key="check" variant="prominent" border="circle" icon={<Check size={24} />} aria-label="Undo" glassId="done" onClick={() => setDone(false)} />
                : <Button key="done" variant="prominent" glassId="done" onClick={() => setDone(true)}>Done</Button>}
              <Button border="circle" icon={<Heart size={24} />} aria-label="Favourite" />
            </div></GlassContainer>
          </Center>
        </Tile>
      </Tiles>
    </Section>
  );
}

const TABS = [['lakes', 'Lakes', 'louise'], ['coast', 'Coast', 'headland'], ['fields', 'Fields', 'sunflowers']];
const PLACES = ['Bluffs', 'Canyon', 'Coast', 'Headland', 'Highlands', 'Lake Louise', 'Meadow', 'Mirror Lake', 'Moraine Lake', 'Sea Cliff', 'Seceda', 'Sunflowers'];
const LIBRARY = ['canyon', 'kirkjufell', 'coast', 'sakura', 'moraine', 'highlands', 'seceda', 'pagoda', 'headland', 'mirror', 'blacksand', 'meadow', 'louise', 'gion', 'seacliff', 'bluffs', 'moonhouse', 'mist',
  'poppies', 'alley', 'timessq'];
const CHAIN = {overscrollBehaviorY: 'auto'} as const;
function Bars({dark, screen}: SceneProps) {
  const [editing, setEditing] = useState(false);
  const [q, setQ] = useState(''), found = PLACES.filter((p) => p.toLowerCase().includes(q.trim().toLowerCase()));
  const w = span(screen, 2), h = screen.regular ? 520 : 440;
  return (
    <Section id="bars" title="Bars">
      <Tiles>
        <Device w={w} h={h} dark={dark} name="Toolbar"
          code={`${IMPORT('Toolbar, ToolbarGroup, ToolbarItem, ToolbarSpacer')}<Toolbar>\n  {editing ? <>\n    <ToolbarGroup>\n      <ToolbarItem icon={<Share />} aria-label="Share" />\n      <ToolbarItem icon={<Trash />} aria-label="Delete" />\n    </ToolbarGroup>\n    <ToolbarSpacer flexible />\n    <ToolbarGroup><ToolbarItem prominent onClick={done}>Done</ToolbarItem></ToolbarGroup>\n  </> : <>\n    <ToolbarGroup><ToolbarItem onClick={select}>Select</ToolbarItem></ToolbarGroup>\n    <ToolbarSpacer flexible />\n    <ToolbarGroup><ToolbarItem icon={<Plus />} aria-label="Add" /></ToolbarGroup>\n  </>}\n</Toolbar>`}>
          {() => <ScrollView style={CHAIN} bars={<Toolbar style={BAR}>{editing ? [
            <ToolbarGroup key="a"><ToolbarItem key="share" icon={<Share />} aria-label="Share" /><ToolbarItem key="trash" icon={<Trash />} aria-label="Delete" /></ToolbarGroup>,
            <ToolbarSpacer key="s" flexible />,
            <ToolbarGroup key="b"><ToolbarItem key="done" prominent onClick={() => setEditing(false)}>Done</ToolbarItem></ToolbarGroup>,
          ] : [
            <ToolbarGroup key="a"><ToolbarItem key="select" onClick={() => setEditing(true)}>Select</ToolbarItem></ToolbarGroup>,
            <ToolbarSpacer key="s" flexible />,
            <ToolbarGroup key="b"><ToolbarItem key="add" icon={<Plus />} aria-label="Add" /></ToolbarGroup>,
          ]}</Toolbar>}>
            <div className="stage-grid">{LIBRARY.map((n) => <div key={n} style={{backgroundImage: `url(${thumbURL(n)})`}} />)}</div>
          </ScrollView>}
        </Device>
        <Device w={w} h={h} dark={dark} name="SearchBar" code={`${IMPORT('SearchBar')}<SearchBar text={query} onTextChange={setQuery} prompt="Places" />`}>
          {() => <ScrollView style={CHAIN} bars={<SearchBar text={q} onTextChange={setQ} prompt="Places" style={BAR} />}>
            <div className="stage-places">{found.length ? found.map((p) => <div key={p}>{p}</div>) : <p className="site-muted">No Results</p>}</div>
          </ScrollView>}
        </Device>
      </Tiles>
    </Section>
  );
}

const PLACE_PHOTO: Record<string, string> = {'Lake Louise': 'louise', 'Mirror Lake': 'mirror', 'Moraine Lake': 'moraine', 'Sea Cliff': 'seacliff'};
const placePhoto = (p: string) => PLACE_PHOTO[p] ?? p.toLowerCase();
const ALBUMS: {name: string; icon: ReactNode; cover: string; section: string}[] = [
  {name: 'All Photos', icon: <Grid size={22} />, cover: 'louise', section: 'Library'}, {name: 'Favorites', icon: <Heart size={22} />, cover: 'sakura', section: 'Library'},
  {name: 'Places', icon: <Place size={22} />, cover: 'seceda', section: 'Library'},
  {name: 'Coast', icon: <Album size={22} />, cover: 'headland', section: 'Albums'}, {name: 'Mountains', icon: <Album size={22} />, cover: 'moraine', section: 'Albums'},
  {name: 'Flowers', icon: <Album size={22} />, cover: 'poppies', section: 'Albums'},
];
function Navigation({dark, screen}: SceneProps) {
  const [path, setPath] = useState<string[]>([]), [q, setQ] = useState(''), found = PLACES.filter((p) => p.toLowerCase().includes(q.trim().toLowerCase()));
  const [album, setAlbum] = useState(0), [columns, setColumns] = useState<SplitVisibility>('automatic'), a = ALBUMS[album];
  const rows = (section: string) => ALBUMS.map((x, i) => x.section === section ? <SidebarItem key={x.name} icon={x.icon} selected={album === i} onSelect={() => setAlbum(i)}>{x.name}</SidebarItem> : null);
  const [tab, setTab] = useState('lakes'), icons = [<House />, <Grid />, <Stack />], [tq, setTq] = useState(''), hits = PLACES.filter((p) => p.toLowerCase().includes(tq.trim().toLowerCase()));
  const results = <div className="stage-places stage-places-tab">{hits.length ? hits.map((p) => <div key={p}>{p}</div>) : <p className="site-muted">No Results</p>}</div>;
  const page = ([value, title, photo]: string[], i: number) => <Tab key={value} value={value} title={title} icon={icons[i]}><div className="tile-back tile-square" style={{backgroundImage: backdrop(photo)}} /></Tab>;
  const slides: Slide[] = [
    {id: 'tabs', name: 'TabView', both: true,
      code: `${IMPORT('Tab, TabSection, TabView')}<TabView selection={tab} onSelectionChange={setTab} sidebarAdaptable\n  searchText={query} onSearchTextChange={setQuery}>\n  <Tab value="lakes" title="Lakes" icon={<House />}>…</Tab>\n  <TabSection title="Collections">\n    <Tab value="coast" title="Coast" icon={<Grid />}>…</Tab>\n    <Tab value="fields" title="Fields" icon={<Stack />}>…</Tab>\n  </TabSection>\n  <Tab value="search" role="search" title="Search">…</Tab>\n</TabView>`,
      app: (pad) => (
        <TabView selection={tab} onSelectionChange={setTab} sidebarAdaptable={pad} searchText={tq} onSearchTextChange={setTq} searchPrompt="Places">
          {page(TABS[0], 0)}
          <TabSection title="Collections">{TABS.slice(1).map((t, i) => page(t, i + 1))}</TabSection>
          { }
          <Tab value="search" role="search" title="Search">
            { }
            {pad ? <NavigationStack><NavigationPage background="var(--site-bg)" contentTop={54} toolbar={<SearchBar text={tq} onTextChange={setTq} prompt="Places" />}><div style={{height: 46}} />{results}</NavigationPage></NavigationStack>
              : <div style={{paddingTop: 62}}>{results}</div> }
          </Tab>
        </TabView>)},
    {id: 'stack', name: 'NavigationStack', both: true,
      code: `${IMPORT('NavigationPage, NavigationStack, SearchBar')}<NavigationStack path={path} onPathChange={setPath}\n  destination={(place) => <NavigationPage title={place}>…</NavigationPage>}>\n  <NavigationPage title="Places" titleDisplayMode="large"\n    search={<SearchBar text={query} onTextChange={setQuery} />}>\n    {places.map((place) => <button key={place} onClick={() => setPath([place])}>{place}</button>)}\n  </NavigationPage>\n</NavigationStack>`,
      app: () => (
        <NavigationStack path={path} onPathChange={setPath} destination={(place) => (
          <NavigationPage title={place} background="var(--site-bg)" trailing={<ToolbarGroup><ToolbarItem icon={<Share />} aria-label="Share" /></ToolbarGroup>}>
            <div className="stage-place"><div style={{backgroundImage: `url(${photoURL(placePhoto(place))})`}} /><b>{place}</b><span>{PLACES.indexOf(place) + 1} of {PLACES.length}</span></div>
          </NavigationPage>)}>
          <NavigationPage title="Places" titleDisplayMode="large" background="var(--site-bg)" search={<SearchBar text={q} onTextChange={setQ} prompt="Search" />}>
            <div className="stage-rows">{found.length ? found.map((p) => <button key={p} type="button" onClick={() => setPath([p])}>
              <i style={{backgroundImage: `url(${thumbURL(placePhoto(p))})`}} /><span>{p}</span><ChevronRight size={18} /></button>) : <p className="site-muted">No Results</p>}</div>
          </NavigationPage>
        </NavigationStack>)},
    {id: 'split', name: 'NavigationSplitView', both: true, start: 'pad',
      code: `${IMPORT('BackgroundExtension, NavigationPage, NavigationSplitView, SidebarItem, SidebarList, SidebarSection')}// Columns at regular width, one stack at compact width.\n<NavigationSplitView\n  sidebar={<NavigationPage title="Library">\n    <SidebarList>\n      <SidebarSection title="Library">\n        <SidebarItem icon={<Grid />} selected={album === 'all'} onSelect={() => setAlbum('all')}>All Photos</SidebarItem>\n        …\n      </SidebarSection>\n    </SidebarList>\n  </NavigationPage>}\n  detail={<NavigationPage title="All Photos">\n    <BackgroundExtension><img src={cover} alt="" /></BackgroundExtension>\n    …\n  </NavigationPage>} />`,
      app: () => (
        <NavigationSplitView columnVisibility={columns} onColumnVisibilityChange={setColumns}
          sidebar={<NavigationPage title="Library"><SidebarList><SidebarSection title="Library">{rows('Library')}</SidebarSection><SidebarSection title="Albums">{rows('Albums')}</SidebarSection></SidebarList></NavigationPage>}
          detail={<NavigationPage title={a.name} background="var(--site-bg)" trailing={<ToolbarGroup><ToolbarItem icon={<Share />} aria-label="Share" /></ToolbarGroup>}>
            <BackgroundExtension><div className="stage-cover" style={{backgroundImage: `url(${photoURL(a.cover)})`}} /></BackgroundExtension>
            <div className="stage-grid stage-grid-wide">{LIBRARY.map((_, i) => LIBRARY[(i + album * 4) % LIBRARY.length]).map((n) => <div key={n} style={{backgroundImage: `url(${thumbURL(n)})`}} />)}</div>
          </NavigationPage>} />)},
  ];
  return <Band id="navigation" title="Navigation" slides={slides} dark={dark} screen={screen} />;
}

function Menus({dark, screen}: SceneProps) {
  const [sort, setSort] = useState('Name'), [range, setRange] = useState<Range | null>(null), text = useRef<HTMLParagraphElement>(null);
  const read = () => { const s = getSelection(); setRange(s && !s.isCollapsed && s.rangeCount && text.current!.contains(s.anchorNode) ? s.getRangeAt(0).cloneRange() : null); };
  const w = span(screen, 2), h = screen.regular ? 340 : 280;
  return (
    <Section id="menus" title="Menus">
      <Tiles>
        <Device w={screen.column} h={screen.regular ? 440 : 400} both start="pad" dark={dark} name="Menu"
          code={`${IMPORT('Menu, MenuDivider, MenuItem, MenuSubmenu')}<Menu label="Sort">\n  <MenuItem checked={sort === 'Name'} onSelect={() => setSort('Name')}>Name</MenuItem>\n  <MenuItem checked={sort === 'Date'} onSelect={() => setSort('Date')}>Date</MenuItem>\n  <MenuDivider />\n  <MenuSubmenu title="Move to" icon={<Folder />}>\n    <MenuItem>Documents</MenuItem>\n    <MenuItem>Desktop</MenuItem>\n  </MenuSubmenu>\n</Menu>`}>
          {() => <>
            <div className="tile-back tile-square" style={{backgroundImage: backdrop('ridges')}} />
            <Center><Menu label="Sort" safeArea={SAFE}>
              {['Name', 'Date', 'Size'].map((k) => <MenuItem key={k} checked={sort === k} onSelect={() => setSort(k)}>{k}</MenuItem>)}
              <MenuDivider />
              <MenuSubmenu title="Move to" icon={<Folder />}><MenuItem>Documents</MenuItem><MenuItem>Desktop</MenuItem></MenuSubmenu>
            </Menu></Center>
          </>}
        </Device>
        <Tile w={w} h={h} name="ContextMenu" hint="Touch and hold"
          code={`${IMPORT('ContextMenu, MenuItem')}<ContextMenu menu={<>\n  <MenuItem icon={<Copy />}>Copy</MenuItem>\n  <MenuItem icon={<Share />}>Share…</MenuItem>\n  <MenuItem icon={<Trash />} destructive>Delete</MenuItem>\n</>}>\n  <img src="photo.jpg" />\n</ContextMenu>`}>
          <Center><ContextMenu safeArea={SAFE} menu={<>
            <MenuItem icon={<Copy />}>Copy</MenuItem>
            <MenuItem icon={<Share size={22} />}>Share…</MenuItem>
            <MenuItem icon={<Trash size={22} />} destructive>Delete</MenuItem>
          </>}><div className="stage-photo" style={{backgroundImage: backdrop('moraine')}} /></ContextMenu></Center>
        </Tile>
        <Tile w={w} h={h} name="EditMenu"
          code={`${IMPORT('EditMenu')}<EditMenu open={!!range} onOpenChange={close} source={range}\n  actions={[{label: 'Copy', onSelect: copy}, {label: 'Look Up'}, {label: 'Share…'}]} />`}>
          <Center><p ref={text} className="stage-select" onPointerUp={() => requestAnimationFrame(read)}>Select this text.</p></Center>
        </Tile>
      </Tiles>
      <EditMenu open={!!range} onOpenChange={(o) => { if (!o) setRange(null); }} source={range ?? {x: 0, y: 0, w: 0, h: 0}} safeArea={SAFE}
        actions={[{label: 'Copy', onSelect: () => navigator.clipboard?.writeText(String(range)).catch(() => {})}, {label: 'Look Up'}, {label: 'Share…'}]} />
    </Section>
  );
}

const SCREENS: Record<Kind, {w: number; h: number; corner: number}> = {phone: {w: 402, h: 874, corner: 62}, pad: {w: 1210, h: 834, corner: 18}};
function DeviceScreen({kind = 'phone', dark, scale = 1, inert, children}: {kind?: Kind; dark: boolean; scale?: number; inert?: boolean; children: ReactNode}) {
  const S = SCREENS[kind], pad = kind === 'pad', device = useRef<HTMLDivElement>(null), w = Math.round(S.w * scale), h = Math.round(S.h * scale);
  useLayoutEffect(() => { const el = device.current; present(el, {scale: scale === 1 ? undefined : [scale, scale]}); return () => present(el, {scale: undefined}); }, [scale]);
  return (
    <div className="site-phone" inert={inert} style={{position: 'relative', width: w, height: h}}>
      <div ref={device} className="site-device" style={{position: 'absolute', left: (w - S.w) / 2, top: (h - S.h) / 2, width: S.w, height: S.h, transform: scale === 1 ? undefined : `scale(${scale})`}}><div className="device"><div className="display" style={{borderRadius: S.corner}}>
        {children == null || children === false
          ? <div className={`screen${dark ? ' dark' : ''}`} style={{width: S.w, height: S.h, borderRadius: S.corner}} />
          : <GlassRoot dark={dark} idiom={kind} horizontalSizeClass={pad ? 'regular' : 'compact'} radius={S.corner} className={`screen${dark ? ' dark' : ''}`} style={{width: S.w, height: S.h}}>
            <BarFrame.Provider value={null}>{children}</BarFrame.Provider>{ }
            {!pad && <GlassLayer aria-hidden className="island" style={{zIndex: 999}} />}
          </GlassRoot>}
      </div></div></div>
    </div>
  );
}
function AlbumSheet({open, onOpenChange, regular}: {open: boolean; onOpenChange: (o: boolean) => void; regular: boolean}) {
  const [shared, setShared] = useState(true), [order, setOrder] = useState('Newest'), [w, setW] = useState(0), watch = useRef<ResizeObserver | null>(null);
  const measure = (el: HTMLDivElement | null) => { watch.current?.disconnect(); watch.current = null; if (!el) return; watch.current = new ResizeObserver(() => setW(el.clientWidth)); watch.current.observe(el); };
  return (
    <Sheet open={open} onOpenChange={onOpenChange} detents={['large']} safeArea={regular ? NONE : TOP}>
      <NavigationStack>
        <NavigationPage title="New Album" background="var(--site-bg)" contentTop={64}
          leading={<ToolbarGroup><ToolbarItem onClick={() => onOpenChange(false)}>Cancel</ToolbarItem></ToolbarGroup>}
          trailing={<ToolbarGroup><ToolbarItem style={{fontWeight: 600}} onClick={() => onOpenChange(false)}>Save</ToolbarItem></ToolbarGroup>}>
          <div className="site-form">
            <div className="site-form-rows">
              <div className="site-form-row"><span>Title</span><span className="site-muted">Lakes</span></div>
              <div className="site-form-row"><span>Shared Album</span><Toggle checked={shared} onChange={setShared} aria-label="Shared Album" /></div>
              <div className="site-form-seg" ref={measure}>{w > 0 && <Picker options={['Newest', 'Oldest'].map((x) => ({value: x, label: x}))} selection={order} onChange={setOrder} width={w} aria-label="Sort" />}</div>
            </div>
          </div>
        </NavigationPage>
      </NavigationStack>
    </Sheet>
  );
}
const NONE: [number, number, number, number] = [0, 0, 0, 0], TOP: [number, number, number, number] = [20, 0, 0, 0];
function Presentations({dark, screen}: SceneProps) {
  const [sheet, setSheet] = useState(false), [alert, setAlert] = useState(false), [rename, setRename] = useState(false), [albumName, setAlbumName] = useState('Summer'), [draft, setDraft] = useState('Summer'), [dialog, setDialog] = useState(false), [popover, setPopover] = useState(false), [form, setForm] = useState(false);
  const trash = useRef<HTMLDivElement>(null), info = useRef<HTMLDivElement>(null);
  const half = span(screen, 2), h = screen.regular ? 300 : 240;
  return (
    <Section id="presentations" title="Presentations">
      <Tiles>
        <Device w={screen.column} h={screen.regular ? 640 : 560} both dark={dark} name="Sheet, Popover"
          code={`${IMPORT('NavigationPage, NavigationStack, Popover, Sheet')}<Sheet open={open} onOpenChange={setOpen} detents={['medium', 'large']}>\n  …\n</Sheet>\n\n// A sheet at compact width.\n<Popover open={open} onOpenChange={setOpen} anchor={button}>\n  …\n</Popover>\n\n// Large only: a floating form at regular width. A NavigationStack inside brings its own bar.\n<Sheet open={open} onOpenChange={setOpen} detents={['large']}>\n  <NavigationStack>\n    <NavigationPage title="New Album"\n      leading={<ToolbarGroup><ToolbarItem onClick={close}>Cancel</ToolbarItem></ToolbarGroup>}\n      trailing={<ToolbarGroup><ToolbarItem onClick={save}>Save</ToolbarItem></ToolbarGroup>}>\n      …\n    </NavigationPage>\n  </NavigationStack>\n</Sheet>`}>
          {(pad) => <>
            <div className="tile-back tile-square" style={{backgroundImage: backdrop('surf')}} />
            <Center><div className="stage-row">
              <Button onClick={() => setSheet(true)}>Sheet</Button>
              <div ref={info}><Button onClick={() => setPopover(true)}>Popover</Button></div>
              <Button onClick={() => setForm(true)}>Form</Button>
            </div></Center>
            <Sheet open={sheet} onOpenChange={setSheet} detents={['medium', 'large']} safeArea={pad ? NONE : TOP}>
              <div className="site-sheet"><b>Sheet</b><span>Drag it up, down, or away.</span></div>
            </Sheet>
            <Popover open={popover} onOpenChange={setPopover} anchor={info} safeArea={pad ? SAFE : TOP} aria-label="A popover">
              <div className="site-popover"><b>A popover</b><span>Anything can go in here.</span></div>
            </Popover>
            <AlbumSheet open={form} onOpenChange={setForm} regular={pad} />
          </>}
        </Device>
        <Tile w={half} h={h} name="Alert"
          code={`${IMPORT('Alert')}<Alert open={open} onOpenChange={setOpen} title="Delete this photo?" message="This can't be undone."\n  actions={[{label: 'Cancel', role: 'cancel'}, {label: 'Delete', role: 'destructive', onSelect: remove}]} />\n\n// With a text field.\n<Alert open={open} onOpenChange={setOpen} title="Rename Album"\n  fields={[{placeholder: 'Name', value: name, onChange: setName}]}\n  actions={[{label: 'Cancel', role: 'cancel'}, {label: 'Save', onSelect: save}]} />`}>
          <Center><div className="stage-row"><Button onClick={() => setAlert(true)}>Delete…</Button><Button onClick={() => { setDraft(albumName); setRename(true); }}>Rename {albumName}…</Button></div></Center>
        </Tile>
        <Tile w={half} h={h} name="ConfirmationDialog"
          code={`${IMPORT('ConfirmationDialog')}<ConfirmationDialog open={open} onOpenChange={setOpen} anchor={button}\n  actions={[{label: 'Delete Photo', role: 'destructive', onSelect: remove}, {label: 'Cancel', role: 'cancel'}]} />`}>
          <Center><div ref={trash}><Button border="circle" icon={<Trash />} aria-label="Delete" onClick={() => setDialog(true)} /></div></Center>
        </Tile>
      </Tiles>
      <Over>
        <Alert open={alert} onOpenChange={setAlert} title="Delete this photo?" message="This can't be undone." safeArea={SAFE} actions={[{label: 'Cancel', role: 'cancel'}, {label: 'Delete', role: 'destructive'}]} />
        <Alert open={rename} onOpenChange={setRename} title="Rename Album" safeArea={SAFE} fields={[{placeholder: 'Name', value: draft, onChange: setDraft}]}
          actions={[{label: 'Cancel', role: 'cancel'}, {label: 'Save', onSelect: () => { if (draft.trim()) setAlbumName(draft.trim()); }}]} />
        <ConfirmationDialog open={dialog} onOpenChange={setDialog} anchor={trash} safeArea={SAFE} actions={[{label: 'Delete Photo', role: 'destructive'}, {label: 'Cancel', role: 'cancel'}]} />
      </Over>
    </Section>
  );
}

type Slide = {id: string; name: string; dark?: boolean; both?: boolean; start?: Kind; code?: string; app: (pad: boolean) => ReactNode};
const ROW = {k: 170, c: 26, dim: .62, slop: 8};
function Band({id, title, slides, dark, screen}: {id: string; title: string; slides: Slide[]; dark: boolean; screen: Screen}) {
  const n = slides.length, [at, setAt] = useState(0), [near, setNear] = useState(false), [seen, setSeen] = useState(1), seenNow = useRef(1), [fits, setFits] = useState(true);
  const [own, setOwn] = useState<Kind[]>(() => slides.map((s) => s.start ?? 'phone'));
  const kinds = slides.map((s, i): Kind => (screen.regular && s.both && own[i] === 'pad' ? 'pad' : 'phone'));
  const stage = useRef<HTMLDivElement>(null), track = useRef<HTMLDivElement>(null), pos = useRef(0), to = useRef<(i: number) => void>(() => {}), dragged = useRef(false);
  const top = screen.regular ? 72 : 64, foot = screen.regular ? 76 : 68, room = screen.h - top - foot, gap = screen.regular ? 48 : 12;
  const ks = kinds.map((k) => (k === 'pad' ? Math.max(.4, Math.min(1, room / SCREENS.pad.h, (screen.w - 80) / SCREENS.pad.w))
    : Math.max(.5, Math.min(1, room / SCREENS.phone.h, (screen.w - (screen.regular ? 0 : 56)) / SCREENS.phone.w))));
  const ws = kinds.map((k, i) => Math.round(SCREENS[k].w * ks[i])), hs = kinds.map((k, i) => Math.round(SCREENS[k].h * ks[i]));
  const lefts = ws.reduce<number[]>((l, _, i) => [...l, i ? l[i - 1] + ws[i - 1] + gap : 0], []), half = (i: number) => Math.round(ws[i] / 2);
  const stops = lefts.map((l, i) => l + half(i) - half(0)), layout = `${ws.join()} ${gap} ${screen.w}`;
  const tall = Math.max(screen.h, top + Math.max(...hs) + foot), bleed = (screen.w - screen.column) / 2, cx = Math.round(screen.w / 2);
  const kept = (i: number) => i === at || (near && ((screen.regular && kinds[i] === 'phone') || (seen >> i & 1) === 1));
  useEffect(() => {
    const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { setNear(true); io.disconnect(); } }, {root: stage.current!.closest('.site-scroll'), rootMargin: '100% 0px'});
    io.observe(stage.current!); return () => io.disconnect();
  }, []);
  useLayoutEffect(() => {
    const name = track.current!.querySelector<HTMLElement>('.apps-title')!, ro = new ResizeObserver(() => setFits(cx - half(0) >= name.offsetWidth + 56 + 20));
    ro.observe(name); return () => ro.disconnect();
  }, [layout, title]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const st = stage.current!, tr = track.current!, loop = frameLoop(() => tr), slots = [...tr.querySelectorAll<HTMLElement>('.apps-slot')], name = tr.querySelector<HTMLElement>('.apps-title')!;
    const names = [...tr.querySelectorAll<HTMLElement>('.apps-name-at')];
    const frames = [...tr.querySelectorAll<HTMLElement>('.apps-slot > .site-phone')];
    const s = {x: pos.current, v: 0, to: Math.round(pos.current), last: 0, run: false, held: -1, from: [0, 0, 0], drag: false, pts: [] as [number, number][], quiet: 0};
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const seg = (x: number) => Math.max(0, Math.min(n - 2, Math.floor(x)));
    const step = (x: number) => (n < 2 ? ws[0] + gap : stops[seg(x) + 1] - stops[seg(x)]);
    const place = (x: number) => (n < 2 ? x * step(x) : stops[seg(x)] + step(x) * (x - seg(x)));
    const index = (p: number) => { if (n < 2) return p / step(0); let i = 0; while (i < n - 2 && p > stops[i + 1]) i++; return i + (p - stops[i]) / (stops[i + 1] - stops[i]); };
    const draw = () => {
      const px = -place(s.x); pos.current = s.x;
      let m = 1 << Math.round(s.to);
      for (let i = 0; i < n; i++) { const l = cx - half(0) + lefts[i] + px; if (Math.min(screen.w, l + ws[i]) - Math.max(0, l) > (kinds[i] === 'pad' ? 200 : 60)) m |= 1 << i; }
      if (m !== seenNow.current) setSeen(seenNow.current = m);
      present(tr, {x: px || undefined}); tr.style.transform = px ? `translateX(${px}px)` : '';
      name.style.opacity = String(1 - Math.min(1, Math.abs(s.x)));
      slots.forEach((el, i) => { const o = 1 - ROW.dim * Math.min(1, Math.abs(i - s.x)); present(el, {opacity: o < .999 ? o : undefined}); frames[i].style.opacity = o < .999 ? String(o) : '';
        names[i].toggleAttribute('data-lg-hidden', Math.abs(i - s.x) < .5); });
    };
    const tick = (now: number) => {
      const dt = Math.min(.05, (now - s.last) / 1000); s.last = now;
      for (let t = dt; t > 0; t -= .004) { const d = Math.min(.004, t); s.v += (-ROW.k * (s.x - s.to) - ROW.c * s.v) * d; s.x += s.v * d; }
      const done = still || (Math.abs(s.x - s.to) < .0005 && Math.abs(s.v) < .005);
      if (done) { s.x = s.to; s.v = 0; }
      draw(); return s.run = !done;
    };
    const go = () => { if (!s.run) { s.run = true; s.last = frameNow(); loop.start(tick); } };
    to.current = (i) => { s.to = i; go(); };
    const hold = (x: number) => { s.x = s.to = x; s.v = 0; go(); };
    const down = (e: PointerEvent) => {
      if (e.button || s.held !== -1 || (e.target as Element).closest('.site-phone')) return;
      s.held = e.pointerId; s.from = [e.clientX, e.clientY, s.x]; s.drag = false; s.pts = [[e.timeStamp, e.clientX]]; dragged.current = false;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== s.held) return;
      const dx = e.clientX - s.from[0], dy = e.clientY - s.from[1];
      if (!s.drag) { if (Math.abs(dx) < ROW.slop || Math.abs(dx) < Math.abs(dy)) return; s.drag = dragged.current = true; st.setPointerCapture(e.pointerId); }
      const x = index(place(s.from[2]) - (dx - Math.sign(dx) * ROW.slop));
      s.pts.push([e.timeStamp, e.clientX]); if (s.pts.length > 6) s.pts.shift();
      hold(x < 0 ? x / 3 : x > n - 1 ? n - 1 + (x - n + 1) / 3 : x);
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== s.held) return;
      s.held = -1; if (!s.drag) return;
      const [t0, x0] = s.pts[0], [t1, x1] = s.pts[s.pts.length - 1], v = t1 > t0 ? (x1 - x0) / (t1 - t0) * 1000 : 0, from = Math.round(s.from[2]), pitch = step(s.x);
      const next = Math.max(0, Math.min(n - 1, Math.max(from - 1, Math.min(from + 1, Math.round(s.x - v * .3 / pitch)))));
      s.drag = false; s.v = -v / pitch; s.to = next; go(); setAt(next); setTimeout(() => { dragged.current = false; });
    };
    const wheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault(); hold(Math.max(0, Math.min(n - 1, s.x + e.deltaX / step(s.x))));
      clearTimeout(s.quiet); s.quiet = window.setTimeout(() => { const i = Math.round(s.x); s.to = i; go(); setAt(i); }, 110);
    };
    st.addEventListener('pointerdown', down); st.addEventListener('pointermove', move); st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
    st.addEventListener('wheel', wheel, {passive: false});
    draw();
    return () => {
      st.removeEventListener('pointerdown', down); st.removeEventListener('pointermove', move); st.removeEventListener('pointerup', up); st.removeEventListener('pointercancel', up);
      st.removeEventListener('wheel', wheel); clearTimeout(s.quiet); loop.stop(); present(tr, {x: undefined}); for (const el of slots) present(el, {opacity: undefined}); for (const el of frames) el.style.opacity = '';
    };
  }, [layout, n]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { to.current(at); }, [at, layout]);
  const key = (e: ReactKeyboardEvent<HTMLElement>, i: number) => {
    const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0, to = Math.max(0, Math.min(n - 1, i + d));
    if (d) { e.preventDefault(); setAt(to); (e.currentTarget.parentElement!.children[to] as HTMLElement).focus(); }
  };
  const live = slides[at];
  return (
    <section ref={stage} className="apps-band" role="group" aria-roledescription="carousel" aria-labelledby={`${id}-name`}
      style={{width: Math.ceil(screen.w) + 1, marginLeft: -Math.ceil(bleed), height: tall}}>
      <div id={id} style={{position: 'absolute', top: screen.regular ? 108 : 84}} />
      { }
      <div ref={track} className="apps-track" style={{left: cx - half(0) + Math.ceil(bleed) - bleed, top: 0, width: lefts[n - 1] + ws[n - 1], height: tall}}>
        {slides.map((sl, i) => (
          <div key={sl.id} className="apps-slot" role="group" aria-roledescription="slide" aria-label={sl.name} data-live={i === at ? '' : undefined}
            style={{left: lefts[i], top: top + Math.round((tall - top - foot - hs[i]) / 2), width: ws[i], height: hs[i]}}
            onClick={() => { if (i !== at && !dragged.current) setAt(i); }}>{ }
            {i === 0 && <h2 id={`${id}-name`} className="apps-title" data-out={fits ? undefined : ''}>{title}</h2>}
            <DeviceScreen kind={kinds[i]} dark={sl.dark ?? dark} scale={ks[i]} inert={i !== at}>{kept(i) ? sl.app(kinds[i] === 'pad') : null}</DeviceScreen>
            { }
            <div className="apps-name-at" aria-hidden="true"><Glass radius="capsule" className="apps-name"><Vibrant tone="label">{sl.name}</Vibrant></Glass></div>
          </div>
        ))}
      </div>
      <div className="apps-foot" style={{bottom: screen.regular ? 20 : 16}}>
        <Glass radius={18} className="apps-dots" role="tablist" aria-label={title}>
          {slides.map((sl, i) => (
            <button key={sl.id} type="button" role="tab" aria-selected={i === at} aria-label={sl.name} tabIndex={i === at ? 0 : -1} className="apps-dot"
              onClick={() => { if (!dragged.current) setAt(i); }} onKeyDown={(e) => key(e, i)}><i /><span>{sl.name}</span></button>
          ))}
        </Glass>
        {screen.regular && live.both && <Kinds kind={kinds[at]} onChange={(k) => setOwn((o) => o.map((v, i) => (i === at ? k : v)))} />}
        {live.code && <CodeButton text={live.code} />}
      </div>
    </section>
  );
}
const APPS: {id: string; name: string; dark?: boolean; app: () => ReactNode}[] = [
  {id: 'shop', name: 'Shop', app: () => <ShopApp />},
  {id: 'notes', name: 'Notes', app: () => <NotesApp />},
  {id: 'music', name: 'Music', app: () => <MusicApp />},
  {id: 'photos', name: 'Photos', dark: true, app: () => <PhotosApp open="neonstreet" />},
];
function Apps({dark, screen}: SceneProps) {
  const slides = useMemo(() => APPS.map((a): Slide => { const el = a.app(); return {id: a.id, name: a.name, dark: a.dark, app: () => el}; }), []);
  return <Band id="apps" title="Apps" slides={slides} dark={dark} screen={screen} />;
}
const INSTALL = 'npm install @robinwongm/liquid-glass';
const USE = `import {GlassRoot, Glass} from '@robinwongm/liquid-glass';
import '@robinwongm/liquid-glass/style.css';

<GlassRoot>
  <img src="photo.jpg" />
  <Glass radius="capsule">Hello</Glass>
</GlassRoot>`;
function Start() {
  return (
    <section className="sec sec-start">
      <header id="start" className="sec-head"><h2>Get started</h2></header>
      <div className="start-code"><Code text={INSTALL} /><Code text={USE} /></div>
      <p className="start-links"><a className="site-link" href={REPO}>GitHub</a><a className="site-link" href={NPM}>npm</a></p>
      <p className="site-footer">Chromium 157 or later, with WebGPU and HTML-in-Canvas. React 19.<br />Not affiliated with Apple. Video by <a href="https://www.pexels.com/video/close-up-on-flowers-moving-on-wind-10313456/">Dmitry Marchenkov</a> on Pexels; photos from Unsplash.</p>
    </section>
  );
}

export const SCENES: {id: string; name?: string; Scene: (p: SceneProps) => ReactNode}[] = [
  {id: 'glass', Scene: Hero},
  {id: 'material', name: 'Material', Scene: Material},
  {id: 'controls', name: 'Controls', Scene: Controls},
  {id: 'bars', name: 'Bars', Scene: Bars},
  {id: 'navigation', name: 'Navigation', Scene: Navigation},
  {id: 'menus', name: 'Menus', Scene: Menus},
  {id: 'presentations', name: 'Presentations', Scene: Presentations},
  {id: 'apps', name: 'Apps', Scene: Apps},
  {id: 'start', Scene: Start},
];
