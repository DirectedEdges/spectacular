---
title: "textbox, password, searchbox, and textarea"
description: "Turn the elements standing in for a text control into a real input, keeping the box the field is drawn as"
---

Four roles cover free-text entry. Without one, a text input is a box of styled text elements standing in for a control — a label span, a conditional placeholder span, a value span — with no input anywhere. The component is render-only: no focus, no typing, no form participation, no label association, and the `:placeholder-shown`, `:disabled`, and `:focus-visible` selectors the `css` transformer emits target states the markup can never enter.

With one, the field keeps everything the design drew and the value span becomes a real control.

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

### Where the control goes

A field is two things: a **box** — the border, radius, background, padding and row that make it look like a field — and a **value area** inside it where typing appears. The role keeps the box and puts the control in the value area.

| Element | Result |
|---|---|
| The element carrying the role | Stays as it is, keeping its border, radius, background, padding, direction and gap |
| `value` | **Becomes the control.** It keeps its own class and its own track in the layout, so the field's text styling and sizing reach the input |
| `placeholder` | Becomes the `placeholder` attribute; its text styling becomes `::placeholder`. The layer itself does not draw |
| Everything else in the box | Renders where it was drawn — a leading icon keeps its track, a pinned overlay stays pinned, a slot composes, a label drawn above the value keeps the stack that positions it |

Nothing is dropped and nothing is relocated, so a field with icons, affordances, a focus ring or a floating label needs no restructuring.

Two consequences worth knowing:

- **The box's padding is outside the control**, so the box forwards a click to it. Pressing anywhere in the field starts typing; an affordance inside the box that handles its own clicks is unaffected.
- **The focus ring belongs to the box.** The control's own outline is cleared, because a second ring inside the first is the browser outlining an element the reader does not perceive as the control. A component that draws no focus state of its own gets the platform ring on its box rather than losing one.

A password field's reveal affordance stays where it is drawn, inside the box, and carries [`button`](/roles/button/) so it is operable and announced.

### When the whole element becomes the control

Where **nothing carries `value`**, there is no element to put the control in and the role replaces its element outright. The subtree is consumed: `placeholder` becomes the attribute, `label` and `indicator` are re-emitted beside the control, and anything else is dropped with a warning naming it.

This is a field that has not been finished rather than a second way to author one. Annotate the text layer the typed value is drawn with, and the field keeps its box.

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
  field:
    type: container
    role: textbox
  leadingIcon:
    type: glyph
    role: decoration
  value:
    type: text
    role: value
  placeholder:
    type: text
    role: placeholder
  clearAction:
    type: instance
    role: button
```

Only three of those carry a role the control reads. `leadingIcon` and `clearAction` are annotated for what they *are* — a decoration, a button — not for where they go; they render on either side of the value because that is where the layout puts them.

## Figma

Annotate the following layers:

- the field container as `role:textbox` — or `password`, `searchbox`, `textarea`
- the value text layer as `role:value`
- the placeholder text layer as `role:placeholder`
- the label text layer as `role:label`
- a required asterisk as `role:indicator`

Put the role on the layer that **is** the box — the one with the border, radius, background and padding. A frame one level above it usually carries nothing but a direction and a gap, and annotating that one gives you a field whose box is a child rather than the field itself.

Everything else in the box renders where you drew it, so no icon, affordance or overlay needs moving:

| How you drew it | What happens |
|---|---|
| A fixed-width icon beside the value | Keeps its own track; the value takes the space left |
| An element set to hug | The same, sized to its content |
| A layer pinned over the field | Stays pinned and out of flow, so the value scrolls underneath it |
| A label above the value, inside the box | Stays above it, in the stack you drew |

**A pinned overlay needs a background fill.** It reserves no space, so a long value runs under it, and the fill is what hides the text. Painting it with the field's own surface keeps it correct as the field changes state.

## Assemblies that work

Seven real libraries, with every name removed — the shapes are the point. Five of the seven need no restructuring at all, which is the useful finding: this is a description of how fields are already drawn, not a new thing to ask of them.

### Value only

```
field            role: textbox      border, radius, padding, row
  placeholder    role: placeholder
  value          role: value
```

The simplest field, and the one every other case is this plus something. Nothing to decide.

### A fixed icon on each side

```
field            role: textbox
  leadingIcon    instance, 16px fixed   role: decoration
  value          role: value
  clearAction    instance, 16px fixed   role: button
```

Both siblings reserve their own width, so the control takes what is left. The clear affordance carries `button` because it is operable — without it the element still renders, correctly placed, but is not focusable or announced.

### Icons inside grouping frames

```
field            role: textbox
  leadingGroup   container              ← a frame holding one icon
    icon         glyph                  role: decoration
  valueGroup     container
    value        role: value
  trailingGroup  container
    icon2        glyph                  role: decoration
```

A wrapper around a slot's content is normal and needs nothing. The gap between the three comes from `field`'s own spacing, not the wrappers.

### A pinned affordance group, and a focus ring

```
field            role: textbox
  focusRing      container, pinned, inset -4, no fill
  startGroup     container, hug
    startIcon    glyph                  role: indicator
  value          role: value
  placeholder    role: placeholder
  endGroup       container, PINNED, inset 1, own background fill
    inlineAction text                   role: button
    endIcon      glyph                  role: indicator
```

All three placement behaviours at once. `startGroup` is in flow and reserves its width; `endGroup` is pinned, reserves nothing, and its opaque fill is what hides a long value scrolling underneath. `focusRing` is pinned too but sits *outside* the box and paints a ring rather than a mask — a pinned element with no fill is only a problem when it covers the value.

### A floating label, and a composition slot

```
field              role: textbox        radius, padding, height, fill
  border           container, pinned, full-bleed, stroke only
  row              container            horizontal, gap
    startVisual    slot
    stack          container            VERTICAL
      labelRow     container            horizontal
        label      role: label
        required   text                 role: indicator
      value        role: value
      placeholder  role: placeholder
```

The label sits above the value **and** above the start visual, which is what a floating label is. It needs no separate concept: it is a `label` part that happens to be drawn inside the box, and the stack the design already has is what positions it.

Note the stroke lives on a pinned full-bleed child rather than on the box. That is deliberate in libraries that change stroke weight on focus without reflowing the row, and it is fine — the box is the element carrying the role, whether it paints its own border or delegates to a child.

### Two that do not work yet

**A composed control.** Where the value is an instance of another component rather than a text layer, there is no element for the control to be drawn at — a part concept on an instance routes to the composed component instead. Such a field has no path today: annotate it and the box collapses, leave it and there is no control at all.

**No value layer.** A box annotated as a field with no `value` anywhere is an unfinished field. The role has nothing to bind and nothing to draw at, so it falls back to replacing the element outright. Annotate the text layer the typed value is drawn with.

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
<div className="text-input__field" data-element="field">
  <span className="text-input__leading-icon" data-element="leadingIcon" />
  {p.displayedContent === "Placeholder" && (
    <span className="text-input__placeholder" data-element="placeholder">{p.placeholder}</span>
  )}
  <span className="text-input__value" data-element="value">&nbsp;</span>
  {p.showClear && <Icon className="text-input__clear-action" data-element="clearAction" />}
</div>

// after
<div
  className="text-input__field"
  data-element="field"
  onPointerDown={(e) => { if (e.target !== e.currentTarget) return; e.preventDefault();
    (e.currentTarget.querySelector('input,textarea') as HTMLElement | null)?.focus(); }}
>
  <span className="text-input__leading-icon" data-element="leadingIcon" />
  <input
    className="text-input__value"
    data-element="value"
    id={controlId}
    type="text"
    value={value}
    onChange={(e) => { setValue(e.target.value); p.onChange?.(e); }}
    placeholder={p.placeholder}
    required={p.required}
  />
  {p.showClear && <Icon className="text-input__clear-action" data-element="clearAction" />}
</div>
```

The field keeps its box, the icons keep their tracks, and the value span becomes the input in place — so the stylesheet's rules for `__value` now govern a real control rather than a span that stood in for one. The placeholder conditional vanishes because it was compensating for the missing control: placeholder is an attribute, and the browser knows when to show it.

The same component as `password` differs by one line — the emitted `type`. Its reveal affordance stays inside the box where it was drawn.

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

The same box and the same control inside the shadow root. Shadow DOM hides the inner input from a containing form, so the host participates directly through `formAssociated` and `ElementInternals`, reporting value and validity from `willUpdate`.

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

`<input type="search">` brings a user-agent clear affordance the design did not draw. The `css` transformer suppresses it alongside the other UA resets. Where the design draws its own clear affordance, it renders where it was drawn and carries `button`, as the password reveal does.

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

From the `label` part, associated by `htmlFor`. The label renders where the design drew it — beside the field, or above the value inside the box for a floating label — and the association is the same either way.

## See also

- [value](/roles/value/) — the part the control is drawn at, and where `placeholder` is described
- [checkbox](/roles/checkbox/) — the proxy alternative for selection controls
- [button](/roles/button/) — reveal and clear affordances beside a text field
- [group](/roles/group/) — grouping several fields under one legend
- [Roles overview](/roles/) — the vocabulary and how roles are authored
