// What a proxy-input role (`checkbox`, `switch`) puts in the stylesheet, and
// which element its selectors are keyed to (/roles/checkbox/, /roles/switch/).
//
// The role injects a hidden native input beside the visual proxy, and the sheet
// is what hides it. So every selector here has to name the class the scaffold
// actually emits: the root's class is the bare block, not `block__root`, and the
// emitters name the injected input after the element's own class. Deriving
// `block__root` instead costs three dead selectors and leaves a native checkbox
// visible beside the component — which reads as a design bug, not a CSS one.
import { describe, it, expect } from 'vitest';
import { roleResetLines } from '../../../../src/transforms/css/sheet/roleResets.js';
import {
  hasProxyInput,
  isRelocatedSuffix,
  proxyInputSelector,
  relocatedSelectorFor,
} from '../../../../src/transforms/css/sheet/selectors.js';

const sheet = (rootAs: 'class' | 'host', elemRoles: Record<string, string>) =>
  roleResetLines('cds-choicetile', rootAs, elemRoles).join('\n');

describe('a proxy-input role on the component root', () => {
  const css = sheet('class', { root: 'checkbox' });

  it('hides the input under the class the scaffold emits', () => {
    expect(css).toContain('.cds-choicetile-input {');
    expect(css).toContain('clip: rect(0 0 0 0)');
    expect(css).not.toContain('.cds-choicetile__root-input');
  });

  it('puts the click-target cursor on the root block', () => {
    expect(css).toContain('.cds-choicetile {\n  cursor: pointer;');
    expect(css).not.toContain('.cds-choicetile__root {');
  });

  it('draws the focus ring via the adjacent-sibling pair, both halves keyed to the block', () => {
    expect(css).toContain('.cds-choicetile-input:focus-visible + .cds-choicetile {');
  });
});

describe('a proxy-input role on a nested element', () => {
  // Nothing changes here — a non-root element's class really is `block__key`,
  // and this is the case the original derivation was written for.
  const css = sheet('class', { control: 'switch' });

  it('keys both selectors to the element class', () => {
    expect(css).toContain('.cds-choicetile__control {\n  cursor: pointer;');
    expect(css).toContain('.cds-choicetile__control-input {');
    expect(css).toContain('.cds-choicetile__control-input:focus-visible + .cds-choicetile__control {');
  });
});

describe('the host form', () => {
  // A shadow root's root element is `:host`, which cannot carry an `-input`
  // suffix, so the root case is deliberately left on the element-class
  // derivation rather than given a selector that cannot exist.
  it('does not emit a :host-input selector', () => {
    expect(sheet('host', { root: 'checkbox' })).not.toContain(':host-input');
  });
});

describe('roles that inject no input', () => {
  it('get no proxy block at all', () => {
    const css = sheet('class', { root: 'button', label: 'label' });
    expect(css).not.toContain('-input {');
    expect(css).not.toContain('clip: rect(0 0 0 0)');
  });
});

// Where the state lives, which is the other half of the same fact.
//
// The visible proxy is a <label>. It can never match `:disabled` or `:checked`,
// and the scaffold puts no aria-* mirror on it — so a variant rule written
// against the root for those concepts matches nothing and the component renders
// as though it had no variants at all. The state moved to the injected control,
// so the rule has to as well, reaching the proxy by adjacent sibling.
describe('which element a state concept is keyed to', () => {
  it('treats checkbox and switch roots as carrying state on an injected control', () => {
    expect(hasProxyInput('class', 'checkbox')).toBe(true);
    expect(hasProxyInput('class', 'switch')).toBe(true);
  });

  it('leaves every other root alone', () => {
    expect(hasProxyInput('class', 'button')).toBe(false);
    expect(hasProxyInput('class', 'textbox')).toBe(false);
    expect(hasProxyInput('class', undefined)).toBe(false);
  });

  it('exempts the host form, whose control is inside the shadow root', () => {
    // A sibling combinator from the host cannot reach across the boundary.
    expect(hasProxyInput('host', 'checkbox')).toBe(false);
  });

  it('relocates the concepts a native input carries, in its own spelling', () => {
    expect(relocatedSelectorFor('disabled')).toBe(':disabled');
    expect(relocatedSelectorFor('checked')).toBe(':checked');
    expect(relocatedSelectorFor('indeterminate')).toBe(':indeterminate');
    expect(relocatedSelectorFor('invalid')).toBe('[aria-invalid="true"]');
  });

  it('leaves hover and active on the proxy, which is what the pointer is over', () => {
    // The input is clipped to a single pixel; it is never hovered.
    expect(relocatedSelectorFor('hover')).toBeUndefined();
    expect(relocatedSelectorFor('active')).toBeUndefined();
  });

  it('recognises a relocated suffix, so the rule can be anchored on the input', () => {
    expect(isRelocatedSuffix(':checked')).toBe(true);
    expect(isRelocatedSuffix(':disabled')).toBe(true);
    expect(isRelocatedSuffix(':hover')).toBe(false);
    expect(isRelocatedSuffix('[data-variant="multi-select"]')).toBe(false);
  });

  it('names the injected control after the element class, matching the scaffold', () => {
    expect(proxyInputSelector('cds-choicetile')).toBe('.cds-choicetile-input');
  });
});
