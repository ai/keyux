import { addArrows } from './arrows.js'
import { getGroupAxes } from './focus-group-polyfill.js'
import { getRoleAxis } from './focus-group.js'
import { jumpInto, jumpNow } from './jump.js'
import { getKeys, isTextField } from './utils.js'

const OWN_ARROWS =
  'select, audio, video, [type=radio], [role=radio], [role=slider], ' +
  '[role=spinbutton], [role=separator]'

function isScrollable(window, node) {
  return (
    node.scrollWidth > node.clientWidth &&
    /auto|scroll/.test(window.getComputedStyle(node).overflowX)
  )
}

function hasOwnArrows(window, node) {
  return (
    isTextField(node) ||
    node.matches(OWN_ARROWS) ||
    getRoleAxis(node) === 'inline' ||
    getGroupAxes(node).includes('inline') ||
    isScrollable(window, node)
  )
}

function isCurrent(node) {
  let current = node.getAttribute('aria-current')
  return !!current && current !== 'false'
}

function findCurrent(column) {
  return column.querySelector(
    ['a[href]', 'button', '[tabindex]']
      .map(i => `${i}[aria-current]:not([aria-current=false])`)
      .join()
  )
}

export function columnsKeyUX(getColumns) {
  return window => {
    let visited = new Map()

    function find(selector) {
      return selector && window.document.querySelector(selector)
    }

    function findIndex(node) {
      return getColumns().findIndex(i => find(i)?.contains(node))
    }

    function getVisited(selector) {
      let node = visited.get(selector)?.deref()
      if (node && find(selector)?.contains(node)) return node
    }

    // Link or button, which opens something in the next column
    function findOpener(node, column) {
      let opener = node.matches('a[href], button')
        ? node
        : node.querySelector('[aria-keyshortcuts="enter" i]')
      if (!opener || opener.getAttribute('aria-disabled') === 'true') return
      let area = opener.getAttribute('aria-controls')
      if (!area && !opener.hasAttribute('aria-haspopup')) return
      let opened = area && window.document.getElementById(area)
      if (!opened || !(opened.contains(column) || column.contains(opened))) {
        return opener
      }
    }

    function goForward(node, columns, index) {
      let opener = findOpener(node, find(columns[index]))
      let opens = opener && !isCurrent(node) && !isCurrent(opener)
      let next = columns[index + 1]
      if (!opens && !find(next)) return false
      let last = !opens && getVisited(next)
      if (opens) opener.click()
      if (last) {
        jumpNow(window, last)
      } else {
        jumpInto(window, () => find(next))
      }
      return true
    }

    function goBack(columns, index) {
      let prev = find(columns[index - 1])
      if (!prev) return false
      let last = findCurrent(prev) ?? getVisited(columns[index - 1])
      if (last) {
        last.focus({ focusVisible: true })
      } else {
        jumpInto(window, () => prev)
      }
      return true
    }

    function keyDown(event) {
      if (event.defaultPrevented || event.isComposing || event.repeat) return
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
        return
      }
      let [backKey, forwardKey] = getKeys(window, 'inline')
      if (event.key !== backKey && event.key !== forwardKey) return
      let index = findIndex(event.target)
      if (index === -1 || hasOwnArrows(window, event.target)) return

      let columns = getColumns()
      let moved =
        event.key === backKey
          ? goBack(columns, index)
          : index < columns.length - 1 &&
            goForward(event.target, columns, index)
      if (moved) event.preventDefault()
    }

    function focusIn(event) {
      let index = findIndex(event.target)
      if (index !== -1) {
        visited.set(getColumns()[index], new WeakRef(event.target))
      }
    }

    let removeArrows = addArrows(window, focused => {
      let index = findIndex(focused)
      if (index === -1 || hasOwnArrows(window, focused)) return []
      let columns = getColumns()
      let arrows = []
      if (find(columns[index - 1])) arrows.push('back')
      if (
        index < columns.length - 1 &&
        (findOpener(focused, find(columns[index])) || find(columns[index + 1]))
      ) {
        arrows.push('forward')
      }
      return arrows
    })

    window.addEventListener('keydown', keyDown)
    window.addEventListener('focusin', focusIn)
    return () => {
      removeArrows()
      window.removeEventListener('keydown', keyDown)
      window.removeEventListener('focusin', focusIn)
    }
  }
}
