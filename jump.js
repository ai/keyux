const FOCUSABLE =
  'a, button, select, textarea, ' +
  'input:not([type=radio]), [type=radio]:checked, ' +
  '[tabindex]:not([tabindex="-1"])'

let states = new WeakMap()

function getState(window) {
  let state = states.get(window)
  if (!state) {
    state = { jumps: [] }
    states.set(window, state)
  }
  return state
}

function remember(state, window, element) {
  if (
    element &&
    element !== window.document.body &&
    state.jumps.at(-1)?.deref() !== element
  ) {
    state.jumps.push(new WeakRef(element))
  }
}

export function isJumpEnabled(window) {
  return !!states.get(window)?.enabled
}

export function jumpNow(window, element) {
  let state = getState(window)
  clearInterval(state.finding)
  remember(state, window, window.document.activeElement)
  element.focus({ focusVisible: true })
}

function findStart(area) {
  let start = area.querySelector('[data-keyux-jump]')
  if (!start) return area.querySelector(FOCUSABLE)
  if (start.hasAttribute('tabindex')) return start
  return (
    [...start.querySelectorAll(FOCUSABLE)].find(i => i.tabIndex >= 0) ??
    area.querySelector(FOCUSABLE)
  )
}

export function jumpInto(window, findArea) {
  let state = getState(window)
  clearInterval(state.finding)
  let from = window.document.activeElement
  let tries = 0
  state.finding = setInterval(() => {
    let area = findArea()
    if (area?.getAttribute('aria-busy') === 'true') return
    if (tries++ > 50) {
      clearInterval(state.finding)
      return
    }

    let current = window.document.activeElement
    if (current !== from && current !== window.document.body) {
      // Page moved the focus by itself, for instance, by autofocus
      if (area?.contains(current)) remember(state, window, from)
      clearInterval(state.finding)
      return
    }

    let next = area && findStart(area)
    if (next) {
      area.dispatchEvent(new window.CustomEvent('keyuxJump', { bubbles: true }))
      jumpNow(window, next)
    }
  }, 50)
}

export function jumpTo(window, id) {
  jumpInto(window, () => window.document.getElementById(id))
}

export function jumpKeyUX() {
  return window => {
    let state = getState(window)
    state.enabled = true

    function back() {
      let ref = state.jumps.pop()
      if (!ref) {
        window.document.activeElement.blur()
        return
      }
      let el = ref.deref()
      if (el && el.isConnected) {
        el.focus()
      } else {
        back()
      }
    }

    function keyDown(event) {
      if (event.isComposing || event.defaultPrevented) return
      let ariaControls = event.target.getAttribute('aria-controls')
      if (ariaControls && event.key === 'Enter') {
        jumpTo(window, ariaControls)
      }
      if (event.key === 'Escape' && !event.repeat) {
        clearInterval(state.finding)
        back()
      }
    }

    window.addEventListener('keydown', keyDown)
    return () => {
      clearInterval(state.finding)
      states.delete(window)
      window.removeEventListener('keydown', keyDown)
    }
  }
}
