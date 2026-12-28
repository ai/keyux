import { isJumpEnabled, jumpTo } from './jump.js'
import { isMac, isTextField } from './utils.js'

const NON_ENGLISH_LAYOUT = /^[^\x00-\x7F]$/

const CLICK_INPUTS = {
  button: true,
  reset: true,
  submit: true
}

const KEY_REPLACERS = {
  ' ': 'space',
  '+': 'plus'
}

function isInsideIgnored(parent, node) {
  if (node.tagName !== 'BODY' && parent !== node) {
    if (
      node.hasAttribute('data-keyux-ignore-hotkeys') ||
      node.getAttribute('aria-hidden') === 'true' ||
      node.hasAttribute('inert')
    ) {
      return true
    } else {
      return isInsideIgnored(parent, node.parentNode)
    }
  }
}

function findNonIgnored(activeElement, elements) {
  for (let element of elements) {
    if (isInsideIgnored(activeElement, element)) continue
    return element
  }
}

function findInArea(where, node, realCode) {
  let area = node && where.getElementById(node.getAttribute('data-keyux-hotkeys'))
  return area?.querySelector(`[aria-keyshortcuts="${realCode}" i]`)
}

function checkHotkey(window, code, transformers) {
  let realCode = code
  for (let [transform] of transformers) {
    realCode = transform(realCode, window)
    if (!realCode) return false
  }

  let where = window.document
  let activeElement = where.activeElement
  let selector = `[aria-keyshortcuts="${realCode}" i]`

  return (
    (activeElement.hasAttribute('data-keyux-hotkeys') &&
      findInArea(where, activeElement, realCode)) ||
    findNonIgnored(activeElement, activeElement.querySelectorAll(selector)) ||
    findInArea(where, activeElement.closest('[data-keyux-hotkeys]'), realCode) ||
    findNonIgnored(where, where.querySelectorAll(selector))
  )
}

function isSymbol(key) {
  return key.length === 1 && key.toLowerCase() === key.toUpperCase()
}

function isTyping(event) {
  return event.key.length === 1 || event.key === 'Dead'
}

function getCodes(event, mac, layout) {
  let prefix = ''
  if (event.metaKey) prefix += 'meta+'
  if (event.ctrlKey) prefix += 'ctrl+'
  if (event.altKey) prefix += 'alt+'
  let shift = event.shiftKey ? 'shift+' : ''

  let key = KEY_REPLACERS[event.key] ?? event.key.toLowerCase()
  let enKey =
    /^(Key.|Digit\d)$/.test(event.code) &&
    event.code.replace(/^Key|^Digit/, '').toLowerCase()

  // Option on Mac types a symbol instead of a letter
  if (mac && event.altKey && isTyping(event)) {
    return [prefix + shift + (layout[event.code] ?? (enKey || key))]
  }

  let codes = [prefix + shift + key]
  if (shift && isSymbol(event.key)) codes.push(prefix + key)
  if (enKey && (event.key.length > 1 || NON_ENGLISH_LAYOUT.test(event.key))) {
    codes.push(prefix + shift + enKey)
  }
  return codes
}

function findHotKey(event, window, transformers, layout) {
  for (let code of getCodes(event, isMac(window), layout)) {
    let hotkey = checkHotkey(window, code, transformers)
    if (hotkey) return hotkey
  }
}

export function hotkeyKeyUX(transformers = []) {
  return window => {
    let layout = {}
    window.navigator.keyboard?.getLayoutMap?.().then(
      map => {
        layout = { ...Object.fromEntries(map), ...layout }
      },
      () => {}
    )

    // Safari and Firefox do not tell the layout
    function learnLayout(event) {
      if (event.altKey || event.ctrlKey || event.metaKey) return
      if (!/^[a-z]$/i.test(event.key)) return
      let key = event.key.toLowerCase()
      if (layout[event.code] && layout[event.code] !== key) layout = {}
      layout[event.code] = key
    }

    function keyDown(event) {
      if (event.isComposing) return
      learnLayout(event)
      let isSpecialKey = event.ctrlKey || event.metaKey || event.altKey
      let insideEditable = isTextField(event.target)
      let insideFocusGroup = event.target.role === 'menuitem'
      // Letters and digits find menu item by its name
      let isSearch = insideFocusGroup && !/^[^\p{L}\p{N}\s]$/u.test(event.key)
      let isEscape = event.key === 'Escape'
      if (!isSpecialKey && !isEscape && (insideEditable || isSearch)) {
        return
      }
      if (
        insideEditable &&
        isMac(window) &&
        event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        isTyping(event)
      ) {
        return
      }
      let active = findHotKey(event, window, transformers, layout)
      if (!active) return
      let closesOwnDialog =
        isEscape &&
        active.closest('dialog, [role=dialog]')?.contains(event.target)
      // Prevent default browser hotkey to avoid double actions,
      // but jumpKeyUX must see Escape to return focus from the closed dialog
      if (!closesOwnDialog) event.preventDefault()
      if (event.repeat) return
      if (
        active.tagName === 'TEXTAREA' ||
        (active.tagName === 'INPUT' && !CLICK_INPUTS[active.type])
      ) {
        setTimeout(() => {
          active.focus()
        })
      } else {
        active.click()
        let next = active.getAttribute('aria-controls')
        if (next && isJumpEnabled(window)) jumpTo(window, next)
      }
    }

    window.addEventListener('keydown', keyDown)
    return () => {
      window.removeEventListener('keydown', keyDown)
    }
  }
}
