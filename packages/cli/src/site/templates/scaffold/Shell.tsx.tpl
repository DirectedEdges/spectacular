// Scaffolded by `specs site init`. Yours after that — publish never touches
// it. The site chrome: top navigation, the section's left nav, the mode
// controls, and the content area. Everything it shows comes from the
// published manifests (content/nav.json, content/components/modes.json), so
// publish changes navigation without touching this file.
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
    <span style={{ display: 'inline-flex', gap: 8, marginLeft: 'auto' }}>
      {MODE_CONTROLS.map((control) => {
        const def = control.modes.find((m) => m.name === control.default)?.value ?? control.modes[0].value;
        return (
          <label key={control.attr} style={{ display: 'inline-flex', gap: 4, alignItems: 'center', font: '12px system-ui' }}>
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
    </span>
  );
}

/** The top section a pathname belongs to, for highlighting and the left nav. */
function sectionOf(pathname: string): 'home' | 'foundations' | 'components' | 'versions' {
  if (pathname.startsWith('/foundations/')) return 'foundations';
  if (pathname.startsWith('/components') || pathname.startsWith('/compositions')) return 'components';
  if (pathname.startsWith('/versions')) return 'versions';
  return 'home';
}

function LeftNav({ pathname }: { pathname: string }) {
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
  const items: React.ReactNode[] = [];
  if (section === 'foundations') {
    items.push(...NAV.foundations.map((e) => link(e)));
  } else if (section === 'versions') {
    items.push(...NAV.versions.map((e) => link(e)));
  } else {
    items.push(...NAV.componentsSide.map((e) => link(e)));
    if (NAV.components.length) {
      items.push(
        <div key="components-head" style={{ margin: '12px 0 4px', padding: '0 10px', font: '11px system-ui', textTransform: 'uppercase', letterSpacing: '0.06em', opacity: 0.6 }}>
          Components
        </div>,
      );
      for (const entry of NAV.components) {
        items.push(link({ label: entry.title, href: entry.href }));
        // Subcomponents sit indented under their component, by their own title,
        // and only while the reader is on the component or one of its subpages.
        if (pathname === entry.href || pathname.startsWith(entry.href)) {
          items.push(...entry.subs.map((sub) => link({ label: sub.title, href: sub.href }, 1)));
        }
      }
    }
    if (NAV.compositions.length) {
      items.push(
        <div key="compositions-head" style={{ margin: '12px 0 4px', padding: '0 10px', font: '11px system-ui', textTransform: 'uppercase', letterSpacing: '0.06em', opacity: 0.6 }}>
          Compositions
        </div>,
      );
      items.push(...NAV.compositions.map((entry) => link({ label: entry.title, href: entry.href })));
    }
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
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 20,
          padding: '0 20px',
          height: 48,
          borderBottom: '1px solid rgba(128,128,128,0.25)',
          font: '14px system-ui, sans-serif',
          position: 'sticky',
          top: 0,
          background: 'inherit',
          zIndex: 10,
          backgroundColor: 'Canvas',
        }}
      >
        <a href="/" style={{ fontWeight: 700, textDecoration: 'none', color: 'inherit' }}>
          {NAV.siteTitle}
        </a>
        {NAV.top.map((entry) => {
          const key = entry.label.toLowerCase();
          const active = (key === 'home' && section === 'home') || key === section;
          return (
            <a
              key={entry.href}
              href={entry.href}
              style={{ textDecoration: 'none', color: 'inherit', fontWeight: active ? 600 : 400 }}
            >
              {entry.label}
            </a>
          );
        })}
        <ModeSelects />
      </header>
      <div style={{ display: 'flex', flex: 1, alignItems: 'stretch' }}>
        <LeftNav pathname={pathname} />
        <main style={{ flex: 1, minWidth: 0, padding: 24, boxSizing: 'border-box' }}>
          {/* One content column for every page: capped and centered. */}
          <div style={{ maxWidth: 1200, margin: '0 auto' }}>{children}</div>
        </main>
      </div>
    </div>
  );
}
