// Scaffolded by `specs site init`. Yours after that — publish never touches
// it. The site chrome: the icon rail (main navigation), the section's left
// nav, the mode controls, and the content area. Everything it shows comes
// from the published manifests (content/nav.json, content/components/modes.json),
// so publish changes navigation without touching this file.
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

/** The main section a pathname belongs to, for highlighting and the left nav. */
function sectionOf(pathname: string): Section {
  if (pathname.startsWith('/foundations/')) return 'foundations';
  if (pathname.startsWith('/compositions')) return 'compositions';
  if (pathname.startsWith('/components')) return 'components';
  if (pathname.startsWith('/versions')) return 'versions';
  return 'home';
}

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

const ICONS: Record<string, React.ReactNode> = {
  components: (
    <svg {...ICON_STROKE} aria-hidden="true">
      <path d="M12 2.8 21.2 12 12 21.2 2.8 12Z" />
    </svg>
  ),
  foundations: (
    <svg {...ICON_STROKE} aria-hidden="true">
      <path d="M12 3C12 3 5.5 10.2 5.5 15a6.5 6.5 0 0 0 13 0C18.5 10.2 12 3 12 3Z" />
    </svg>
  ),
  compositions: (
    <svg {...ICON_STROKE} aria-hidden="true">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 9h18" />
      <path d="M9.5 9v11" />
      <path d="M13 13.5h5M13 17h5" />
    </svg>
  ),
  versions: (
    <svg {...ICON_STROKE} aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </svg>
  ),
};

/** The product mark: a butterfly, Spectacular's motif. */
function LogoMark() {
  return (
    <svg {...ICON_STROKE} width={22} height={22} aria-hidden="true">
      <path d="M12 12 4.5 5.5v13L12 12Z" />
      <path d="M12 12l7.5-6.5v13L12 12Z" />
      <path d="M12 7v10" />
    </svg>
  );
}

function HamburgerIcon() {
  return (
    <svg {...ICON_STROKE} aria-hidden="true">
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}

interface RailItem {
  key: Section;
  label: string;
  href: string;
}

/**
 * The main navigation: a stack of icons on the left edge. Collapsed it shows
 * icons only; hovering expands it to icons + labels, and the hamburger pins
 * it open. Labels are always rendered — the rail clips them while collapsed —
 * so the reveal is the width transition alone.
 */
function Rail({ section }: { section: Section }) {
  const [pinned, setPinned] = React.useState(false);
  const [hovered, setHovered] = React.useState(false);
  const expanded = pinned || hovered;

  const items: RailItem[] = [];
  const topHref = (label: string, fallback: string) =>
    NAV.top.find((e) => e.label.toLowerCase() === label)?.href ?? fallback;
  if (NAV.components.length || NAV.componentsSide.length) {
    items.push({ key: 'components', label: 'Components', href: topHref('components', '/components/') });
  }
  if (NAV.foundations.length) {
    items.push({ key: 'foundations', label: 'Foundations', href: topHref('foundations', NAV.foundations[0]?.href ?? '/foundations/color/') });
  }
  if (NAV.compositions.length) {
    items.push({ key: 'compositions', label: 'Compositions', href: NAV.compositions[0].href });
  }
  if (NAV.versions.length) {
    items.push({ key: 'versions', label: 'Versions', href: NAV.versions[0].href });
  }

  const cell: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    height: 40,
    padding: '0 14px',
    borderRadius: 6,
    margin: '0 8px',
    textDecoration: 'none',
    color: 'inherit',
    whiteSpace: 'nowrap',
  };

  return (
    <nav
      aria-label="Main"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        position: 'sticky',
        top: 0,
        height: '100vh',
        width: expanded ? 208 : 56,
        transition: 'width 150ms ease',
        overflowX: 'hidden',
        overflowY: 'auto',
        flexShrink: 0,
        display: 'flex',
        flexDirection: 'column',
        borderRight: '1px solid rgba(128,128,128,0.25)',
        font: '13px system-ui, sans-serif',
        boxSizing: 'border-box',
        backgroundColor: 'Canvas',
        zIndex: 10,
      }}
    >
      <a href="/" style={{ ...cell, height: 48, fontWeight: 700, fontSize: 14 }} aria-label={`${NAV.siteTitle} home`}>
        <span style={{ flexShrink: 0, display: 'inline-flex' }}>
          <LogoMark />
        </span>
        {NAV.siteTitle}
      </a>
      <button
        type="button"
        onClick={() => setPinned((p) => !p)}
        aria-label={pinned ? 'Collapse navigation' : 'Keep navigation expanded'}
        aria-expanded={expanded}
        style={{ ...cell, background: 'none', border: 'none', cursor: 'pointer', font: 'inherit' }}
      >
        <span style={{ flexShrink: 0, display: 'inline-flex' }}>
          <HamburgerIcon />
        </span>
        <span style={{ opacity: 0.6 }}>{pinned ? 'Unpin' : 'Pin open'}</span>
      </button>
      <div style={{ height: 8 }} />
      {items.map((item) => {
        const active = item.key === section;
        return (
          <a
            key={item.key}
            href={item.href}
            title={expanded ? undefined : item.label}
            style={{
              ...cell,
              background: active ? 'rgba(128,128,128,0.18)' : undefined,
              fontWeight: active ? 600 : 400,
            }}
          >
            <span style={{ flexShrink: 0, display: 'inline-flex' }}>{ICONS[item.key]}</span>
            {item.label}
          </a>
        );
      })}
      <div style={{ marginTop: 'auto' }} />
      <ModeSelects />
    </nav>
  );
}

function LeftNav({ pathname }: { pathname: string }) {
  const section = sectionOf(pathname);
  if (section === 'home') return null;
  // The components home is the card directory — the whole catalogue is the
  // page, so the section nav only appears once the reader is inside it.
  if (pathname.replace(/\/+$/, '') === '/components') return null;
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
  const items: React.ReactNode[] = [];
  if (section === 'foundations') {
    items.push(...NAV.foundations.map((e) => link(e)));
  } else if (section === 'versions') {
    items.push(...NAV.versions.map((e) => link(e)));
  } else if (section === 'compositions') {
    items.push(...catalogue(NAV.compositions));
  } else {
    items.push(...NAV.componentsSide.map((e) => link(e)));
    items.push(...catalogue(NAV.components));
  }
  return (
    <nav
      style={{
        // In the page flow on purpose: the nav and the content share one
        // scroll rather than scrolling independently.
        width: 240,
        flexShrink: 0,
        padding: '16px 8px',
        borderRight: '1px solid rgba(128,128,128,0.25)',
        font: '13px/1.6 system-ui, sans-serif',
        boxSizing: 'border-box',
      }}
    >
      {items}
    </nav>
  );
}

export default function Shell({ children }: { children: React.ReactNode }) {
  const pathname = typeof window === 'undefined' ? '/' : window.location.pathname;
  const section = sectionOf(pathname);
  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'stretch' }}>
      <Rail section={section} />
      <LeftNav pathname={pathname} />
      <main style={{ flex: 1, minWidth: 0, padding: 24, boxSizing: 'border-box' }}>
        {/* One content column for every page: capped and centered. */}
        <div style={{ maxWidth: 1200, margin: '0 auto' }}>{children}</div>
      </main>
    </div>
  );
}
