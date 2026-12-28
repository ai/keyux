export interface KeyUX {
  start(): void
  stop(): void
}

interface MinimalWindow {
  addEventListener(
    type: 'keydown' | 'keyup',
    listener: (event: object) => void
  ): void

  document: {
    querySelector(selector: string): unknown
  }

  navigator: {
    platform: string
    userAgent: string
  }

  removeEventListener(
    type: 'keydown' | 'keyup',
    listener: (event: object) => void
  ): void
}

export interface KeyUXModule {
  (window: MinimalWindow): () => void
}

export interface FocusGroupKeyUXOptions {
  /**
   * Maximum allowed pause between key presses when searching
   * for a list item by name. Default is 300.
   */
  searchDelayMs?: number
}

export type HotkeyOverride = Record<string, string>

type SingleDirectionTransformer = (
  code: string,
  window: MinimalWindow
) => false | string

export type Transformer = [
  transformForward: SingleDirectionTransformer,
  transformReverse: SingleDirectionTransformer
]

/**
 * Press button/a according to `aria-keyshortcuts`.
 *
 * ```js
 * import { startKeyUX, hotkeyKeyUX } from 'keyux'
 *
 * startKeyUX(window, [
 *   hotkeyKeyUX()
 * ])
 * ```
 */
export function hotkeyKeyUX(transformers?: Transformer[]): KeyUXModule

/**
 * Add arrow-navigation on `role="menu"`.
 *
 * ```js
 * import { startKeyUX, focusGroupKeyUX } from 'keyux'
 *
 * startKeyUX(window, [
 *   focusGroupKeyUX()
 * ])
 * ```
 */
export function focusGroupKeyUX(options?: FocusGroupKeyUXOptions): KeyUXModule

/**
 * Add polyfill for focusgroup attribute to enable arrow-key navigation within groups.
 *
 * ```js
 * import { startKeyUX, focusGroupPolyfill } from 'keyux'
 *
 * startKeyUX(window, [
 *   focusGroupPolyfill()
 * ])
 * ```
 */
export function focusGroupPolyfill(): KeyUXModule

/**
 * Add pressed style on button activation from keyboard.
 *
 * ```js
 * import { startKeyUX, pressKeyUX } from 'keyux'
 *
 * startKeyUX(window, [
 *   pressKeyUX('is-pressed')
 * ])
 * ```
 */
export function pressKeyUX(className: string): KeyUXModule

/**
 * Add support for focus jump into `aria-controls`.
 *
 * ```js
 * import { startKeyUX, jumpsKeyUX } from 'keyux'
 *
 * startKeyUX(window, [
 *   jumpsKeyUX()
 * ])
 * ```
 */
export function jumpKeyUX(interactives?: string): KeyUXModule

/**
 * Move focus into the element with this ID, like `jumpKeyUX` does on Enter.
 * Use it when the area was opened by code. On Esc focus will jump back.
 *
 * ```js
 * import { jumpTo } from 'keyux'
 *
 * openNextPage()
 * jumpTo(window, 'page')
 * ```
 */
export function jumpTo(window: MinimalWindow, id: string): void

/**
 * Tell in `data-keyux-arrows` attribute of `<html>` what arrows work
 * on the focused element to show them to user by CSS.
 *
 * - `up`, `down`, `left`, `right` move inside the same menu or list.
 * - `back` and `forward` move between areas from `columnsKeyUX()`.
 *
 * ```js
 * import { focusArrowsKeyUX, focusGroupKeyUX, startKeyUX } from 'keyux'
 *
 * startKeyUX(window, [focusGroupKeyUX(), focusArrowsKeyUX()])
 * ```
 */
export function focusArrowsKeyUX(): KeyUXModule

/**
 * Move focus between areas by left and right arrows.
 *
 * ```js
 * import { columnsKeyUX, startKeyUX } from 'keyux'
 *
 * startKeyUX(window, [
 *   columnsKeyUX(() => ['#menu', '#list', '#details'])
 * ])
 * ```
 */
export function columnsKeyUX(getColumns: () => string[]): KeyUXModule

/**
 * Add support for `aria-hidden` block which can’t be archived by Tab,
 * only by jump from another block.
 *
 * ```js
 * import { startKeyUX, hiddenKeyUX } from 'keyux'
 *
 * startKeyUX(window, [
 *   hiddenKeyUX()
 * ])
 * ```
 */
export function hiddenKeyUX(): KeyUXModule

/**
 * Start listeners for key events for better keyboard UX.
 *
 * ```js
 * import {
 *   startKeyUX,
 *   hotkeyKeyUX,
 *   focusGroupKeyUX,
 *   pressKeyUX,
 *   jumpKeyUX,
 *   hiddenKeyUX
 * } from 'keyux'
 *
 * startKeyUX(window, [
 *   hotkeyKeyUX(),
 *   focusGroupKeyUX(),
 *   pressKeyUX('is-pressed'),
 *   jumpKeyUX(),
 *   hiddenKeyUX()
 * ])
 * ```
 */
export function startKeyUX(
  window: MinimalWindow,
  plugins: KeyUXModule[]
): () => void

/**
 * Returns `false` for tablets and phones.
 *
 * They still can have connected physical keyboard, it is just less likely.
 * We recommend still support hot keys, but maybe do not show hints in UI.
 */
export function likelyWithKeyboard(window: MinimalWindow): boolean

/**
 * Return text for `<kbd>` element with hint for hot key.
 *
 * It replaces `Meta` with `⌘` etc on Mac.
 *
 * ```js
 * import { getHotKeyHint, likelyWithKeyboard } from 'keyux'
 *
 * export const Button = ({ hokey, children }) => {
 *   return <button aria-keyshortcuts={hotkey}>
 *     {children}
 *     {likelyWithKeyboard(window) && <kbd>{getHotKeyHint(window, hotkey)}</kbd>}
 *   </button>
 * }
 * ```
 */
export function getHotKeyHint(
  window: MinimalWindow,
  code: string,
  transformers?: Transformer[]
): string

/**
 * Provides a transformer for hotkey overrides that can be used
 * with `hotkeyKeyUX()` and `getHotKeyHint()`.
 *
 * ```js
 * import { getHotKeyHint, hotkeyKeyUX, hotkeyOverrides } from "keyux"
 *
 * let overrides = hotkeyOverrides({ 'alt+b': 'b' })
 * startKeyUX(window, [
 *   hotkeyKeyUX([overrides])
 * ])
 * getHotKeyHint(window, 'b', [overrides])
 * ```
 */
export function hotkeyOverrides(overrides: HotkeyOverride): Transformer

/**
 * Provides a transformer for Mac compatibility mode that can be used
 * with `hotkeyKeyUX()` and `getHotKeyHint()`.
 *
 * It replaces Ctrl with ⌘. Real Ctrl is left for text editing.
 */
export function hotkeyMacCompat(): Transformer
