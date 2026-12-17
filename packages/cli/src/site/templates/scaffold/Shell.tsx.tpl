// Scaffolded by `specs site init`. Yours after that — publish never touches
// it. The site chrome: the left nav (an icon rail, with the section's link
// list in its open state), the mode controls, and the content area.
// Everything it shows comes from the published manifests (content/nav.json,
// content/components/modes.json), so publish changes navigation without
// touching this file.
import * as React from 'react';
import nav from '../../content/nav.json';
import modesJson from '../../content/components/modes.json';

interface NavLink {
  label: string;
  href: string;
}

interface ComponentEntry {
  title: string;
  slug: string;
  href: string;
  hasVisualTests: boolean;
  subs: Array<{ title: string; href: string }>;
}

interface ModeControl {
  name: string;
  attr: string;
  modes: Array<{ name: string; value: string }>;
  default: string;
}

const NAV = nav as {
  siteTitle: string;
  top: NavLink[];
  foundations: NavLink[];
  componentsSide: NavLink[];
  versions: NavLink[];
  components: ComponentEntry[];
  compositions: ComponentEntry[];
};

const MODE_CONTROLS: ModeControl[] = (modesJson as { controls: ModeControl[] }).controls ?? [];
const MODE_STORAGE_KEY = 'specs-site-modes';
const NAV_OPEN_KEY = 'specs-site-nav-open';

/**
 * Apply each selected mode as its attribute on <html>; the default clears it.
 * The attribute values come from the cssvars emitter's own kebabization, so
 * the stylesheet's `:root[data-…]` blocks match exactly (specs#689).
 */
function applyModes(selected: Record<string, string>): void {
  for (const control of MODE_CONTROLS) {
    const value = selected[control.attr];
    const def = control.modes.find((m) => m.name === control.default)?.value;
    const root = document.documentElement;
    if (!value || value === def) root.removeAttribute(control.attr);
    else root.setAttribute(control.attr, value);
  }
}

function storedModes(): Record<string, string> {
  try {
    return JSON.parse(window.localStorage.getItem(MODE_STORAGE_KEY) ?? '{}') as Record<string, string>;
  } catch {
    return {};
  }
}

function ModeSelects() {
  const [selected, setSelected] = React.useState<Record<string, string>>(() => storedModes());
  React.useEffect(() => {
    applyModes(selected);
    try {
      window.localStorage.setItem(MODE_STORAGE_KEY, JSON.stringify(selected));
    } catch {
      // Storage unavailable — the selection still applies for this page.
    }
  }, [selected]);
  if (!MODE_CONTROLS.length) return null;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '12px 10px', borderTop: '1px solid rgba(128,128,128,0.25)' }}>
      {MODE_CONTROLS.map((control) => {
        const def = control.modes.find((m) => m.name === control.default)?.value ?? control.modes[0].value;
        return (
          <label key={control.attr} style={{ display: 'flex', flexDirection: 'column', gap: 2, font: '11px system-ui', whiteSpace: 'nowrap' }}>
            {control.name}
            <select
              value={selected[control.attr] ?? def}
              onChange={(e) => setSelected((s) => ({ ...s, [control.attr]: e.target.value }))}
            >
              {control.modes.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.name}
                </option>
              ))}
            </select>
          </label>
        );
      })}
    </div>
  );
}

type Section = 'home' | 'foundations' | 'components' | 'compositions' | 'versions';

/** The main section a pathname belongs to, for highlighting and the open panel. */
function sectionOf(pathname: string): Section {
  if (pathname.startsWith('/foundations')) return 'foundations';
  if (pathname.startsWith('/compositions')) return 'compositions';
  if (pathname.startsWith('/components')) return 'components';
  if (pathname.startsWith('/versions')) return 'versions';
  return 'home';
}

const SECTION_TITLES: Record<Section, string> = {
  home: 'Home',
  components: 'Components',
  foundations: 'Foundations',
  compositions: 'Compositions',
  versions: 'Versions',
};

const ICON_STROKE: React.SVGAttributes<SVGSVGElement> = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
};

/*
 * Section icons from Lucide (lucide.dev), ISC licensed — paths verbatim from
 * `lucide-static`, which is drawn for this exact geometry: 24×24, stroked,
 * round caps and joins. Replacing one means taking that icon's path from the
 * set too, never redrawing it by hand.
 */
const ICONS: Record<string, React.ReactNode> = {
  components: (
    <svg {...ICON_STROKE} aria-hidden="true">
      {/* lucide: diamond */}
      <path d="M2.7 10.3a2.41 2.41 0 0 0 0 3.41l7.59 7.59a2.41 2.41 0 0 0 3.41 0l7.59-7.59a2.41 2.41 0 0 0 0-3.41L13.7 2.71a2.41 2.41 0 0 0-3.41 0Z" />
    </svg>
  ),
  foundations: (
    <svg {...ICON_STROKE} aria-hidden="true">
      {/* lucide: paintbrush */}
      <path d="m14.622 17.897-10.68-2.913" />
      <path d="M18.376 2.622a1 1 0 1 1 3.002 3.002L17.36 9.643a.5.5 0 0 0 0 .707l.944.944a2.41 2.41 0 0 1 0 3.408l-.944.944a.5.5 0 0 1-.707 0L8.354 7.348a.5.5 0 0 1 0-.707l.944-.944a2.41 2.41 0 0 1 3.408 0l.944.944a.5.5 0 0 0 .707 0z" />
      <path d="M9 8c-1.804 2.71-3.97 3.46-6.583 3.948a.507.507 0 0 0-.302.819l7.32 8.883a1 1 0 0 0 1.185.204C12.735 20.405 16 16.792 16 15" />
    </svg>
  ),
  compositions: (
    <svg {...ICON_STROKE} aria-hidden="true">
      {/* lucide: layout-template */}
      <rect width="18" height="7" x="3" y="3" rx="1" />
      <rect width="9" height="7" x="3" y="14" rx="1" />
      <rect width="5" height="7" x="16" y="14" rx="1" />
    </svg>
  ),
  versions: (
    <svg {...ICON_STROKE} aria-hidden="true">
      {/* lucide: clock */}
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v6l4 2" />
    </svg>
  ),
};

/** The Spectacular mark: the white bolt on the brand orange, as the favicon draws it. */
function LogoMark() {
  return (
    <svg width={26} height={26} viewBox="0 0 24 24" aria-hidden="true">
      <rect width="24" height="24" rx="5.5" fill="#F05C28" />
      <path d="M14.6 3.8 6.2 12.4h4.6l-1.4 7.8 8.4-8.6h-4.6Z" fill="#fff" />
    </svg>
  );
}

function ChevronIcon({ direction }: { direction: 'left' | 'right' }) {
  return (
    <svg {...ICON_STROKE} aria-hidden="true">
      {/* lucide: chevron-left / chevron-right */}
      {direction === 'left' ? <path d="m15 18-6-6 6-6" /> : <path d="m9 18 6-6-6-6" />}
    </svg>
  );
}

interface RailItem {
  key: Section;
  label: string;
  href: string;
}

/** The ⌘-digit hint, spelled the way the platform spells it. */
function shortcutKey(): string {
  if (typeof navigator === 'undefined') return 'Ctrl';
  return /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? '⌘' : 'Ctrl';
}

/**
 * The hover label beside a rail icon: the section's name and the shortcut
 * that goes there. Positioned against the icon cell rather than the rail, so
 * it sits beside the icon whether the panel is open or closed, and it never
 * takes the pointer.
 */
function RailTip({ label, index }: { label: string; index: number }) {
  return (
    <span
      role="tooltip"
      style={{
        position: 'absolute',
        left: 'calc(100% + 6px)',
        top: '50%',
        transform: 'translateY(-50%)',
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        padding: '7px 10px',
        borderRadius: 6,
        whiteSpace: 'nowrap',
        font: '12px/1 system-ui, sans-serif',
        background: '#e8e8e6',
        color: '#1b1b1b',
        boxShadow: '0 2px 8px rgba(0,0,0,0.18)',
        pointerEvents: 'none',
        zIndex: 30,
      }}
    >
      {/* The notch: a square rotated into a diamond, half of it tucked behind
          the body so only the pointing half shows. */}
      <span
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: -3,
          top: '50%',
          width: 8,
          height: 8,
          transform: 'translateY(-50%) rotate(45deg)',
          background: 'inherit',
          borderRadius: 1,
        }}
      />
      {label}
      <kbd
        style={{
          font: '11px/1 ui-monospace, SFMono-Regular, Menlo, monospace',
          padding: '3px 6px',
          borderRadius: 4,
          background: 'rgba(0,0,0,0.09)',
          color: 'inherit',
        }}
      >
        {shortcutKey()} {index + 1}
      </kbd>
    </span>
  );
}

function railItems(): RailItem[] {
  const items: RailItem[] = [];
  const topHref = (label: string, fallback: string) =>
    NAV.top.find((e) => e.label.toLowerCase() === label)?.href ?? fallback;
  if (NAV.foundations.length) {
    items.push({ key: 'foundations', label: 'Foundations', href: '/foundations/' });
  }
  if (NAV.components.length || NAV.componentsSide.length) {
    items.push({ key: 'components', label: 'Components', href: topHref('components', '/components/') });
  }
  if (NAV.compositions.length) {
    items.push({ key: 'compositions', label: 'Compositions', href: '/compositions/' });
  }
  if (NAV.versions.length) {
    items.push({ key: 'versions', label: 'Versions', href: NAV.versions[0].href });
  }
  return items;
}

/**
 * The open panel's link list for the current page, or null on the home page,
 * which belongs to no section. A section's own landing page lists the section
 * too: the panel is a persistent choice, and a reader who opened it does not
 * expect it to vanish on one page of the section.
 */
function sectionLinks(pathname: string): React.ReactNode[] | null {
  const section = sectionOf(pathname);
  if (section === 'home') return null;
  const active = (href: string) => pathname === href;
  const link = (entry: NavLink, indent = 0) => (
    <a
      key={entry.href}
      href={entry.href}
      style={{
        display: 'block',
        padding: `2px 10px 2px ${10 + indent * 12}px`,
        borderRadius: 4,
        textDecoration: 'none',
        color: 'inherit',
        background: active(entry.href) ? 'rgba(128,128,128,0.18)' : undefined,
        fontWeight: active(entry.href) ? 600 : 400,
      }}
    >
      {entry.label}
    </a>
  );
  const catalogue = (entries: ComponentEntry[]) => {
    const out: React.ReactNode[] = [];
    for (const entry of entries) {
      out.push(link({ label: entry.title, href: entry.href }));
      // Subcomponents sit indented under their component, by their own title,
      // and only while the reader is on the component or one of its subpages.
      if (pathname === entry.href || pathname.startsWith(entry.href)) {
        out.push(...entry.subs.map((sub) => link({ label: sub.title, href: sub.href }, 1)));
      }
    }
    return out;
  };
  if (section === 'foundations') return NAV.foundations.map((e) => link(e));
  if (section === 'versions') return NAV.versions.map((e) => link(e));
  if (section === 'compositions') return catalogue(NAV.compositions);
  return [...NAV.componentsSide.map((e) => link(e)), ...catalogue(NAV.components)];
}

function storedNavOpen(): boolean {
  try {
    return window.localStorage.getItem(NAV_OPEN_KEY) !== 'closed';
  } catch {
    return true;
  }
}

/**
 * The left nav. Closed, it is the icon rail alone — one centered icon per
 * section, the current section's filled. Open (the lower-left chevron
 * toggles, and the choice persists), the section's link list sits beside the
 * icons on the same colored background, under the section title. Navigation
 * is click only; nothing expands on hover.
 */
function LeftNav({ pathname }: { pathname: string }) {
  const section = sectionOf(pathname);
  const [open, setOpen] = React.useState<boolean>(() => (typeof window === 'undefined' ? true : storedNavOpen()));
  const toggle = () => {
    setOpen((o) => {
      try {
        window.localStorage.setItem(NAV_OPEN_KEY, o ? 'closed' : 'open');
      } catch {
        // Storage unavailable — the toggle still works for this page.
      }
      return !o;
    });
  };
  const links = sectionLinks(pathname);
  const [hovered, setHovered] = React.useState<string | null>(null);

  // ⌘1…⌘n go to the sections in rail order — the shortcut the tip advertises.
  // Bound on the document so it works wherever focus is, and skipped while a
  // field has focus so it never steals a browser or text shortcut.
  React.useEffect(() => {
    const items = railItems();
    const onKey = (event: KeyboardEvent) => {
      if (!event.metaKey && !event.ctrlKey) return;
      if (event.altKey || event.shiftKey) return;
      const target = event.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
      const index = Number(event.key) - 1;
      if (!Number.isInteger(index) || index < 0 || index >= items.length) return;
      event.preventDefault();
      window.location.href = items[index].href;
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  // One centered 40px cell per icon, whatever surrounds it.
  const cell: React.CSSProperties = {
    width: 40,
    height: 40,
    margin: '2px auto',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    color: 'inherit',
    textDecoration: 'none',
  };

  return (
    <nav
      aria-label="Main"
      style={{
        position: 'sticky',
        top: 0,
        height: '100vh',
        flexShrink: 0,
        display: 'flex',
        alignItems: 'stretch',
        borderRight: '1px solid rgba(128,128,128,0.25)',
        font: '13px system-ui, sans-serif',
        backgroundColor: 'rgba(128,128,128,0.07)',
        boxSizing: 'border-box',
        zIndex: 10,
      }}
    >
      <div style={{ width: 56, flexShrink: 0, display: 'flex', flexDirection: 'column', padding: '6px 0' }}>
        <a href="/" style={{ ...cell, height: 44 }} title={NAV.siteTitle} aria-label={`${NAV.siteTitle} home`}>
          <LogoMark />
        </a>
        <div style={{ height: 10 }} />
        {railItems().map((item, index) => {
          const active = item.key === section;
          return (
            <a
              key={item.key}
              href={item.href}
              aria-label={item.label}
              aria-current={active ? 'true' : undefined}
              onMouseEnter={() => setHovered(item.key)}
              onMouseLeave={() => setHovered((h) => (h === item.key ? null : h))}
              onFocus={() => setHovered(item.key)}
              onBlur={() => setHovered((h) => (h === item.key ? null : h))}
              style={{ ...cell, position: 'relative', background: active ? 'rgba(128,128,128,0.22)' : undefined }}
            >
              {ICONS[item.key]}
              {hovered === item.key && <RailTip label={item.label} index={index} />}
            </a>
          );
        })}
        <div style={{ marginTop: 'auto' }} />
        <button
          type="button"
          onClick={toggle}
          title={open ? 'Collapse navigation' : 'Expand navigation'}
          aria-label={open ? 'Collapse navigation' : 'Expand navigation'}
          aria-expanded={open}
          style={{ ...cell, marginBottom: 8, background: 'none', border: 'none', cursor: 'pointer', font: 'inherit', opacity: 0.7 }}
        >
          <ChevronIcon direction={open ? 'left' : 'right'} />
        </button>
      </div>
      {open && links ? (
        <div
          style={{
            width: 232,
            display: 'flex',
            flexDirection: 'column',
            overflowY: 'auto',
            padding: '12px 8px 0',
            font: '13px/1.6 system-ui, sans-serif',
            boxSizing: 'border-box',
          }}
        >
          <div style={{ padding: '0 10px 8px', fontWeight: 700, fontSize: 14 }}>{SECTION_TITLES[section]}</div>
          <div>{links}</div>
          <div style={{ marginTop: 'auto' }} />
          <ModeSelects />
        </div>
      ) : null}
    </nav>
  );
}

const TOC_OPEN_KEY = 'specs-site-toc-open';

function TocListIcon() {
  return (
    <svg {...ICON_STROKE} aria-hidden="true">
      {/* lucide: list */}
      <path d="M3 5h.01" />
      <path d="M3 12h.01" />
      <path d="M3 19h.01" />
      <path d="M8 5h13" />
      <path d="M8 12h13" />
      <path d="M8 19h13" />
    </svg>
  );
}

interface TocHeading {
  id: string;
  text: string;
  level: number;
}

/**
 * The right rail: a thin reserved strip whose list icon expands it into the
 * current page's table of contents. Pages render as client islands, so the
 * headings are read from the live DOM — a MutationObserver keeps the list
 * current as async content arrives — and a heading without an id is given one
 * from its own text.
 */
function TocRail() {
  const [open, setOpen] = React.useState<boolean>(() => {
    try {
      return window.localStorage.getItem(TOC_OPEN_KEY) === 'open';
    } catch {
      return false;
    }
  });
  const [headings, setHeadings] = React.useState<TocHeading[]>([]);

  React.useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const slugify = (text: string) =>
      text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    const collect = () => {
      const main = document.querySelector('main');
      if (!main) return;
      const seen = new Set<string>();
      const found: TocHeading[] = [];
      for (const el of main.querySelectorAll('h2, h3')) {
        const text = (el.textContent ?? '').trim();
        if (!text) continue;
        // A heading in a closed panel or hidden pane would be a dead link.
        if (!(el as HTMLElement).offsetParent) continue;
        if (!el.id) {
          let id = slugify(text) || 'section';
          while (seen.has(id) || document.getElementById(id)) id += '-2';
          el.id = id;
        }
        seen.add(el.id);
        found.push({ id: el.id, text, level: el.tagName === 'H3' ? 3 : 2 });
      }
      setHeadings((prev) =>
        prev.length === found.length && prev.every((h, i) => h.id === found[i].id && h.text === found[i].text)
          ? prev
          : found,
      );
    };
    collect();
    const observer = new MutationObserver(() => {
      clearTimeout(timer);
      timer = setTimeout(collect, 300);
    });
    const main = document.querySelector('main');
    if (main) observer.observe(main, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }, []);

  const toggle = () => {
    setOpen((o) => {
      try {
        window.localStorage.setItem(TOC_OPEN_KEY, o ? 'closed' : 'open');
      } catch {
        // Storage unavailable — the toggle still works for this page.
      }
      return !o;
    });
  };

  // A page without headings gets no rail at all — not a disabled strip. The
  // card directories and galleries simply have nothing to list.
  if (headings.length === 0) return null;

  // Where the page body begins below the title block: main's padding, the
  // title's top margin, the 28px/1.2 title line, and its bottom gap. The rail
  // aligns its icon and list with that line rather than the page top.
  const BODY_TOP = 24 + 8 + 34 + 24;

  return (
    <aside
      aria-label="On this page"
      style={{
        position: 'sticky',
        top: 0,
        height: '100vh',
        width: open ? 196 : 40,
        transition: 'width 150ms ease',
        flexShrink: 0,
        display: 'flex',
        flexDirection: 'row',
        boxSizing: 'border-box',
        overflow: 'hidden',
        font: '12px/1.5 system-ui, sans-serif',
        paddingTop: BODY_TOP,
      }}
    >
      {/* The icon keeps a column of its own; the list opens beside it. */}
      <div style={{ width: 40, flexShrink: 0 }}>
        <button
          type="button"
          onClick={toggle}
          title={open ? 'Hide page contents' : 'Show page contents'}
          aria-label={open ? 'Hide page contents' : 'Show page contents'}
          aria-expanded={open}
          style={{
            width: 32,
            height: 32,
            margin: '0 4px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: 6,
            background: 'none',
            border: 'none',
            color: 'inherit',
            cursor: 'pointer',
            opacity: 0.8,
          }}
        >
          <TocListIcon />
        </button>
      </div>
      {open && headings.length > 0 && (
        <nav style={{ flex: 1, minWidth: 0, overflowY: 'auto', padding: '0 16px 16px 4px' }}>
          <div style={{ fontWeight: 700, fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em', opacity: 0.6, margin: '6px 0 6px', whiteSpace: 'nowrap' }}>
            On this page
          </div>
          {headings.map((h) => (
            <a
              key={h.id}
              href={`#${h.id}`}
              onClick={(e) => {
                e.preventDefault();
                document.getElementById(h.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                history.replaceState(null, '', `#${h.id}`);
              }}
              style={{
                display: 'block',
                padding: `1px 0 1px ${h.level === 3 ? 12 : 0}px`,
                color: 'inherit',
                textDecoration: 'none',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
              title={h.text}
            >
              {h.text}
            </a>
          ))}
        </nav>
      )}
    </aside>
  );
}

export default function Shell({ children }: { children: React.ReactNode }) {
  const pathname = typeof window === 'undefined' ? '/' : window.location.pathname;
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'stretch' }}>
      <LeftNav pathname={pathname} />
      <main style={{ flex: 1, minWidth: 0, padding: 24, boxSizing: 'border-box' }}>
        {/* One content column for every page: capped and centered. */}
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>{children}</div>
      </main>
      <TocRail />
    </div>
  );
}
