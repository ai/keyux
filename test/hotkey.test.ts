import { type DOMWindow, JSDOM } from 'jsdom'
import { deepEqual, equal } from 'node:assert'
import { test } from 'node:test'
import { setTimeout } from 'node:timers/promises'

import {
  hotkeyKeyUX,
  type HotkeyOverride,
  hotkeyOverrides,
  startKeyUX
} from '../index.js'
import { press } from './utils.ts'

test('adds hot keys to buttons and links', () => {
  let window = new JSDOM().window
  startKeyUX(window, [hotkeyKeyUX()])
  window.document.body.innerHTML =
    '<button aria-keyshortcuts="b">1</button>' +
    '<button aria-keyshortcuts="Ctrl+B">10</button>' +
    '<button aria-keyshortcuts="plus">100</button>' +
    '<a href="#" aria-keyshortcuts="meta+ctrl+alt+shift+b">1000</a>' +
    '<button aria-keyshortcuts="Shift+Space">10000</button>'

  let result = 0
  let buttons = window.document.querySelectorAll('button, a')
  for (let button of buttons) {
    button.addEventListener('click', () => {
      result += parseInt(button.textContent)
    })
  }

  press(window, { key: 'b' })
  equal(result, 1)

  press(window, { altKey: true, key: 'b' })
  equal(result, 1)

  press(window, { key: 'b' })
  equal(result, 2)

  press(window, { ctrlKey: true, key: 'b' })
  equal(result, 12)

  press(window, { key: '+' })
  equal(result, 112)

  press(window, {
    altKey: true,
    ctrlKey: true,
    key: 'b',
    metaKey: true,
    shiftKey: true
  })
  equal(result, 1112)

  press(window, { key: ' ', shiftKey: true })
  equal(result, 11112)
})

test('stops event tracking', () => {
  let window = new JSDOM().window
  let stop = startKeyUX(window, [hotkeyKeyUX()])
  window.document.body.innerHTML = '<button aria-keyshortcuts="b"></button>'

  let clicked = 0
  window.document.querySelector('button')!.addEventListener('click', () => {
    clicked += 1
  })

  press(window, { key: 'b' })
  equal(clicked, 1)

  stop()
  press(window, { key: 'b' })
  equal(clicked, 1)

  startKeyUX(window, [hotkeyKeyUX()])
  press(window, { key: 'b' })
  equal(clicked, 2)
})

test('ignores hot keys when focus is inside text fields', () => {
  let window = new JSDOM().window
  startKeyUX(window, [hotkeyKeyUX()])
  window.document.body.innerHTML =
    '<input type="text">' +
    '<input type="radio">' +
    '<textarea></textarea>' +
    '<a></a>' +
    '<button aria-keyshortcuts="b"></button>' +
    '<button aria-keyshortcuts="meta+s"></button>'

  let clicked = 0
  for (let button of window.document.querySelectorAll('button')) {
    button.addEventListener('click', () => {
      clicked += 1
    })
  }

  press(window, { key: 'b' }, window.document.querySelector('[type=text]')!)
  equal(clicked, 0)

  press(window, { key: 'b' }, window.document.querySelector('textarea')!)
  equal(clicked, 0)

  // TODO: Add tests for conteneditable (currently, JSDOM doesn't support it)

  press(window, { key: 'b' }, window.document.querySelector('a')!)
  equal(clicked, 1)

  press(window, { key: 'b' }, window.document.querySelector('[type=radio]')!)
  equal(clicked, 2)

  press(
    window,
    { key: 's', metaKey: true },
    window.document.querySelector('[type=text]')!
  )
  equal(clicked, 3)
})

test('does not ignore hotkeys with Alt on focus in text field', () => {
  let window = new JSDOM().window
  startKeyUX(window, [hotkeyKeyUX()])
  window.document.body.innerHTML =
    '<input type="text">' +
    '<a></a>' +
    '<button aria-keyshortcuts="alt+b"></button>'

  let clicked = 0
  window.document.querySelector('button')!.addEventListener('click', () => {
    clicked += 1
  })

  press(
    window,
    { altKey: true, key: 'b' },
    window.document.querySelector('[type=text]')!
  )
  equal(clicked, 1)
})

test('supports non-English keyboard layouts', () => {
  let window = new JSDOM().window
  startKeyUX(window, [hotkeyKeyUX()])
  window.document.body.innerHTML =
    '<button id="buttonB" aria-keyshortcuts="Alt+B"></button>' +
    '<button id="button0" aria-keyshortcuts="Alt+0"></button>'

  let clicked = 0
  window.document.querySelector('#buttonB')!.addEventListener('click', () => {
    clicked += 1
  })

  let digitClicked = 0
  window.document.querySelector('#button0')!.addEventListener('click', () => {
    digitClicked += 1
  })

  press(window, { altKey: true, code: 'KeyB', key: 'и' })
  equal(clicked, 1)

  press(window, { altKey: true, code: 'KeyB', key: 'Unidentified' })
  equal(clicked, 2)

  press(window, { altKey: true, code: 'Digit0', key: 'º' })
  equal(digitClicked, 1)
})

test('allows to override hotkeys', () => {
  let window = new JSDOM().window
  let overrides: HotkeyOverride = {}
  startKeyUX(window, [hotkeyKeyUX([hotkeyOverrides(overrides)])])
  window.document.body.innerHTML =
    '<button aria-keyshortcuts="b"></button>' +
    '<button aria-keyshortcuts="q"></button>'

  let clicked = ''
  for (let button of window.document.querySelectorAll('button')) {
    button.addEventListener('click', () => {
      clicked += button.getAttribute('aria-keyshortcuts')!
    })
  }

  overrides.q = 'b'
  overrides.a = 'q'
  press(window, { key: 'b' })
  equal(clicked, '')

  press(window, { key: 'q' })
  equal(clicked, 'b')

  press(window, { key: 'a' })
  equal(clicked, 'bq')

  press(window, { code: 'KeyQ', key: 'й' })
  equal(clicked, 'bqb')
})

test('ignores data-keyux-ignore-hotkeys and call after focus on it', () => {
  let window = new JSDOM().window
  startKeyUX(window, [hotkeyKeyUX()])
  window.document.body.innerHTML =
    '<ul>' +
    '<li tabindex="0" data-keyux-ignore-hotkeys>' +
    '<button aria-keyshortcuts="v">v1</button>' +
    '</li>' +
    '<li>' +
    '<button aria-keyshortcuts="v">v2</button>' +
    '</li>' +
    '</ul>'

  let clicked = ''
  for (let button of window.document.querySelectorAll('button')) {
    button.addEventListener('click', () => {
      clicked += button.textContent
    })
  }

  press(window, { key: 'v' })
  equal(clicked, 'v2')

  window.document.querySelector<HTMLElement>('li:first-child')!.focus()
  press(window, { key: 'v' })
  equal(clicked, 'v2v1')
})

test('calls element with data-keyux-hotkeys outside a container', () => {
  let window = new JSDOM().window
  startKeyUX(window, [hotkeyKeyUX()])
  window.document.body.innerHTML =
    '<ul>' +
    '<li tabindex="0" data-keyux-hotkeys="click-on-third" data-keyux-ignore-hotkeys>' +
    '<button aria-keyshortcuts="v">First button</button>' +
    '</li>' +
    '<li tabindex="0" data-keyux-ignore-hotkeys>' +
    '<button aria-keyshortcuts="v">Second button </button>' +
    '</li>' +
    '</ul>' +
    '<div id="click-on-third" data-keyux-ignore-hotkeys tabindex="0">' +
    '<button aria-keyshortcuts="v">Third button </button>' +
    '</div>'

  let clicked = ''
  for (let button of window.document.querySelectorAll('button')) {
    button.addEventListener('click', () => {
      clicked += button.textContent
    })
  }

  press(window, { key: 'v' })
  equal(clicked, '')

  window.document.querySelector<HTMLElement>('li:first-child')!.focus()
  press(window, { key: 'v' })
  equal(clicked, 'Third button ')

  window.document.querySelector<HTMLElement>('li:last-child')!.focus()
  press(window, { key: 'v' })
  equal(clicked, 'Third button Second button ')

  window.document.querySelector<HTMLElement>('div')!.focus()
  press(window, { key: 'v' })
  equal(clicked, 'Third button Second button Third button ')
})

test('calls element in data-keyux-hotkeys container', () => {
  let window = new JSDOM().window
  startKeyUX(window, [hotkeyKeyUX()])
  window.document.body.innerHTML =
    '<ul>' +
    '<li tabindex="0" data-keyux-hotkeys="panel" data-keyux-ignore-hotkeys>' +
    '<button aria-keyshortcuts="v">First button</button>' +
    '</li>' +
    '</ul>' +
    '<div id="panel" data-keyux-ignore-hotkeys>' +
    '<button aria-keyshortcuts="v">Panel button </button>' +
    '</div>'

  let clicked = ''
  for (let button of window.document.querySelectorAll('button')) {
    button.addEventListener('click', () => {
      clicked += button.textContent
    })
  }

  press(window, { key: 'v' })
  equal(clicked, '')

  window.document.querySelector<HTMLElement>('li')!.focus()
  press(window, { key: 'v' })
  equal(clicked, 'Panel button ')
})

test('looks inside focused after data-keyux-hotkeys', () => {
  let window = new JSDOM().window
  startKeyUX(window, [hotkeyKeyUX()])
  window.document.body.innerHTML =
    '<ul>' +
    '<li tabindex="0" data-keyux-hotkeys="panel" data-keyux-ignore-hotkeys>' +
    '<button aria-keyshortcuts="v">First button</button>' +
    '</li>' +
    '</ul>' +
    '<div id="panel" data-keyux-ignore-hotkeys>' +
    '<button>Panel button</button>' +
    '</div>'

  let clicked = ''
  for (let button of window.document.querySelectorAll('button')) {
    button.addEventListener('click', () => {
      clicked += button.textContent
    })
  }

  press(window, { key: 'v' })
  equal(clicked, '')

  window.document.querySelector<HTMLElement>('li')!.focus()
  press(window, { key: 'v' })
  equal(clicked, 'First button')
})

test('ignores some hotkeys', () => {
  let window = new JSDOM().window
  startKeyUX(window, [hotkeyKeyUX()])
  window.document.body.innerHTML =
    '<div><button aria-keyshortcuts="v">Button</button></div>'

  let clicked = 0
  let parent = window.document.querySelector('div')!
  let button = window.document.querySelector('button')!
  button.addEventListener('click', () => {
    clicked += 1
  })

  parent.setAttribute('inert', 'inert')
  press(window, { key: 'v' })
  equal(clicked, 0)

  parent.removeAttribute('inert')
  parent.setAttribute('aria-hidden', 'true')
  press(window, { key: 'v' })
  equal(clicked, 0)

  parent.removeAttribute('aria-hidden')
  press(window, { key: 'v' })
  equal(clicked, 1)
})

test('is ready for missed data-keyux-hotkeys', () => {
  let window = new JSDOM().window
  startKeyUX(window, [hotkeyKeyUX()])
  window.document.body.innerHTML =
    '<ul>' +
    '<li tabindex="0" data-keyux-hotkeys="panel">' +
    '</li>' +
    '</ul>' +
    '<button aria-keyshortcuts="v">Global</button>'

  let clicked = ''
  for (let button of window.document.querySelectorAll('button')) {
    button.addEventListener('click', () => {
      clicked += button.textContent
    })
  }

  window.document.querySelector<HTMLElement>('li:first-child')!.focus()
  press(window, { key: 'v' })
  equal(clicked, 'Global')
})

test('ignores hot keys during IME composition', () => {
  let window = new JSDOM().window
  startKeyUX(window, [hotkeyKeyUX()])
  window.document.body.innerHTML = '<button aria-keyshortcuts="b"></button>'

  let clicked = 0
  window.document.querySelector('button')!.addEventListener('click', () => {
    clicked += 1
  })

  press(window, { isComposing: true, key: 'b' })
  equal(clicked, 0)

  press(window, { isComposing: false, key: 'b' })
  equal(clicked, 1)
})

test('puts focus to text inputs', async () => {
  let window = new JSDOM().window
  startKeyUX(window, [hotkeyKeyUX()])
  window.document.body.innerHTML =
    '<input type="text" aria-keyshortcuts="i" />' +
    '<input type="button" aria-keyshortcuts="b" />' +
    '<textarea aria-keyshortcuts="t"></textarea>' +
    '<textarea aria-keyshortcuts="alt+t"></textarea>'

  let clicked = ''
  let interactives = window.document.querySelectorAll('input, textarea, button')
  for (let interactive of interactives) {
    interactive.addEventListener('click', () => {
      clicked += interactive.getAttribute('aria-keyshortcuts')!
    })
  }

  press(window, { key: 'i' })
  await setTimeout(1)
  equal(clicked, '')
  equal(
    window.document.activeElement,
    window.document.querySelector('input[type=text]')
  )

  press(window, { key: 't' })
  await setTimeout(1)
  equal(clicked, '')
  equal(
    window.document.activeElement,
    window.document.querySelector('input[type=text]')
  )

  press(window, { altKey: true, key: 't' })
  await setTimeout(1)
  equal(clicked, '')
  equal(
    window.document.activeElement,
    window.document.querySelector('textarea:last-of-type')
  )

  let textarea = window.document.activeElement as HTMLTextAreaElement
  textarea.blur()
  press(window, { key: 'b' })
  await setTimeout(1)
  equal(clicked, 'b')
  equal(window.document.activeElement, window.document.body)

  press(window, { key: 't' })
  await setTimeout(1)
  equal(clicked, 'b')
  equal(
    window.document.activeElement,
    window.document.querySelector('textarea:first-of-type')
  )
})

function createCounter(html: string, platform?: string): [DOMWindow, string[]] {
  let window = new JSDOM().window
  if (platform) {
    Object.defineProperty(window.navigator, 'platform', { value: platform })
  }
  startKeyUX(window, [hotkeyKeyUX()])
  window.document.body.innerHTML = html
  let clicked: string[] = []
  for (let button of window.document.querySelectorAll('button')) {
    button.addEventListener('click', () => {
      clicked.push(button.getAttribute('aria-keyshortcuts')!)
    })
  }
  return [window, clicked]
}

test('supports symbols typed with Shift', () => {
  let [window, clicked] = createCounter(
    '<button aria-keyshortcuts="="></button>' +
      '<button aria-keyshortcuts="?"></button>' +
      '<button aria-keyshortcuts="shift+!"></button>' +
      '<button aria-keyshortcuts="b"></button>'
  )
  press(window, { code: 'Digit0', key: '=', shiftKey: true })
  press(window, { code: 'Slash', key: '?', shiftKey: true })
  press(window, { code: 'Digit1', key: '!', shiftKey: true })
  press(window, { code: 'KeyB', key: 'B', shiftKey: true })
  deepEqual(clicked, ['=', '?', 'shift+!'])
})

test('ignores held key', () => {
  let [window, clicked] = createCounter(
    '<button aria-keyshortcuts="b"></button>'
  )
  press(window, { key: 'b' })
  press(window, { key: 'b', repeat: true })
  deepEqual(clicked, ['b'])
})

test('finds data-keyux-hotkeys in parents', () => {
  let [window, clicked] = createCounter(
    '<div data-keyux-hotkeys="header">' +
      '<header id="header" data-keyux-ignore-hotkeys>' +
      '<button aria-keyshortcuts="b"></button>' +
      '</header>' +
      '<a href="#"></a>' +
      '</div>'
  )
  press(window, { key: 'b' })
  deepEqual(clicked, [])

  window.document.querySelector('a')!.focus()
  press(window, { key: 'b' })
  deepEqual(clicked, ['b'])
})

test('detects letter on Mac by layout', async () => {
  let window = new JSDOM().window
  Object.defineProperty(window.navigator, 'platform', { value: 'MacIntel' })
  Object.defineProperty(window.navigator, 'keyboard', {
    value: { getLayoutMap: () => Promise.resolve(new Map([['KeyO', 'r']])) }
  })
  startKeyUX(window, [hotkeyKeyUX()])
  window.document.body.innerHTML =
    '<button aria-keyshortcuts="alt+r"></button>' +
    '<button aria-keyshortcuts="alt+o"></button>'
  let clicked = ''
  for (let button of window.document.querySelectorAll('button')) {
    button.addEventListener('click', () => {
      clicked += button.getAttribute('aria-keyshortcuts')!
    })
  }
  await setTimeout(1)

  press(window, { altKey: true, code: 'KeyO', key: '®' })
  equal(clicked, 'alt+r')

  press(window, { code: 'KeyO', key: 'o' })
  press(window, { altKey: true, code: 'KeyO', key: 'ø' })
  equal(clicked, 'alt+ralt+o')
})

test('is ready for layout error', async () => {
  let window = new JSDOM().window
  Object.defineProperty(window.navigator, 'keyboard', {
    value: { getLayoutMap: () => Promise.reject(new Error('No access')) }
  })
  startKeyUX(window, [hotkeyKeyUX()])
  await setTimeout(1)
})

test('learns layout from typing on Mac', () => {
  let [window, clicked] = createCounter(
    '<input>' +
      '<button aria-keyshortcuts="alt+l"></button>' +
      '<button aria-keyshortcuts="alt+r"></button>' +
      '<button aria-keyshortcuts="alt+o"></button>' +
      '<button aria-keyshortcuts="alt+arrowdown"></button>',
    'MacIntel'
  )
  let input = window.document.querySelector('input')!

  press(window, { altKey: true, code: 'KeyL', key: '@' })
  press(window, { altKey: true, code: 'KeyO', key: 'ø' })
  deepEqual(clicked, ['alt+l', 'alt+o'])

  press(window, { code: 'KeyO', key: 'r' }, input)
  press(window, { altKey: true, code: 'KeyO', key: '®' })
  press(window, { altKey: true, code: 'ArrowDown', key: 'ArrowDown' })
  deepEqual(clicked, ['alt+l', 'alt+o', 'alt+r', 'alt+arrowdown'])
})

test('allows to type symbols by Option on Mac', () => {
  let [window, clicked] = createCounter(
    '<input>' +
      '<button aria-keyshortcuts="alt+u"></button>' +
      '<button aria-keyshortcuts="alt+enter"></button>' +
      '<button aria-keyshortcuts="meta+k"></button>',
    'MacIntel'
  )
  let input = window.document.querySelector('input')!
  press(window, { altKey: true, code: 'KeyU', key: 'Dead' }, input)
  deepEqual(clicked, [])

  press(window, { altKey: true, code: 'Enter', key: 'Enter' }, input)
  press(window, { code: 'KeyK', key: 'k', metaKey: true }, input)
  deepEqual(clicked, ['alt+enter', 'meta+k'])
})

test('leaves letters in menu for search by name', () => {
  let [window, clicked] = createCounter(
    '<nav role="menu"><a href="#" role="menuitem">Item</a></nav>' +
      '<button aria-keyshortcuts="?"></button>' +
      '<button aria-keyshortcuts="r"></button>' +
      '<button aria-keyshortcuts="1"></button>'
  )
  let item = window.document.querySelector('a')!
  press(window, { code: 'KeyR', key: 'r' }, item)
  press(window, { code: 'Digit1', key: '1' }, item)
  deepEqual(clicked, [])

  press(window, { code: 'Slash', key: '?', shiftKey: true }, item)
  deepEqual(clicked, ['?'])
})
