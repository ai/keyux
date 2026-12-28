import { addArrows, toTokens } from './arrows.js'
import { getKeys } from './utils.js'

const ROLES = {
  button: ['toolbar'],
  checkbox: ['toolbar'],
  menuitem: ['menu', 'menubar'],
  option: ['listbox'],
  tab: ['tablist']
}

function isExcluded(item) {
  return item.getAttribute?.('focusgroup') === 'none'
}

function findGroupNodeByEventTarget(target) {
  let itemRole = target.role || target.type || target.tagName
  if (!itemRole || isExcluded(target)) return null

  let groupRoles = ROLES[itemRole.toLowerCase()]
  if (!groupRoles) return null

  for (let role of groupRoles) {
    let node = target.closest(`[role=${role}]`)
    if (node) return node.hasAttribute('focusgroup') ? null : node
  }
}

function getItems(target, group) {
  if (group.role === 'toolbar') return getToolbarItems(group)
  return group.querySelectorAll(`[role=${target.role}]`)
}

function filterNested(allItems, group) {
  return Array.from(allItems).filter(item => {
    if (
      item.disabled ||
      item.getAttribute('aria-disabled') === 'true' ||
      isExcluded(item)
    ) {
      return false
    }

    let current = item.parentElement
    while (current && current !== group) {
      if (current.getAttribute('aria-hidden') === 'true') {
        return false
      }
      current = current.parentElement
    }
    return true
  })
}

function getToolbarItems(group) {
  let items = [...group.querySelectorAll('*')]
  return items.filter(item => {
    return (
      item.role === 'button' ||
      item.type === 'button' ||
      item.role === 'checkbox' ||
      item.type === 'checkbox'
    )
  })
}

function isHorizontalOrientation(group) {
  let ariaOrientation = group.getAttribute('aria-orientation')
  if (ariaOrientation === 'vertical') return false
  if (ariaOrientation === 'horizontal') return true

  let role = group.role
  return role === 'menubar' || role === 'tablist' || role === 'toolbar'
}

export function getRoleAxis(node) {
  let group = findGroupNodeByEventTarget(node)
  return group && (isHorizontalOrientation(group) ? 'inline' : 'block')
}

export function focusGroupKeyUX(options) {
  return window => {
    let inGroup = false
    let typingDelayMs = options?.searchDelayMs || 300
    let lastTyped = 0
    let searchPrefix = ''

    function keyDown(event) {
      let group = findGroupNodeByEventTarget(event.target)
      if (!group) {
        stop()
        return
      }

      let allItems = getItems(event.target, group)
      let items = filterNested(allItems, group)
      let index = items.indexOf(event.target)

      let [prevKey, nextKey] = getKeys(window, getRoleAxis(event.target))

      if (event.key === nextKey) {
        event.preventDefault()
        ;(items[index + 1] || items[0]).focus()
      } else if (event.key === prevKey) {
        event.preventDefault()
        ;(items[index - 1] || items.at(-1)).focus()
      } else if (event.key === 'Home') {
        event.preventDefault()
        items[0].focus()
      } else if (event.key === 'End') {
        event.preventDefault()
        items.at(-1).focus()
      } else if (event.key.length === 1 && group.role !== 'tablist') {
        if (event.timeStamp - lastTyped <= typingDelayMs) {
          searchPrefix += event.key.toLowerCase()
        } else {
          searchPrefix = event.key.toLowerCase()
        }
        lastTyped = event.timeStamp

        let found = items.find(item => {
          return item.textContent
            ?.trim()
            ?.toLowerCase()
            ?.startsWith(searchPrefix)
        })
        if (found) {
          event.preventDefault()
          found.focus()
        }
      }
    }

    function stop() {
      inGroup = false
      window.removeEventListener('keydown', keyDown)
    }

    function focusIn(event) {
      let group = findGroupNodeByEventTarget(event.target)
      if (group) {
        if (!inGroup) {
          inGroup = true
          window.addEventListener('keydown', keyDown)
        }
        let items = getItems(event.target, group)
        for (let item of items) {
          if (item !== event.target) {
            item.setAttribute('tabindex', -1)
          }
        }
        if (event.target.tabIndex < 0) event.target.tabIndex = 0
      } else if (inGroup) {
        stop()
      }
    }

    function focusOut(event) {
      if (!event.relatedTarget || event.relatedTarget === window.document) {
        stop()
      }
    }

    function click(event) {
      let group = findGroupNodeByEventTarget(event.target)
      if (group) {
        let items = getItems(event.target, group)
        for (let item of items) {
          if (item !== event.target) {
            item.setAttribute('tabindex', -1)
          }
        }
        event.target.setAttribute('tabindex', 0)
      }
    }

    let removeArrows = addArrows(window, focused => {
      let group = findGroupNodeByEventTarget(focused)
      if (!group) return []
      let items = filterNested(getItems(focused, group), group)
      if (items.length <= 1) return []
      return toTokens(getKeys(window, getRoleAxis(focused)))
    })

    window.addEventListener('click', click)
    window.addEventListener('focusin', focusIn)
    window.addEventListener('focusout', focusOut)
    return () => {
      stop()
      removeArrows()
      window.removeEventListener('click', click)
      window.removeEventListener('focusin', focusIn)
      window.removeEventListener('focusout', focusOut)
    }
  }
}
