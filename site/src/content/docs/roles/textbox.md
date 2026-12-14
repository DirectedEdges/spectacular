---
title: "textbox, password, searchbox, and textarea"
description: "Collapse the elements standing in for a text control into a native input with label association and a change contract"
---

Four roles cover free-text entry. Without one, a text input is a stack of styled text elements standing in for a control — a label span, a conditional placeholder span, a value span — with no input anywhere. The component is render-only: no focus, no typing, no form participation, no label association, and the `:placeholder-shown`, `:disabled`, and `:focus-visible` selectors the `css` transformer emits target states the markup can never enter.

**Status** — React: Implemented • Web Components: Implemented • iOS: Not yet planned • Android: Not yet planned

They are four concepts rather than one with a modifier because the difference is not a web attribute. Each names a distinct native type on at least one platform, and a transform that knew only "text control" would have nothing to bind.

| Role | Web emission | Where the value lives | Notable |
|---|---|---|---|
| `textbox` | `<input type="text">` | `value` attribute | — |
| `password` | `<input type="password">` | `value` attribute | `autoComplete` must be set |
| `searchbox` | `<input type="search">` | `value` attribute | UA clear affordance suppressed |
| `textarea` | `<textarea>` | element **content** | `rows` |

Everything below applies to all four unless marked otherwise.

## Roles

Apply the following roles to elements:

| Role | Type | Element |
|---|---|---|
| `textbox` / `password` / `searchbox` / `textarea` | Control | Element of `type: container` |
| `value` | Part | Element of `type: text` |
| `placeholder` | Part | Element of `type: text` |
| `label` | Part | Element of `type: text` or nested instance prop of `type: string` |
| `description` | Part | Element of `type: text` or nested instance prop of `type: string` |
| `errormessage` | Part | Element of `type: text` or `type: instance` |
| `indicator` | Part | Element of `type: text`, `type: glyph`, or `type: vector` |

### The collapse

The role replaces its subtree with the control, driven by part roles rather than discovery:

| Descendant | Result |
|---|---|
| `value` | Becomes the control's value |
| `placeholder` | Becomes the `placeholder` attribute |
| `label` | Lifted out as a `<label htmlFor>` sibling at the control's depth |
| `indicator` | Lifted out the same way — a required asterisk drawn inside the field's stack — `aria-hidden`, keeping its render condition |
| Bare wrapper | Dropped silently |
| Text, glyph, image, or composed instance | Dropped, named together in one warning |
| A `slot` | Dropped with a warning — place the role below the slot, not above it |
| A role this control does not accept | Dropped, named in a warning |

Land the role on the container holding **only** the control's own layers. Leading icons, affordance buttons, and adjacent chrome belong *beside* that container. Where the layer tree offers no such container, restructure the layers rather than accepting the drops.

The field's appearance goes with the drops, which is the part that surprises. A frame one level too high usually carries nothing but layout — a direction, a gap, a width — while the background, border, radius and padding that make the field look like a field sit on the container inside it. Collapse from the outer frame and that container goes, taking the whole visual box with it: the control emits with the role's reset applied and nothing in its place, and the stylesheet still carries rules for an element that no longer renders. The tell is an input that works, announces correctly, and is drawn as bare text.

A password field's reveal affordance is the clearest case: it is a control in its own right, usually an icon button instance, and carries [`button`](/roles/button/) as a **sibling** of the collapsing container. Inside, it is dropped with a warning.

### States

These roles are typically applied in conjunction with the following states:

| State | Effect | Classify? |
|---|---|---|
| `disabled` | Natively disabled, enforced by the platform | Recommended |
| `readonly` | Native `readonly` | Recommended |
| `required` | Native `required` | Recommended |
| `invalid` | `aria-invalid` | Recommended |
| `placeholder-shown` | Native `:placeholder-shown` | Recommended |
| `hover` / `active` | Native, on the control itself | Recommended, if the library styles it |
| `focus` / `focus-visible` | Native focus indicator | **Optional — prefer the platform default** |

Read more about [states in specs](/settings/states/).

## Specs

Component anatomy typically has elements and roles like:

```yaml
anatomy:
  labelAndValue:
    type: container
    role: textbox
  label:
    type: text
    role: label
  placeholder:
    type: text
    role: placeholder
  value:
    type: text
    role: value
```

## Figma

Annotate the following layers:

- the field container as `role:textbox` — or `password`, `searchbox`, `textarea`
- the value text layer as `role:value`
- the placeholder text layer as `role:placeholder`
- the label text layer as `role:label`
- a required asterisk as `role:indicator`

The container must hold **only** those layers. Icons and affordance buttons go beside it, each with its own role.

## React

### Implementation

```tsx
<TextInput label="Email address" value={email} onChange={(e) => setEmail(e.target.value)} />
<PasswordInput label="Password" autoComplete="current-password" />
<TextArea label="Notes" rows={4} />
```

### Before / After

```tsx
// before
<div className="text-input__label-and-value" data-element="labelAndValue">
  <span className="text-input__label" data-element="label">{p.label}</span>
  {p.displayedContent === "Placeholder" && (
    <span className="text-input__placeholder" data-element="placeholder">{p.placeholder}</span>
  )}
  <span className="text-input__value" data-element="value">&nbsp;</span>
</div>

// after
<label className="text-input__label" data-element="label" htmlFor={controlId}>{p.label}</label>
<input
  id={controlId}
  type="text"
  data-element="labelAndValue"
  value={value}
  onChange={(e) => { setValue(e.target.value); p.onChange?.(e); }}
  placeholder={p.placeholder}
  required={p.required}
/>
```

The placeholder conditional vanishes because it was compensating for the missing control — placeholder is an attribute, and the browser knows when to show it. The lift changes the label's depth, so a float-label library needs restyling; one whose label is already a sibling pays almost nothing.

The same component as `password` differs by two lines — the emitted `type`, and the reveal affordance that survives by sitting beside the collapse:

```tsx
<input id={controlId} type="password" data-element="labelAndValue" value={value}
  onChange={(e) => { setValue(e.target.value); p.onChange?.(e); }}
  autoComplete={p.autoComplete} />
<IconButton {...defaults} data-element="maskedAction" onClick={p.onMaskedActionClick} />
```

### Contract

| Prop | Type | Tier | Generated body |
|---|---|---|---|
| `onChange?` | `(e: ChangeEvent<E>) => void` | MUST | **Wired** — sets the value, then calls the prop |
| `onBlur?` | `(e: FocusEvent) => void` | SHOULD | Stub |
| `onFocus?` / `onKeyDown?` | — | COULD | Forwarded to the element |
| `name?` | `string` | MUST | — form submission identity |
| `autoComplete?` | `string` | SHOULD | Pass-through, no default |
| `rows?` | `number` | COULD | `textarea` only |
| `value` | `string` | — | The existing variant prop |

`E` is the emitted element's type — `HTMLInputElement` for three of the four, `HTMLTextAreaElement` for `textarea`.

## Web Components

Same collapse inside the shadow root. Shadow DOM hides the inner input from a containing form, so the host participates directly through `formAssociated` and `ElementInternals`, reporting value and validity from `willUpdate`.

One thing form association does not recover: **autofill is weaker across a shadow boundary**, because password managers match fields heuristically on surrounding form structure they cannot see into. An explicit `autoComplete` matters more here than in light DOM.

## iOS

Not yet planned. Intended binding:

| Role | Type |
|---|---|
| `textbox` | `TextField` |
| `password` | `SecureField` |
| `searchbox` | `TextField` + `.searchable` |
| `textarea` | `TextEditor` |

`placeholder` becomes the field's prompt. Tapping focuses and opens the keyboard; VoiceOver announces the label and the field type.

## Android

Not yet planned. Intended binding:

| Role | Type |
|---|---|
| `textbox` | `TextField` |
| `password` | `TextField` + `PasswordVisualTransformation` |
| `searchbox` | `SearchBar` |
| `textarea` | `TextField(singleLine = false)` |

**One type plus three parameter values**, where web has four spellings and iOS three types plus a modifier. Carrying the distinction in the concept name is what lets each transform map it with a lookup table; collapsing to one concept with modifier fields would move the same information into a second schema surface without removing any of it.

## Additional details

### Where `textarea` differs

`<textarea>` has no `value` attribute — its value is its content.

- Never self-closing. An empty field emits no children rather than `value=""`
- `rows` is emitted where the spec carries a height expressible as a line count; otherwise the stylesheet governs
- `type` is never emitted — the element carries no `type` attribute

### Where `searchbox` differs

`<input type="search">` brings a user-agent clear affordance the design did not draw. The `css` transformer suppresses it alongside the other UA resets. Where the design draws its own clear affordance, it is a `button` sibling of the collapsing container, as the password reveal is.

### Autofill is the consumer's to set

A text field with no `autocomplete` is handled badly by browsers and password managers, so the prop is in the contract and the generated code says it should be set. The transform will not choose a value: the same password component is `current-password` on a sign-in form and `new-password` on a registration form, and guessing one harms the other.

Nor is it annotated. Annotations carry two **categorical** keys, `role` and `action`, each naming a concept from a governed vocabulary. Autofill is neither identity nor behavior; it is one of a long tail of platform attributes — input mode, spellcheck, enterkeyhint — and admitting the first makes the annotation surface an API with no principle saying where it stops.

The obligation is made visible instead:

```tsx
/**
 * Autofill hint. Set this — a password field without one autofills badly.
 * `current-password` on a sign-in form, `new-password` on a registration form.
 */
autoComplete?: string;
```

### Wired state

`onChange` follows [the wired state model](/roles/#the-wired-state-model): internal state seeded from the value prop, set on input, consumer callback after. The field is typeable before a consumer attaches anything.

Prerequisite: a resolved `value` binding, either an existing variant prop or the `value` convention in `conventions/specs.yaml`. Without it the handler degrades to a stub and warns.

### Accessible name

From the `label` part, lifted out beside the control and associated by `htmlFor`.

## See also

- [value](/roles/value/) — the part driving the collapse, and where `placeholder` is described
- [checkbox](/roles/checkbox/) — the proxy alternative for selection controls
- [button](/roles/button/) — reveal and clear affordances beside a text field
- [group](/roles/group/) — grouping several fields under one legend
- [Roles overview](/roles/) — the vocabulary and how roles are authored
