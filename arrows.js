const TOKENS = ['up', 'down', 'left', 'right', 'back', 'forward']

let sources = new WeakMap()

export function addArrows(window, getArrows) {
  let list = sources.get(window)
  if (!list) {
    list = new Set()
    sources.set(window, list)
  }
  list.add(getArrows)
  return () => {
    list.delete(getArrows)
  }
}

export function toTokens(keys) {
  return keys.map(key => key.replace('Arrow', '').toLowerCase())
}

export function focusArrowsKeyUX() {
  return window => {
    let root = window.document.documentElement

    function update() {
      let focused = window.document.activeElement
      let found = []
      if (focused?.matches(':focus-visible')) {
        for (let getArrows of sources.get(window) ?? []) {
          found.push(...getArrows(focused))
        }
      }
      let next = TOKENS.filter(token => found.includes(token)).join(' ')
      if (next) {
        root.setAttribute('data-keyux-arrows', next)
      } else {
        root.removeAttribute('data-keyux-arrows')
      }
    }

    let events = ['focusin', 'focusout', 'keyup', 'click']
    for (let event of events) window.addEventListener(event, update)
    return () => {
      for (let event of events) window.removeEventListener(event, update)
      root.removeAttribute('data-keyux-arrows')
    }
  }
}
