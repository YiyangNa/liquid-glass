import {Input} from '@base-ui/react/input';
import {Button as BaseButton} from '@base-ui/react/button';
import {useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode} from 'react';
import {Glass, NamedIcon, useFrameScope, useGlassDpr, useGlassFlexReset, useGlassIdiom, useGlassScheme, useGlassSizeClass, Vibrant, type Idiom} from './react';
import {Toolbar, ToolbarGroup, ToolbarItem, ToolbarSpacer, frameLead, useBar, useBarFrame} from './toolbar';
import {containerMorph, type MorphSettings} from './morph';
import {commit, frameLoop, frameNow, present} from './frame';
import {pixelsURL, supercircleField} from './supercircle';

/** Props of `SearchBar`. */
export interface SearchBarProps {
  /** The query. */
  text: string;
  /** Called as the query changes. */
  onTextChange: (text: string) => void;
  /** Its placeholder (default "Search"). */
  prompt?: string;
  /** Called on Return. */
  onSubmit?: (text: string) => void;
  /** Called when editing begins and ends. */
  onActiveChange?: (active: boolean) => void;
  /** The software keyboard's height in CSS px (0: none). While editing, the field moves above it. `useKeyboardHeight()` reads the browser's. */
  keyboard?: number;
  /** Your own magnifier. */
  icon?: ReactNode;
  style?: CSSProperties;
}

const BAR = {inset: 28, height: 48, gap: 12, close: 48}, KEY = {inset: 12}, ICON = {x: 18, y: 14.33}, TEXT = {x: 46.33, y: 14, right: 19.33}, CLEAR = 20;
export const SEARCH_FIELD_MORPH: MorphSettings = {...containerMorph(12),
  transition: [.26, .25], appear: [.5, .3], delay: {factor: .4, min: .1, max: .2},
  pulse: {up: [.1, .25], height: [.176, .4], heightDelay: .08, width: [.196, .4], widthDelay: .1, maxScale: 1.2, maxPoints: 10, blur: null}, maxDistance: 12,
  kick: {...containerMorph(12).kick, scale: 0}};


/** A search field in a bottom bar (a `<Toolbar>` holding it, at the bottom of the screen). As a `<NavigationPage toolbar>` with `<GlassRoot idiom="pad">` it goes into the navigation bar: a trailing field at regular width, the drawer under the title at compact width. */
export function SearchBar({style, ...props}: SearchBarProps) {
  return <Toolbar style={style}><SearchField {...props} /></Toolbar>;
}

export function SearchField({text, onTextChange, prompt = 'Search', onSubmit, onActiveChange, keyboard = 0, icon, leaving = null}: Omit<SearchBarProps, 'style'> & {leaving?: (() => void) | null}) {
  const [active, setActive] = useState(false);
  const input = useRef<HTMLInputElement>(null), bar = useBar();
  const lifted = active && keyboard > 0;
  const activate = (v: boolean) => {
    if (v === active) return;
    if (bar?.live.current) for (const e of bar.morph.entries) e.snap = e.read(true);
    setActive(v); onActiveChange?.(v);
  };
  const cancel = () => { onTextChange(''); input.current?.blur(); activate(false); };
  const was = useRef(active);
  useLayoutEffect(() => {
    if (was.current !== active && bar) { bar.morph.settings = SEARCH_FIELD_MORPH; bar.morph.change(); }
    was.current = active;
  }, [active, bar]);
  useLayoutEffect(() => { bar?.setLift(lifted ? {left: KEY.inset, right: KEY.inset, bottom: keyboard + KEY.inset} : null); }, [lifted, keyboard, bar]);
  useLayoutEffect(() => () => bar?.setLift(null), [bar]);
  const [closing, setClosing] = useState(false), shownBefore = useRef(false);
  if (shownBefore.current && !active && !closing && bar?.live.current) setClosing(true);
  shownBefore.current = active;
  const close = active || closing;
  return <>
    {
}
    <ToolbarGroup fill leaving={leaving} style={{cursor: 'text'}} onPointerDown={(e) => { if (!active) e.preventDefault(); }} onPointerUp={() => input.current?.focus()}>
      {
}
      <span data-lg-fill="" style={{position: 'absolute', inset: 0}}><span {...{drawable: ''}} data-lg-item="" style={{position: 'absolute', inset: 0}}>
        <span style={{position: 'absolute', left: ICON.x, top: ICON.y, color: 'var(--lg-label)', lineHeight: 0}}>{icon ?? <NamedIcon name="magnifyingglass" size={17} />}</span>
        <Input ref={input} type="search" value={text} placeholder={prompt} aria-label={prompt} enterKeyHint="search"
          onChange={(e) => onTextChange(e.target.value)} onFocus={() => activate(true)}
          onKeyDown={(e) => { if (e.key === 'Enter') onSubmit?.(text); if (e.key === 'Escape') cancel(); }}
          className="lg-search-input"
          style={{position: 'absolute', left: TEXT.x, top: TEXT.y, right: TEXT.right + (active && text ? CLEAR + 4 : 0), height: 20.333,
            fontSize: 17, lineHeight: '20.333px', fontWeight: 400, color: 'var(--lg-label)', caretColor: 'rgb(20, 111, 225)'}} />
        {active && text && <BaseButton nativeButton={false} render={<span />} data-lg-ring="" aria-label="Clear text" onPointerDown={(e) => e.preventDefault()} onClick={() => { onTextChange(''); input.current?.focus(); }}
          style={{position: 'absolute', right: TEXT.right, top: (BAR.height - CLEAR) / 2, width: CLEAR, height: CLEAR, color: 'var(--lg-label)', lineHeight: 0, cursor: 'default'}}>
          <NamedIcon name="xmark.circle.fill" size={17} />
        </BaseButton>}
      </span></span>
    </ToolbarGroup>
    { }
    {active && <ToolbarSpacer />}
    {close && <ToolbarGroup leaving={leaving ?? (active ? null : () => setClosing(false))}>
      <ToolbarItem icon="xmark" aria-label="Cancel" onPointerDown={(e) => e.preventDefault()} onClick={cancel} />
    </ToolbarGroup>}
  </>;
}
(SearchField as unknown as {toolbarGroup: boolean}).toolbarGroup = true;

export const DRAWER = {height: 60, y: 1, h: 44, close: 44, seconds: .3833, fade: .35} as const;
export const DRAWER_IDIOM: Record<Idiom, {x: number; top: number; shrink: number; circle: boolean; focused: number}> = {
  phone: {x: 16, top: 8, shrink: 55, circle: true, focused: 60}, pad: {x: 20, top: 6, shrink: 0, circle: false, focused: 58}};
const DRAWER_ICON = {x: 12, y: 37 / 3}, DRAWER_TEXT = {x: 118 / 3, y: 12, h: 61 / 3}, DRAWER_XMARK = {x: 31 / 3, y: 34 / 3};
const DRAWER_CLEAR = {right: 44 / 3, top: 38 / 3, w: 59 / 3, h: 19};
const FILL = {light: .12, dark: .24};

const capsuleMasks = new Map<number, string>();
function capsuleMask(dpr: number) {
  let url = capsuleMasks.get(dpr);
  if (!url) {
    const cap = Math.round(34 * dpr), w = 2 * cap + 2, h = Math.round(DRAWER.h * dpr), f = supercircleField(w, h, 0, 0, w, h, h / 2), px = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < f.length; i++) { px[4 * i] = px[4 * i + 1] = px[4 * i + 2] = 255; px[4 * i + 3] = Math.round(f[i] * 255); }
    capsuleMasks.set(dpr, url = pixelsURL(px, w, h));
  }
  return url;
}
function easeInOut(k: number) {
  const bx = (t: number) => 3 * .42 * t * (1 - t) ** 2 + 3 * .58 * t * t * (1 - t) + t ** 3, by = (t: number) => 3 * t * t * (1 - t) + t ** 3;
  let a = 0, b = 1;
  for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (bx(m) < k) a = m; else b = m; }
  return by((a + b) / 2);
}

export interface DrawerHost { top(): number; under?(): boolean; progress?(e: number, focusing: boolean): void; complete?(focused: boolean): void; place?: () => void }

export function DrawerSearchField({text, onTextChange, prompt = 'Search', onSubmit, onActiveChange, icon, host, large = true}: Omit<SearchBarProps, 'style' | 'keyboard'> & {host: DrawerHost; large?: boolean}) {
  const [active, setActive] = useState(false), [moving, setMoving] = useState<boolean | null>(null);
  const scheme = useGlassScheme(), scope = useFrameScope(), resetFlex = useGlassFlexReset(), dpr = useGlassDpr(), px = (v: number) => Math.round(v * dpr) / dpr;
  const idiom = useGlassIdiom(), pad = idiom === 'pad', D = DRAWER_IDIOM[idiom], frame = useBarFrame(), focusedTop = frame.top + D.top, compact = useGlassSizeClass() === 'compact';
  const always = pad && !large;
  const input = useRef<HTMLInputElement>(null), field = useRef<HTMLDivElement>(null), fill = useRef<HTMLSpanElement>(null), close = useRef<HTMLDivElement>(null), xmark = useRef<HTMLSpanElement>(null);
  const initUnder = !!host.under?.();
  const loop = useRef(frameLoop(scope)), e = useRef(0), focusing = useRef(false), running = useRef(false), queued = useRef<boolean | null>(null), under = useRef(initUnder);
  const [isUnder, setUnder] = useState(initUnder);
  const lead = frameLead(frame);
  const frameAt = (v: number) => {
    const top = host.top() + DRAWER.y;
    return {top: top + (focusedTop - top) * v, width: `calc(100% - ${lead ? `${lead} - ` : ''}${2 * D.x + D.shrink * v}px)`, left: `calc(100% - ${D.x + DRAWER.close * v}px)`,
      fill: under.current || always ? 0 : focusing.current ? (v > 0 ? 0 : 1) : 1 - v};
  };
  const place = (v: number) => {
    const f = frameAt(v);
    if (field.current) { field.current.style.top = `${f.top}px`; field.current.style.width = f.width; }
    if (fill.current) fill.current.style.opacity = String(f.fill);
    if (close.current) { close.current.style.top = `${f.top}px`; close.current.style.left = f.left; }
    if (xmark.current) xmark.current.style.opacity = String(v);
    present(close.current, focusing.current ? {materialize: v < 1 ? v : undefined, glass: undefined} : {glass: v < 1 ? v : undefined, materialize: undefined});
    host.progress?.(v, focusing.current);
  };
  host.place = () => {
    const u = !!host.under?.();
    if (u !== under.current) { under.current = u; setUnder(u); }
    if (e.current === 0 && moving === null) place(0);
  };
  const run = (to: boolean) => {
    const from = e.current, target = to ? 1 : 0, t0 = frameNow();
    focusing.current = to; running.current = true;
    setMoving(to);
    let endedAt: number | null = null;
    loop.current.start((now) => {
      if (endedAt !== null && now > endedAt) {
        host.complete?.(to); running.current = false;
        const next = queued.current; queued.current = null;
        if (next !== null && next !== to) { run(next); return true; }
        commit(() => setMoving(null)); return false;
      }
      const k = Math.min(1, (now - t0) / (DRAWER.seconds * 1000)), v = from + (target - from) * easeInOut(k);
      e.current = v; place(v);
      if (k >= 1) endedAt ??= now;
      return true;
    });
  };
  const on = useRef(false);
  const activate = (v: boolean) => {
    if (v === on.current) return;
    on.current = v; setActive(v); onActiveChange?.(v);
    if (running.current) queued.current = v; else run(v);
  };
  useEffect(() => () => loop.current.stop(), []);
  const cancel = () => { resetFlex(close.current); onTextChange(''); input.current?.blur(); activate(false); };
  const glassOn = active || moving !== null || isUnder || always;
  const showClose = (active || moving !== null) && D.circle;
  useLayoutEffect(() => { present(field.current, {glass: glassOn ? undefined : 0}); }, [glassOn]);
  useLayoutEffect(() => { if (showClose && e.current === 0) present(close.current, {materialize: 0, glass: undefined}); }, [showClose]);
  const f = frameAt(e.current);
  const label = glassOn ? 'var(--lg-label)' : scheme === 'dark' ? '#fff' : '#000';
  const promptColour = glassOn ? undefined : scheme === 'dark' ? 'rgba(235, 235, 245, .6)' : 'rgba(60, 60, 67, .6)';
  const mask = capsuleMask(dpr), cap = Math.round(34 * dpr);
  const clear = active && (!!text || (pad && compact));
  return <>
    { }
    {
}
    {
}
    {
}
    <Glass ref={field} bar interactive={glassOn} tracksLuma={glassOn ? undefined : false} radius="capsule" data-lg-search-drawer="" data-lg-uikit-platter=""
      {...(moving === false ? {'data-lg-pocket-leave': ''} : {})}
      onPointerDown={(ev) => { if (!active) ev.preventDefault(); }} onPointerUp={() => input.current?.focus()}
      style={{position: 'absolute', left: lead ? `calc(${lead} + ${D.x}px)` : D.x, top: f.top, width: f.width, height: DRAWER.h, cursor: 'text'}}>
      {
}
      <span style={{position: 'absolute', inset: 0}}><span {...{drawable: ''}} data-lg-item="" style={{position: 'absolute', inset: 0, ...(promptColour ? {'--lg-secondary-label': promptColour} : {})} as CSSProperties}>
        {
}
        <span ref={fill} aria-hidden style={{position: 'absolute', inset: 0, pointerEvents: 'none', opacity: f.fill,
          backgroundColor: `rgba(118, 118, 128, ${FILL[scheme]})`, WebkitMaskBoxImage: `url(${mask}) 0 ${cap} 0 ${cap} / 0 34px 0 34px stretch`} as CSSProperties} />
        { }
        <span style={{position: 'absolute', left: DRAWER_ICON.x, top: px(DRAWER_ICON.y), color: label, lineHeight: 0}}>{icon ?? <NamedIcon name="magnifyingglass" size={17} />}</span>
        <Input ref={input} type="search" value={text} placeholder={prompt} aria-label={prompt} enterKeyHint="search"
          onChange={(ev) => onTextChange(ev.target.value)} onFocus={() => activate(true)} onBlur={() => { if (pad && !text) activate(false); }}
          onKeyDown={(ev) => { if (ev.key === 'Enter') onSubmit?.(text); if (ev.key === 'Escape') cancel(); }}
          className="lg-search-input"
          style={{position: 'absolute', left: px(DRAWER_TEXT.x), top: DRAWER_TEXT.y, right: DRAWER_CLEAR.right + (clear ? DRAWER_CLEAR.w + 4 : 0), height: px(DRAWER_TEXT.h),
            fontSize: 17, lineHeight: `${px(DRAWER_TEXT.h)}px`, fontWeight: 400, color: label, caretColor: 'rgb(0, 136, 255)'}} />
        {clear && <BaseButton nativeButton={false} render={<span />} data-lg-ring="" aria-label={text ? 'Clear text' : 'Cancel'} onPointerDown={(ev) => ev.preventDefault()} onClick={() => { if (text) { onTextChange(''); input.current?.focus(); } else cancel(); }}
          style={{position: 'absolute', right: px(DRAWER_CLEAR.right), top: px(DRAWER_CLEAR.top), width: Math.ceil(DRAWER_CLEAR.w * dpr - 1e-9) / dpr, height: DRAWER_CLEAR.h, color: label, lineHeight: 0, cursor: 'default'}}>
          <NamedIcon name="xmark.circle.fill" size={17} />
        </BaseButton>}
      </span></span>
    </Glass>
    {showClose && <Glass ref={close} bar interactive radius="capsule" role="button" aria-label="Cancel" tabIndex={0} data-lg-search-close="" data-lg-uikit-platter=""
      {...(moving === false ? {'data-lg-pocket-leave': ''} : {})}
      onPointerDown={(ev) => ev.preventDefault()} onClick={cancel} onKeyDown={(ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); cancel(); } }}
      style={{position: 'absolute', left: f.left, top: f.top, width: DRAWER.close, height: DRAWER.close, color: 'var(--lg-label)', pointerEvents: active ? undefined : 'none'}}>
      { }
      <span ref={xmark} style={{opacity: e.current}}>
        <Vibrant tone="tab-label" style={{position: 'absolute', left: DRAWER_XMARK.x, top: DRAWER_XMARK.y, lineHeight: 0}}><NamedIcon name="xmark" size={17} variant="bar" /></Vibrant>
      </span>
    </Glass>}
  </>;
}

export const INLINE = {w: 240, activeW: 280, inset: 4, response: .416, damping: .75, seconds: .4, back: .6} as const;
function inlineSpring(t: number) {
  const w = 2 * Math.PI / INLINE.response, z = INLINE.damping, wd = w * Math.sqrt(1 - z * z);
  return Math.exp(-z * w * t) * (Math.cos(wd * t) + z * w / wd * Math.sin(wd * t));
}

export function InlineSearchField({text, onTextChange, prompt = 'Search', onSubmit, onActiveChange, icon}: Omit<SearchBarProps, 'style' | 'keyboard'>) {
  const [active, setActive] = useState(false);
  const scope = useFrameScope(), dpr = useGlassDpr(), px = (v: number) => Math.round(v * dpr) / dpr;
  const input = useRef<HTMLInputElement>(null), glass = useRef<HTMLDivElement>(null), content = useRef<HTMLSpanElement>(null), loop = useRef(frameLoop(scope)), e = useRef(0);
  const width = (v: number) => INLINE.w + 2 * INLINE.inset + (INLINE.activeW - INLINE.w) * v;
  const run = (to: boolean) => {
    const from = e.current, target = to ? 1 : 0, t0 = frameNow();
    loop.current.start((now) => {
      const t = (now - t0) / 1000, done = t >= INLINE.seconds, left = inlineSpring(t), shown = to || t >= INLINE.back ? 1 : Math.min(1, Math.max(0, left));
      e.current = done ? target : target + (from - target) * left;
      if (glass.current) glass.current.style.width = `${width(e.current)}px`;
      if (content.current) content.current.style.opacity = shown < 1 ? String(shown) : '';
      return to ? !done : t < INLINE.back;
    });
  };
  const on = useRef(false);
  const activate = (v: boolean) => {
    if (v === on.current) return;
    on.current = v; setActive(v); onActiveChange?.(v); run(v);
  };
  useEffect(() => () => loop.current.stop(), []);
  const cancel = () => { onTextChange(''); input.current?.blur(); activate(false); };
  const x = INLINE.inset;
  return (
    <ToolbarGroup ref={glass} data-lg-search-inline="" style={{width: width(e.current), padding: 0, cursor: 'text'}}
      onPointerDown={(ev) => { if (!active) ev.preventDefault(); }} onPointerUp={() => input.current?.focus()}>
      <span ref={content} style={{position: 'absolute', inset: 0}}><span {...{drawable: ''}} data-lg-item="" style={{position: 'absolute', inset: 0}}>
        <span style={{position: 'absolute', left: x + DRAWER_ICON.x, top: px(DRAWER_ICON.y), color: 'var(--lg-label)', lineHeight: 0}}>{icon ?? <NamedIcon name="magnifyingglass" size={17} />}</span>
        <Input ref={input} type="search" value={text} placeholder={prompt} aria-label={prompt} enterKeyHint="search"
          onChange={(ev) => onTextChange(ev.target.value)} onFocus={() => activate(true)} onBlur={() => { if (!text) activate(false); }}
          onKeyDown={(ev) => { if (ev.key === 'Enter') onSubmit?.(text); if (ev.key === 'Escape') cancel(); }}
          className="lg-search-input"
          style={{position: 'absolute', left: x + px(DRAWER_TEXT.x), top: DRAWER_TEXT.y, right: x + DRAWER_CLEAR.right + (active && text ? DRAWER_CLEAR.w + 4 : 0), height: px(DRAWER_TEXT.h),
            fontSize: 17, lineHeight: `${px(DRAWER_TEXT.h)}px`, fontWeight: 400, color: 'var(--lg-label)', caretColor: 'rgb(0, 136, 255)'}} />
        {active && text && <BaseButton nativeButton={false} render={<span />} data-lg-ring="" aria-label="Clear text" onPointerDown={(ev) => ev.preventDefault()} onClick={() => { onTextChange(''); input.current?.focus(); }}
          style={{position: 'absolute', right: x + px(DRAWER_CLEAR.right), top: px(DRAWER_CLEAR.top), width: Math.ceil(DRAWER_CLEAR.w * dpr - 1e-9) / dpr, height: DRAWER_CLEAR.h, color: 'var(--lg-label)', lineHeight: 0, cursor: 'default'}}>
          <NamedIcon name="xmark.circle.fill" size={17} />
        </BaseButton>}
      </span></span>
    </ToolbarGroup>
  );
}

/** The software keyboard's height over the page's bottom in CSS px (from the visual viewport; 0 without one). */
export function useKeyboardHeight(): number {
  const [h, setH] = useState(0);
  useEffect(() => {
    const vk = (navigator as unknown as {virtualKeyboard?: EventTarget & {boundingRect: DOMRect; overlaysContent: boolean}}).virtualKeyboard, vv = window.visualViewport;
    const read = () => setH(vk?.overlaysContent ? vk.boundingRect.height : vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0);
    vk?.addEventListener('geometrychange', read); vv?.addEventListener('resize', read); read();
    return () => { vk?.removeEventListener('geometrychange', read); vv?.removeEventListener('resize', read); };
  }, []);
  return h;
}
