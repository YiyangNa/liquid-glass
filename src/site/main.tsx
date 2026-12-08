import {createRoot} from 'react-dom/client';
import {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {GlassRoot, glassSupported, type Idiom} from '../glass/react';
import {BarFrame, ToolbarGroup, ToolbarItem, ToolbarSpacer, TopBar} from '../glass/toolbar';
import {ScrollView} from '../glass/scrollView';
import {MenuItem, MenuSection} from '../glass/menu';
import {lockHeight, Overlays, REPO, Rest, SCENES, type Screen} from './Scenes';
const Lock = SCENES[0].Scene;
import {LookPlatform, useLook} from './glassLook';
import '../showcase/showcase.css';
import {Auto, Contents, GitHub, Moon, Sun} from './apps/icons';
import './apps/apps.css';
import './site.css';

const dismissBoot = () => {
  const boot = document.getElementById('site-boot');
  if (!boot || boot.dataset.out) return;
  boot.dataset.out = '1'; boot.style.opacity = '0'; boot.style.pointerEvents = 'none';
  setTimeout(() => boot.remove(), 450);
};
setTimeout(dismissBoot, 15000);

type Appearance = 'light' | 'dark' | 'system';
const STORED = 'site-appearance';
function useAppearance() {
  const forced = new URLSearchParams(location.search).get('dark');
  const read = (): Appearance => { try { const v = localStorage.getItem(STORED); return v === 'light' || v === 'dark' ? v : 'system'; } catch { return 'system'; } };
  const [mode, setMode] = useState<Appearance>(forced === null ? read : forced === '1' ? 'dark' : 'light');
  const q = matchMedia('(prefers-color-scheme: dark)'), [system, setSystem] = useState(q.matches);
  useEffect(() => { const f = () => setSystem(q.matches); q.addEventListener('change', f); return () => q.removeEventListener('change', f); }, [q]);
  const dark = mode === 'system' ? system : mode === 'dark';
  useLayoutEffect(() => { document.documentElement.dataset.scheme = dark ? 'dark' : 'light'; }, [dark]);
  const choose = (m: Appearance) => { setMode(m); try { if (m === 'system') localStorage.removeItem(STORED); else localStorage.setItem(STORED, m); } catch { } };
  return {dark, mode, choose};
}
function useWindow() {
  const [size, setSize] = useState({w: innerWidth, h: innerHeight});
  useEffect(() => { const on = () => setSize({w: innerWidth, h: innerHeight}); addEventListener('resize', on); return () => removeEventListener('resize', on); }, []);
  return size;
}
function Site() {
  const {dark, mode, choose} = useAppearance(), {look, chooseLook, platform} = useLook(), {w, h} = useWindow();
  const regular = w >= 668, idiom: Idiom = regular ? 'pad' : 'phone';
  const screen: Screen = {w, h, regular, column: Math.min(1200, w - (regular ? 88 : 32)), gap: regular ? 20 : 16};
  const scroller = useRef<HTMLDivElement>(null), [host, setHost] = useState<HTMLElement | null>(null);
  const go = (id: string, smooth = true) => {
    const el = document.getElementById(id), s = scroller.current;
    if (!el || !s) return;
    const H = lockHeight(screen), held = Math.min(s.scrollTop, H);
    const top = id === SCENES[0].id ? 0 : Math.round(el.getBoundingClientRect().top - s.getBoundingClientRect().top + s.scrollTop - held + H - (regular ? 108 : 84));
    s.scrollTo({top, behavior: smooth ? 'smooth' : 'auto'});
    history.replaceState(null, '', id === SCENES[0].id ? location.pathname + location.search : `#${id}`);
  };
  useEffect(() => { const t = location.hash.slice(1); if (SCENES.some((s) => s.id === t)) go(t, false); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const links = SCENES.filter((s) => s.name), wide = w >= 1068;
  const bar = (
    <TopBar titleAlignment="leading" title={<button type="button" className="site-name" onClick={() => go(SCENES[0].id)}>Liquid Glass</button>}>
      <ToolbarGroup>
        {wide ? links.map((s) => <ToolbarItem key={s.id} onClick={() => go(s.id)}>{s.name}</ToolbarItem>)
          : <ToolbarItem icon={<Contents />} aria-label="Contents" menu={<>{links.map((s) => <MenuItem key={s.id} onSelect={() => go(s.id)}>{s.name}</MenuItem>)}</>} />}
      </ToolbarGroup>
      <ToolbarSpacer />
      <ToolbarGroup>
        {regular && <ToolbarItem icon={<GitHub />} aria-label="GitHub" href={REPO} />}
        <ToolbarItem icon={mode === 'light' ? <Sun /> : mode === 'dark' ? <Moon /> : <Auto />} aria-label="Appearance" menu={<>
          <MenuSection title="Appearance">
            <MenuItem icon={<Sun size={22} />} checked={mode === 'light'} onSelect={() => choose('light')}>Light</MenuItem>
            <MenuItem icon={<Moon size={22} />} checked={mode === 'dark'} onSelect={() => choose('dark')}>Dark</MenuItem>
            <MenuItem icon={<Auto size={22} />} checked={mode === 'system'} onSelect={() => choose('system')}>System</MenuItem>
          </MenuSection>
          <MenuSection title="Liquid Glass">
            <MenuItem checked={look === 'clear'} onSelect={() => chooseLook('clear')}>Clear</MenuItem>
            <MenuItem checked={look === 'tinted'} onSelect={() => chooseLook('tinted')}>Tinted</MenuItem>
          </MenuSection>
        </>} />
      </ToolbarGroup>
    </TopBar>
  );
  const bars = regular ? null : {top: 12, side: 16};
  return (
    <LookPlatform.Provider value={platform}>
      <GlassRoot dark={dark} idiom={idiom} platform={platform} onFirstFrame={dismissBoot} className="site-app" style={{width: '100vw', height: '100dvh'}}>
        <BarFrame.Provider value={bars}>
          <Overlays.Provider value={host}>
            <ScrollView scrollRef={scroller} bars={bar} className="site-scroll">
              { }
              <main className="site-column" style={{width: screen.column}}>
                <Lock dark={dark} screen={screen} go={go} />
                <Rest screen={screen}>{SCENES.slice(1).map(({id, Scene}) => <Scene key={id} dark={dark} screen={screen} go={go} />)}</Rest>
              </main>
            </ScrollView>
          </Overlays.Provider>
          { }
          <div ref={setHost} style={{display: 'contents'}} />
        </BarFrame.Provider>
      </GlassRoot>
    </LookPlatform.Provider>
  );
}

function Unsupported() {
  useEffect(dismissBoot, []);
  return (
    <main className="site-unsupported">
      <h1>This page needs a newer Chromium.</h1>
      <p>It draws Liquid Glass with WebGPU and HTML-in-Canvas, which this browser doesn’t have. Chromium 157 or later, with both enabled.</p>
    </main>
  );
}
function KnownBug({version, onContinue}: {version: number; onContinue: () => void}) {
  useEffect(dismissBoot, []);
  return (
    <main className="site-unsupported">
      <h1>This browser has a known bug.</h1>
      <p>Chromium {version || '157 and earlier'} has a known bug in HTML-in-Canvas that can leave parts of this page undrawn as you scroll. Use Chromium 158 or later for the best experience.</p>
      <button type="button" className="site-continue" onClick={onContinue}>Continue anyway</button>
    </main>
  );
}
const CONTINUED = 'site-known-bug-continued';
const continued = () => { try { return sessionStorage.getItem(CONTINUED) === '1'; } catch { return false; } };
function Gate() {
  const [go, setGo] = useState(continued);
  const onContinue = () => { try { sessionStorage.setItem(CONTINUED, '1'); } catch { } setGo(true); };
  return chromium >= 158 || go ? <Site /> : <KnownBug version={chromium} onContinue={onContinue} />;
}
const chromium = Number((navigator as Navigator & {userAgentData?: {brands: {brand: string; version: string}[]}}).userAgentData?.brands.find((b) => b.brand === 'Chromium')?.version ?? 0);
const capable = glassSupported() && !!(await navigator.gpu.requestAdapter().catch(() => null));
createRoot(document.getElementById('root')!).render(capable ? <Gate /> : <Unsupported />);
