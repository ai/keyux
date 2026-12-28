# KeyUX

JS library to improve the keyboard UI of web apps. It is designed not only
for **a11y**, but also to create **professions tools** where users prefer
to use the keyboard.

- Add **hotkeys** with `aria-keyshortcuts`.
- Show a button’s `:active` state when a hotkey is pressed.
- Enable **navigation with keyboard arrows** in `role="menu"` lists.
- Jump to the next section according to `aria-controls` and back
  with <kbd>Esc</kbd>.
- Show and hide submenus of `role="menu"`.
- Allow users to **override hotkeys**.
- **2 KB** (minified and brotlied). No dependencies.
- Vanilla JS and works with any framework including React, Vue, Svelte.

```jsx
export const Button = ({ hotkey, children }) => {
  return (
    <button aria-keyshortcuts={hotkey}>
      {children}
      {likelyWithKeyboard(window) && <kbd>{getHotKeyHint(window, hotkey)}</kbd>}
    </button>
  )
}
```

See [demo page](https://ai.github.io/keyux/)
and [example](./test/demo/index.tsx):

https://github.com/user-attachments/assets/bcd78271-cf76-45a3-8beb-4f3cea69c143

---

- [Install](#install)
- [Hotkeys](#hotkeys)
  - [Hotkeys Hint](#hotkeys-hint)
  - [Pressed State](#pressed-state)
  - [Hotkeys Override](#hotkeys-override)
  - [Hotkeys for List](#hotkeys-for-list)
  - [Meta instead of Ctrl on Mac](#meta-instead-of-ctrl-on-mac)
- [Focus Groups](#focus-groups)
  - [`focusgroup` attribute](#focusgroup-attribute)
  - [Menu](#menu)
  - [Listbox](#listbox)
  - [Tablist](#tablist)
  - [Toolbar](#toolbar)
- [Focus Jumps](#focus-jumps)
  - [Jump by Code](#jump-by-code)
  - [Nested Menu](#nested-menu)
- [Columns](#columns)
- [Focus Arrows](#focus-arrows)

---

<img src="https://cdn.evilmartians.com/badges/logo-no-label.svg" alt="" width="22" height="16" />  KeyUX is built by <b><a href="https://evilmartians.com/">Evil Martians</a></b>, an American design and engineering consultancy for <b>developer tools, AI, and cybersecurity startups</b>.

---

## Install

```sh
npm install keyux
```

Then add the `startKeyUX` call with the necessary features to the main JS file.

```js
import {
  hiddenKeyUX,
  hotkeyKeyUX,
  hotkeyOverrides,
  jumpKeyUX,
  focusGroupKeyUX,
  focusGroupPolyfill,
  pressKeyUX,
  startKeyUX
} from 'keyux'

const overrides = hotkeyOverrides({})

startKeyUX(window, [
  hotkeyKeyUX([overrides]),
  focusGroupKeyUX(),
  focusGroupPolyfill(),
  pressKeyUX('is-pressed'),
  jumpKeyUX(),
  hiddenKeyUX()
])
```

## Hotkeys

When the user presses a hotkey, KeyUX will click on the button or link
with the same hotkey in `aria-keyshortcuts`.

For instance, KeyUX will click on this button if user press
<kbd>Alt</kbd>+<kbd>B</kbd> or <kbd>⌥</kbd> <kbd>B</kbd>.

```jsx
<button aria-keyshortcuts="alt+b">Bold</button>
```

You can use hotkey to move focus to text input or textarea:

```jsx
<input type="search" aria-keyshortcuts="s" placeholder="S" />
```

The hotkey pattern should contain modifiers like `meta+ctrl+alt+shift+b`
in this exact order.

To enable this feature, call `hotkeyKeyUX`:

```js
import { hotkeyKeyUX, startKeyUX } from 'keyux'

startKeyUX(window, [hotkeyKeyUX()])
```

Symbols are compared by the typed character: `aria-keyshortcuts="?"` works
on any keyboard layout, even if it needs <kbd>Shift</kbd>. Letters work on
non-Latin layouts too.

If the element with hotkey has `aria-controls` and you use `jumpKeyUX()`,
focus will [jump](#focus-jumps) there.

Hotkeys inside block with `inert` or `aria-hidden` attribute will be ignored.
You can use it, to disable page’s hotkeys when dialog is shown:

```html
<main inert>
  <button aria-keyshortcuts="h">Help</button>
  <!-- Will be ignored -->
</main>
<dialog>…</dialog>
```

### Hotkeys Hint

You can render the hotkey hint from the `aria-keyshortcuts` pattern in
a prettier way:

```jsx
import { likelyWithKeyboard, getHotKeyHint } from 'keyux'

export const Button = ({ hokey, children }) => {
  return (
    <button aria-keyshortcuts={hotkey}>
      {children}
      {likelyWithKeyboard(window) && <kbd>{getHotKeyHint(window, hotkey)}</kbd>}
    </button>
  )
}
```

`likelyWithKeyboard()` returns `false` on mobile devices where user is unlikely
to be able to use hotkeys (but it is still possible by connecting an
external keyboard).

`getHotKeyHint()` replaces modifiers for Mac and makes text prettier.
For instance, for `alt+b` it will return `Alt + B` on Windows/Linux or `⌥ B`
on Mac.

If you’re using overrides, pass the same override config both to `hotkeyKeyUX()`
and `getHotKeyHint()` for accurate hints:

```js
import { getHotKeyHint, hotkeyOverrides, hotkeyKeyUX, startKeyUX } from 'keyux'

let config = { 'alt+b': 'b' }

startKeyUX(window, [
  hotkeyKeyUX([hotkeyOverrides(config)]) // Override B to Alt + B
])
getHotKeyHint(window, 'b', [hotkeyOverrides(config)]) // Alt + B
```

One-letter hotkeys (like <kbd>B</kbd>) will be ignored if user’s focus is inside
text inputs or [focus groups](#focus-groups). This is why for general hotkeys
we recommend add some modifier like <kbd>Alt</kbd>+<kbd>B</kbd>.

### Pressed State

KeyUX can set class to show pressed state for a button when user
presses a hotkey. It will make the UI more responsive.

```js
import { hotkeyKeyUX, startKeyUX, pressKeyUX } from 'keyux'

startKeyUX(window, [pressKeyUX('is-pressed'), hotkeyKeyUX()])
```

```css
button {
  &:active,
  &.is-pressed {
    transform: scale(0.95);
  }
}
```

overriding
You can use
[`postcss-pseudo-classes`](https://github.com/giuseppeg/postcss-pseudo-classes)
to automatically add class for every `:active` state in your CSS.

### Hotkeys Override

Many users want to override hotkeys because your hotkeys can conflict with
their browser’s extensions, system, or screen reader.

KeyUX allows overriding hotkeys using tranforms. Use the `hotkeyOverrides()`
tranformer with `hotkeyKeyUX()` and `getHotKeyHint()`.

You will need to create some UI for users to fill this object like:

```js
const overrides = {
  'alt+b': 'b' // Override B to Alt + B
}
```

Then KeyUX will click on `aria-keyshortcuts="b"` when
<kbd>Alt</kbd>+<kbd>B</kbd> is pressed, and
`getHotKeyHint(window, 'b', [hotkeyOverrides(overrides)])` will return
`Alt + B`/`⌥ B`.

### Hotkeys for List

Websites may have hotkeys for each list element. For instance, for “Add to card”
button in shopping list.

To implement it:

1. Hide list item’s buttons by `data-keyux-ignore-hotkeys` from global search.
2. Make list item focusable by `tabindex="0"`. When item has a focus,
   KeyUX ignores `data-keyux-ignore-hotkeys`.

```jsx
<li data-keyux-ignore-hotkeys tabIndex={0}>
  {product.title}
  <button aria-keyshortcuts="a" tabIndex={-1}>
    Add to card
  </button>
</li>
```

If you have common panel with actions for focused item, you can use
`data-keyux-hotkeys` with ID of item’s panel. It also works for everything
inside the element with `data-keyux-hotkeys`.

```js
<ul>
  {products.map(product => {
    return <li data-keyux-hotkeys="panel" tabIndex={0} key={product.id}>
      {product.title}
    </li>
  })}
</ul>
<div id="panel" data-keyux-ignore-hotkeys>
  <button aria-keyshortcuts="a" tabIndex={-1}>Add to card</button>
</div>
```

### Meta instead of Ctrl on Mac

It’s common to use the <kbd>Meta</kbd> (or <kbd>⌘</kbd>) modifier for hotkeys
on Mac, while Windows and Linux usually favor the <kbd>Ctrl</kbd> key. To provide
familiar experience on all platforms, enable the Mac compatibility transform:

```js
import { hotkeyMacCompat, hotkeyKeyUX, startKeyUX, getHotKeyHint } from 'keyux'

const mac = hotkeyMacCompat()
startKeyUX(window, [hotkeyKeyUX([mac])])
getHotKeyHint(window, 'ctrl+b', [mac]) // Ctrl+B on Windows/Linux and ⌘+b on Mac
```

Hotkeys pressed with the <kbd>Meta</kbd> modifier will work as if
the <kbd>Ctrl</kbd> modifier was pressed. Real <kbd>Ctrl</kbd> will not call
these hotkeys, since Mac uses it for text editing.

## Focus Groups

Using only <kbd>Tab</kbd> for navigation is not very useful. User may need to
press it too many times to get to their button (also non-screen-reader users
don’t have quick navigation).

### `focusgroup` attribute

Key UX has polyfill for [`focusgroup` attribute](https://open-ui.org/components/focusgroup.explainer/) to mark groups where user will move `:focus`
by arrows. It does nothing if the browser supports the attribute.

```html
<div focusgroup="toolbar">
  <button type="button">Copy</button>
  <button type="button">Paste</button>
  <button type="button">Cut</button>
</div>
```

Start with behavior: `toolbar`, `tablist`, `radiogroup`, `listbox`, `menu`,
or `menubar`. Browsers ignore the attribute without it. Then you can add:

- `inline` or `block` for horizontal or vertical arrows.
- `wrap` or `nowrap` for cyclic focus movement within a group.
- `nomemory` to not restore last focus position.

`focusgroup="none"` excludes element from arrow key navigation.

Items can be any focusable elements. If they have own links and buttons,
hide them from the group by `tabindex="-1"`:

```html
<ul focusgroup="toolbar block">
  <li tabindex="0">Post 1 <button tabindex="-1">Like</button></li>
  <li tabindex="0">Post 2 <button tabindex="-1">Like</button></li>
</ul>
```

To enable this feature, call `focusGroupPolyfill`.

```js
import { focusGroupPolyfill } from 'keyux'

startKeyUX(window, [focusGroupPolyfill()])
```

### Menu

To reduce Tab-list you can group website’s menu
into [`role="menu"`](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Roles/menu_role)
with arrow navigation.

```html
<nav role="menu">
  <a href="/" role="menuitem">Home</a>
  <a href="/catalog" role="menuitem">Catalog</a>
  <a href="/contacts" role="menuitem">Contacts</a>
</nav>
```

Arrows skip items with `focusgroup="none"`.

Users will use <kbd>Tab</kbd> to get inside the menu, and will use either
arrows or <kbd>Home</kbd>,
<kbd>End</kbd> or an item name to navigate inside. User can search the menu item
by typing the first characters of the item text.

To enable this feature, call `focusGroupKeyUX`.

```js
import { focusGroupKeyUX } from 'keyux'

startKeyUX(window, [focusGroupKeyUX()])
```

### Listbox

The [`role="listbox"`](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Roles/listbox_role)
is used for lists from which a user may select one or
more items which are static and, unlike HTML `<select>` elements,
may contain images.

```html
<ul role="listbox">
  <li tabindex="0" role="option">Pizza</li>
  <li tabindex="0" role="option">Sushi</li>
  <li tabindex="0" role="option">Ramen</li>
</ul>
```

Users will use <kbd>Tab</kbd> to get inside the listbox, and will use either
arrows or <kbd>Home</kbd>,
<kbd>End</kbd> or an item name to navigate inside.

To enable this feature, call `focusGroupKeyUX`.

```js
import { focusGroupKeyUX } from 'keyux'

startKeyUX(window, [focusGroupKeyUX()])
```

### Tablist

The [`role="tablist"`](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Roles/tablist_role)
identifies the element that serves as the container for a set of tabs.
The tab content should be marked by `[role="tabpanel']`.

```html
<div role="tablist">
  <button role="tab">Home</button>
  <button role="tab">About</button>
  <button role="tab">Contact</button>
</div>
```

Users will use <kbd>Tab</kbd> to get inside the tablist, and will use either
arrows or <kbd>Home</kbd>,
<kbd>End</kbd>.

To enable this feature, call `focusGroupKeyUX`.

```js
import { focusGroupKeyUX } from 'keyux'

startKeyUX(window, [focusGroupKeyUX()])
```

### Toolbar

The [`role="toolbar"`](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Roles/toolbar_role)
defines the containing element as a collection of commonly used function buttons
or controls represented in a compact visual forms. Buttons inside the `toolbar`
must have `type="button"` attribute because the default one is `submit`.

```html
<div role="toolbar">
  <div>
    <button type="button">Copy</button>
    <button type="button">Paste</button>
    <button type="button">Cut</button>
  </div>
  <div>
    <input type="checkbox" />
  </div>
</div>
```

Users will use <kbd>Tab</kbd> to get inside the tablist, and will use either
arrows or <kbd>Home</kbd>,
<kbd>End</kbd>.

To enable this feature, call `focusGroupKeyUX`.

```js
import { focusGroupKeyUX } from 'keyux'

startKeyUX(window, [focusGroupKeyUX()])
```

## Focus Jumps

After finishing in one section, you can move user’s focus to the next step
to save time. For example, you can move the cursor to the page after the user
selects it from the menu. Or, you can move the focus to the item’s form after
the user selects an item in the list.

You can control where the focus moves next with `aria-controls`.

```jsx
<div role="menu">
  {products.map(({ id, name }) =>
    <button role="menuitem" aria-controls="product_form">{name}</button>
  )}
</div>

<div id="product_form">
  …
</div>
```

On <kbd>Esc</kbd> the focus will jump back.

You can add `aria-controls` to `<input>` to make the focus jump
on <kbd>Enter</kbd>.

```html
<input type="search" aria-controls="search_results" />
```

To enable this feature, call `jumpKeyUX`.

```js
import { focusGroupKeyUX, jumpKeyUX } from 'keyux'

startKeyUX(window, [focusGroupKeyUX(), jumpKeyUX()])
```

Focus goes to the first interactive element. Set `data-keyux-jump` to choose
another place: a list to put focus on its item, or an element with `tabindex`.

```html
<main id="page">
  <a href="/settings">Settings</a>
  <ul data-keyux-jump>
    <li tabindex="0">Post 1</li>
  </ul>
</main>
```

If the content is still loading, set `aria-busy="true"` to the area.
KeyUX will wait for the end of loading.

### Closing Dialogs

Set <kbd>Esc</kbd> as a hotkey of the close button. KeyUX will click
on it and return the focus to the place from which the dialog was opened.

```html
<dialog id="post" open>
  <button aria-label="Close" aria-keyshortcuts="Escape">×</button>
  …
</dialog>
```

It works in text fields too. If the focus is outside of the dialog, <kbd>Esc</kbd>
will close the dialog, but will not move the focus.

You need both `hotkeyKeyUX` and `jumpKeyUX`.

```js
import { hotkeyKeyUX, jumpKeyUX } from 'keyux'

startKeyUX(window, [hotkeyKeyUX(), jumpKeyUX()])
```

### Jump by Code

If the area was opened not by a link or a button, call `jumpTo`:

```js
import { jumpTo } from 'keyux'

openNextPage()
jumpTo(window, 'page')
```

### Nested Menu

You can make nested menus with KeyUX with `aria-controls`
and `aria-hidden="true"`.

```html
<button aria-controls="edit" aria-haspopup="menu">Edit</button>

<div id="edit" hidden aria-hidden="true" role="menu">
  <button role="menuitem">Undo</button>
  <button role="menuitem" aria-controls="find" aria-haspopup="menu">
    Find
  </button>
</div>

<div id="find" hidden aria-hidden="true" role="menu">
  <button role="menuitem">Find…</button>
  <button role="menuitem">Replace…</button>
</div>
```

You can make the nested menu visible by diabling `hidden`, but you will
have to set `tabindex="-1"` manually.

To enable this feature, call `hiddenKeyUX`.

```js
import { focusGroupKeyUX, jumpKeyUX, hiddenKeyUX } from 'keyux'

startKeyUX(window, [focusGroupKeyUX(), jumpKeyUX(), hiddenKeyUX()])
```

## Columns

If your app has a few columns, for instance, menu, list, and details, user
can move between them by <kbd>←</kbd> and <kbd>→</kbd>.

```js
import { columnsKeyUX, focusGroupKeyUX, startKeyUX } from 'keyux'

startKeyUX(window, [
  focusGroupKeyUX(),
  columnsKeyUX(() => ['#menu', '#list', '#details'])
])
```

- <kbd>→</kbd> presses the focused link or button with `aria-controls`
  or `aria-haspopup` and moves focus to the next column. For list items it
  presses the element with `aria-keyshortcuts="enter"` inside.
- <kbd>→</kbd> on the opened item (with `aria-current`) only moves focus.
- <kbd>←</kbd> returns to the opened item or to the last focused element.

Text fields, sliders, tabs, and other elements, which need these arrows,
work as before.

## Focus Arrows

KeyUX can tell what arrows work on the focused element. You can show them
to user by CSS:

```js
import { focusArrowsKeyUX, focusGroupKeyUX, startKeyUX } from 'keyux'

startKeyUX(window, [focusGroupKeyUX(), focusArrowsKeyUX()])
```

KeyUX will set `data-keyux-arrows` attribute on `<html>`:

```html
<html data-keyux-arrows="up down back">
```

- `up`, `down`, `left`, `right` move inside the same menu or list.
- `back` and `forward` move between [columns](#columns).

Put the hint anywhere on the page and CSS will place it near the focus:

```html
<div class="arrow is-down" aria-hidden="true">↓</div>
```

```css
:focus-visible {
  anchor-name: --focus;
}
.arrow {
  position: fixed;
  position-anchor: --focus;
  display: none;
}
.arrow.is-down {
  position-area: bottom;
  position-try-fallbacks: flip-block;

  [data-keyux-arrows~='down'] & {
    display: block;
  }
}
```
