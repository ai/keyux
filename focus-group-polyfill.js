import { addArrows, toTokens } from './arrows.js'
import { getKeys, isTextField } from './utils.js'

const DEFAULTS = {
  listbox: '',
  menu: 'block wrap',
  menubar: 'inline wrap',
  radiogroup: 'wrap',
  tablist: 'inline wrap',
  toolbar: 'inline'
}

const FOCUSABLE =
  'a[href], button, input, select, summary, textarea, [tabindex], ' +
  'audio[controls], video[controls]'

function findGroup(node) {
  return node.closest?.('[focusgroup]:not([focusgroup="none"])')
}

function getOptions(group) {
  let tokens = group.getAttribute('focusgroup').split(/\s+/)
  let behavior = tokens.find(token => token in DEFAULTS)
  let defaults = DEFAULTS[behavior] ?? 'inline'
  let axes = ['block', 'inline'].filter(axis => tokens.includes(axis))
  if (axes.length === 0) {
    axes = ['block', 'inline'].filter(axis => defaults.includes(axis))
  }
  return {
    axes: axes.length === 0 ? ['block', 'inline'] : axes,
    behavior,
    memory: !tokens.includes('nomemory') && !tokens.includes('no-memory'),
    wrap:
      tokens.includes('wrap') ||
      (defaults.includes('wrap') && !tokens.includes('nowrap'))
  }
}

export function getGroupAxes(node) {
  let group = findGroup(node)
  return group ? getOptions(group).axes : []
}

export function focusGroupPolyfill() {
  return window => {
    let native = 'focusGroup' in window.HTMLElement.prototype
    let inGroup = false
    // Items lose their Tab stop, but arrows still should find them
    let skippedByTab = new WeakSet()
    let stops = new WeakMap()

    // Browsers ignore focusgroup without behavior token
    function findPolyfilled(node) {
      let group = findGroup(node)
      if (group && !(native && getOptions(group).behavior)) return group
    }

    function getItems(group) {
      return [...group.querySelectorAll(FOCUSABLE)].filter(item => {
        return (
          (item.tabIndex >= 0 || skippedByTab.has(item)) &&
          !item.disabled &&
          !item.closest('[focusgroup="none"]') &&
          findGroup(item.parentElement) === group
        )
      })
    }

    function setStop(group, items, next) {
      stops.set(group, next)
      for (let item of items) {
        if (item === next) {
          item.tabIndex = 0
        } else {
          skippedByTab.add(item)
          item.tabIndex = -1
        }
      }
    }

    let observer = new window.MutationObserver(records => {
      for (let group of new Set(records.map(i => findPolyfilled(i.target)))) {
        if (!group) continue
        let items = getItems(group)
        let prev = stops.get(group)
        setStop(group, items, items.includes(prev) ? prev : items[0])
      }
    })

    function getNext(group, items, item, key) {
      let { axes, wrap } = getOptions(group)
      let index = items.indexOf(item)
      if (key === 'Home') return items[0]
      if (key === 'End') return items.at(-1)
      for (let axis of axes) {
        let [prevKey, nextKey] = getKeys(window, axis)
        if (key === nextKey) return items[index + 1] ?? (wrap && items[0])
        if (key === prevKey) return items[index - 1] ?? (wrap && items.at(-1))
      }
    }

    function keyDown(event) {
      let group = findPolyfilled(event.target)
      if (!group) {
        stop()
        return
      }
      if (event.defaultPrevented || isTextField(event.target)) return
      if (event.altKey || event.ctrlKey || event.metaKey) return

      let items = getItems(group)
      if (!items.includes(event.target)) return
      let next = getNext(group, items, event.target, event.key)
      if (next) {
        event.preventDefault()
        setStop(group, items, next)
        next.focus()
      }
    }

    function stop() {
      inGroup = false
      window.removeEventListener('keydown', keyDown)
    }

    function moveStop(group, target) {
      let items = getItems(group)
      let current = items.find(item => item.contains(target))
      if (current) setStop(group, items, current)
    }

    function focusIn(event) {
      let group = findPolyfilled(event.target)
      if (group) {
        if (!inGroup) {
          inGroup = true
          window.addEventListener('keydown', keyDown)
        }
        observer.observe(group, { childList: true, subtree: true })
        moveStop(group, event.target)
      } else if (inGroup) {
        stop()
      }
    }

    function focusOut(event) {
      let group = findPolyfilled(event.target)
      if (group && !getOptions(group).memory) {
        let items = getItems(group)
        setStop(group, items, items[0])
      }

      if (!event.relatedTarget || event.relatedTarget === window.document) {
        stop()
      }
    }

    function click(event) {
      let group = findPolyfilled(event.target)
      if (group) moveStop(group, event.target)
    }

    let removeArrows = addArrows(window, focused => {
      let group = findGroup(focused)
      if (!group || isTextField(focused)) return []
      let items = getItems(group)
      if (!items.includes(focused)) return []
      let keys = getOptions(group).axes.flatMap(axis => getKeys(window, axis))
      return toTokens(
        keys.filter(key => {
          let next = getNext(group, items, focused, key)
          return next && next !== focused
        })
      )
    })

    window.addEventListener('click', click)
    window.addEventListener('focusin', focusIn)
    window.addEventListener('focusout', focusOut)
    return () => {
      stop()
      removeArrows()
      observer.disconnect()
      window.removeEventListener('click', click)
      window.removeEventListener('focusin', focusIn)
      window.removeEventListener('focusout', focusOut)
    }
  }
}
