# Change Log

This project adheres to [Semantic Versioning](http://semver.org/).

## 0.12.1

- Added `Escape` hotkey support for close button of dialogs.
- Fixed focus moving on holding <kbd>Esc</kbd>.

## 0.12.0

- Added `columnsKeyUX()` to move between columns by `←` and `→`.
- Added `focusArrowsKeyUX()` to show working arrows near the focus by CSS.
- Added `jumpTo()` to move focus into the area opened by code.
- Added `data-keyux-jump` to choose where the focus will jump.
- Added `aria-busy` support to wait for loading before the jump.
- Added focus jump after hotkey on element with `aria-controls`.
- Added hotkeys with symbols on any keyboard layout and inside menus.
- Added `data-keyux-hotkeys` support for elements inside the item.
- Added `focusgroup="none"` support to `focusGroupKeyUX()`.
- Added any focusable items to `focusGroupPolyfill()`.
- Added arrow symbols to `getHotKeyHint()`.
- Changed `focusGroupPolyfill()` to use native `focusgroup` if browser has it.
- Changed `hotkeyMacCompat()` to ignore real `Ctrl` on Mac.
- Changed hotkeys to run only once when the key is held.
- Fixed `⌥` hotkeys on non-QWERTY layouts on Mac.
- Fixed typing symbols by `⌥` in text fields on Mac.
- Fixed jump taking focus back if user or page already moved it.

## 0.11.8

- Fixed focus jumps stopping after 50 jumps or one missing area.

## 0.11.7

- Fixed focus group items becoming unreachable by `Tab`.

## 0.11.6

- Fixed skipping disabled items in focus group navigation (by @TrySound).

## 0.11.5

- Fixed jump key detection during IME composition.

## 0.11.4

- Fixed hotkeys detection during IME composition.

## 0.11.3

- Fixed nested menu support in `focusGroupKeyUX()`.

## 0.11.2

- Fixed digit with ⌥ hotkeys support on MacOS (by Egor Kolesnikov).

## 0.11.1

- Fixed hotkeys with `Alt` on MacOS (by @mira-kovar).

## 0.11.0

- Added `focusgroup` limited polyfill (by @echo-vladimir & @mezhnin).

## 0.10.0

- Added support for hotkey with any modifier (`Alt`/`Meta`) inside text input.
- Added click by `Space` key support to `pressKeyUX()`.

## 0.9.0

- Added `inert` and `aria-hidden` support.

## 0.8.3

- Fixed `contenteditable` support (by @vitalybaev).

## 0.8.2

- Fixed hotkey with space support (by @vitalybaev).

## 0.8.1

- Fixed hotkeys with space (by @vitalybaev).

## 0.8.0

- Added ability to put focus to text input by hotkey.

## 0.7.2

- Fixed Safari support.

## 0.7.1

- Add support for hotkey with `Alt` on focus in text fields.

## 0.7.0

- Changed hotkeys override API with transformers (by @myandrienko).
- Added `hotkeyMacCompat` transformer (by @myandrienko).

## 0.6.2

- Reduced npm package size.

## 0.6.1

- Fixed `aria-controls` jump with loader in next menu.
- Fixed blur on `Esc` on last element of jump queue.
- Fixed pressed state on pressing two hotkeys.

## 0.6.0

- Added `toolbar` support to `focusGroupKeyUX()` (by @dmitry-kurmanov).

## 0.5.0

- Renamed `menuKeyUX()` to `focusGroupKeyUX()` (by @dmitry-kurmanov).
- Added more `role` to `focusGroupKeyUX()` (by @dmitry-kurmanov).

## 0.4.0

- Added hotkeys for list items (by Fedorov Ignatij).

## 0.3.1

- Fixed jumps for slow client-render apps.

## 0.3.0

- Changed modifier order for Windows canonical order (by @myandrienko).
- Improved Mac OS X support in `getHotKeyHint` (by @myandrienko).
- Fixed listeners leak in `pressKeyUX` (by @ilyhryh).
- Fixed docs (by @myandrienko, @lentsd, and @maximal).

## 0.2.1

- Fixed `menu` typing search and hotkeys conflict.

## 0.2.0

- Added typing search for `menu` (by @VladBrok).

## 0.1.2

- Fixed scroll on up/down keys in `menu`.
- Fixed jumps in real apps with slower render.

## 0.1.1

- Fixed focus jump to checked radio input.
- Fixed hotkey tracking with focus on radio input.
- Fixed focus jump after mouse click.

## 0.1.0

- Initial release.
