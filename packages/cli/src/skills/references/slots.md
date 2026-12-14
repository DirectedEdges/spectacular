<!--
  Reference shipped beside specs-cli.authoring.primer — not an invokable skill.
  Canonical; `specs skills install` overwrites it on every refresh.
-->

# Reference: slots across the three files

Load with the **api pack**, before `api.yaml`. Assumes `specs-cli.authoring.primer` is read.

A slot is a prop the component exposes for content it does not define. Authoring one touches all three concern files, and this traversal is what the reference carries — the schema describes each node, and `rules/slots.yaml` beside this skill carries every judgment about declaring, constraining, filling, and sizing one. Where this file and that one seem to overlap, the rules file governs.

## One relationship, three files

| Step | File | What is written |
|---|---|---|
| 1. Declare the slot | `api.yaml` | `props.<slot>: {type: slot}` — optionally `defaultSlot: true` (at most one), `anyOf`, `minChildren`/`maxChildren` |
| 2. Bind an element to it | `variants.yaml` | the slot-bearing element's `children: {$binding: '#/props/<slot>', examples: [{$slotContent: …}, …]}` — a `SlotBinding`; `examples[0]` is the authored default fill |
| 3. Author the fills | `examples.yaml` | `slotContentExamples.<name>` — an anatomy + elements + layout triplet, complete in itself |

Step 2 cannot validate before step 3 exists. That is expected, and `rules/slots.yaml · authoringOrder` says what to do about it.

## The two ways a fill arrives

| Form | How it is written | Can it name which slot? |
|---|---|---|
| Default slot | the filling instance is nested as an ordinary child element; the nesting *is* the fill | No — there is at most one `defaultSlot` |
| Named slot | the fill is authored in `slotContentExamples` and bound through a `$slotContent` pointer | Yes |

Nothing points between levels in the default-slot form. Which form applies when is `rules/slots.yaml · fills`.

## The default-slot form needs a convention declared

`defaultSlot: true` names the prop in one component. The **`slots.default` convention** in `config/conventions/specs.yaml` names the prop the whole library composes through, and nothing nests a fill as plain children without it:

```yaml
slots:
  default:
    match:
      - children
      - items
```

It ships commented out, while `settings.yaml` ships `defaultSlotContent: true`. So the setting asking for default slot content is on and the convention it reads is off, and a component can declare `defaultSlot: true`, validate clean, and still emit no default content — with nothing saying why. Two workspaces lost a button's label to exactly this.

**Before authoring a `defaultSlot`, read `config/conventions/specs.yaml` and check `slots.default.match` names the prop.** If the block is commented out, say so and stop — raising it is a library-wide decision, not a per-component one.

## The pointer grammar

| Pointer | Resolves to |
|---|---|
| `#/components/<key>/slotContentExamples/<name>` | a named fill in that spec's examples file |
| `#/components/<key>/subcomponents/<sub>/slotContentExamples/<name>` | a named fill owned by a subcomponent slice |

`<key>` is the spec folder key, and the `components` segment names the whole spec-key space — a composition addresses other specs' fills *and its own* through the same form. These two are the only forms the emitters resolve; `rules/slots.yaml · pointers` carries the prohibition on the third form the schema documents.

`specs validate` resolves every pointer, and a dangling one is an error.

## A fill is a self-contained triplet

A `slotContentExamples` entry declares its **own** anatomy, describes every one of its own elements, and arranges them with its own layout tree. Each is checked against that triplet's anatomy, never against the host component's.

An element inside a triplet may be `type: instance` with `instanceOf` naming any workspace component. That is how composed content nests real components, and how a fill can itself contain a component that has slots — see `references/layout.md` for arranging a hierarchy that deep.

## Filling another component's slot

When an `instanceExamples` entry or a nested instance's `propConfigurations` sets a slot prop, the value is a `$slotContent` pointer:

```yaml
instanceExamples:
  items:
    withActions:
      propConfigurations:
        children: {$slotContent: '#/components/tooltip/slotContentExamples/tooltip__children__rich'}
```

Never inline content and never a `$binding` there — `rules/examples.yaml · instanceExamples` carries why.

## The slot-only component

A component whose entire content area is one slot has no wrapper: the root *is* the slot (`root: {type: slot}`), the same collapse a text-only or glyph-only component gets. A `container` root is earned only by a sibling element beside the slot. Generated specs can show a different shape — capture sometimes leaves a wrapper the collapse did not remove — and that shape is capture evidence, not the authored contract; `rules/anatomy.yaml · elements` governs.

The same caution covers the capture record members (`content`, `styles`, `children`, and the legacy `promotedPrimitive`) seen inside generated fills: they are the generator's value cache for the renderer's round trip, never an authoring surface. An authored fill declares the instance and its props — whether it renders back as a primitive is the `conventions.primitives` table's statement, and `$extensions: {com.figma: {render: instance}}` is the one authored override, pinning the real instance. `rules/anatomy.yaml · extensions` governs.

## Where to go deeper

| Question | Goes to |
|---|---|
| Should this be a slot at all, and how is it constrained and sized? | `rules/slots.yaml` |
| What shape does `SlotBinding` or `SlotProp` take? | `Props.ts`, `Element.ts`, and the schema's property descriptions |
| How do I arrange and nest the fill's own contents? | `references/layout.md` |
| The part only exists inside this component | `references/subcomponents.md` |
