// Scaffolded by `specs site init`. Yours after that — publish never touches
// it. The /story view: one emitted story, rendered alone, for the visual
// shoot and for full-screen inspection.
//
//   /story/?id=<story id>&args=<JSON object>
//
// The id comes from content/storyIndex.json (publish writes it from the
// emitted trees); `args` is a JSON-encoded object merged over the story's own
// args. JSON, deliberately: Storybook's `args=` URL grammar had no escape for
// its own `:;,` separators, so a value carrying one could not travel at all —
// this route removes that defect class.
//
// Every emitted story is React CSF — the Web Components stories render their
// Lit template through the emitted LitHost React component — so one renderer
// covers both platforms.
import * as React from 'react';
import { composeStory } from '../../content/components/lib/csf';
import storyIndex from '../../content/storyIndex.json';

interface StoryRef {
  importPath: string;
  exportName: string;
  platform: string;
}

const STORIES = (storyIndex as { stories: Record<string, StoryRef> }).stories ?? {};

// Both platform trees, loaded on demand. The globs are unconditional so a
// server started before the first emit still picks the modules up when they
// appear.
const MODULES: Record<string, () => Promise<unknown>> = {
  ...import.meta.glob('../../../react/src/**/stories.tsx'),
  ...import.meta.glob('../../../webcomponents/src/**/stories.ts'),
};

/** A storyIndex importPath (site-relative, `../react/…`) as a glob key. */
function globKey(importPath: string): string {
  return importPath.replace(/^\.\.\//, '../../../');
}

function Message({ children }: { children: React.ReactNode }) {
  return <p style={{ font: '13px system-ui', padding: 16 }}>{children}</p>;
}

function StoryView() {
  const [state, setState] = React.useState<
    | { kind: 'loading' }
    | { kind: 'error'; message: string }
    | { kind: 'ready'; component: React.ComponentType<Record<string, unknown>>; args: Record<string, unknown> }
  >({ kind: 'loading' });

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    if (!id) return setState({ kind: 'error', message: 'No story id — /story/?id=<id> (ids are in /index.json).' });
    const ref = STORIES[id];
    if (!ref) return setState({ kind: 'error', message: `Unknown story "${id}" — republish with \`specs site\` if the tree changed.` });
    let args: Record<string, unknown> = {};
    const rawArgs = params.get('args');
    if (rawArgs) {
      try {
        args = JSON.parse(rawArgs) as Record<string, unknown>;
      } catch {
        return setState({ kind: 'error', message: 'The args parameter is not valid JSON.' });
      }
    }
    const loader = MODULES[globKey(ref.importPath)];
    if (!loader) return setState({ kind: 'error', message: `No module at ${ref.importPath} — republish with \`specs site\`.` });
    let live = true;
    loader().then(
      (mod) => {
        if (!live) return;
        const component = composeStory(mod as { default: never } & Record<string, unknown>, ref.exportName);
        if (!component) return setState({ kind: 'error', message: `${ref.importPath} has no story export "${ref.exportName}".` });
        setState({ kind: 'ready', component, args });
      },
      (error: unknown) => {
        if (live) setState({ kind: 'error', message: `Failed to load ${ref.importPath}: ${String(error)}` });
      },
    );
    return () => {
      live = false;
    };
  }, []);

  if (state.kind === 'loading') return <Message>Loading…</Message>;
  if (state.kind === 'error') return <Message>{state.message}</Message>;
  const Story = state.component;
  // The id the visual shoot measures — kept from Storybook so nothing
  // downstream re-learns a selector.
  return (
    <div id="storybook-root">
      <Story {...state.args} />
    </div>
  );
}

export default StoryView;
