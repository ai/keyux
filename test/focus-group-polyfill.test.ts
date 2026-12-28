import { JSDOM } from 'jsdom'
import { equal } from 'node:assert'
import { describe, test } from 'node:test'
import { setTimeout } from 'node:timers/promises'

import { focusGroupKeyUX, focusGroupPolyfill, startKeyUX } from '../index.js'
import { press } from './utils.ts'

describe('focus-group-polyfill', () => {
  test('stops tacking on loosing focus', () => {
    let window = new JSDOM().window
    startKeyUX(window, [focusGroupPolyfill()])

    window.document.body.innerHTML =
      '<nav focusgroup="block">' +
      '<a href="#" role="button">Home</a>' +
      '<a href="#" role="button">About</a>' +
      '<a href="#" role="button">Contact</a>' +
      '</nav>' +
      '<button>Button</button>'
    let button = window.document.querySelector('button')!
    let items = window.document.querySelectorAll('a')

    items[0]!.focus()
    items[0]!.blur()

    items[0]!.focus()
    button.focus()
    press(window, 'ArrowDown')
    equal(window.document.activeElement, button)

    items[0]!.focus()
    button.dispatchEvent(
      new window.KeyboardEvent('keydown', {
        bubbles: true,
        key: 'ArrowDown'
      })
    )
    equal(window.document.activeElement, items[0])
  })

  test('is ready to click after focus', () => {
    let window = new JSDOM().window
    startKeyUX(window, [focusGroupPolyfill()])

    window.document.body.innerHTML =
      '<nav focusgroup="inline">' +
      '<button type="button">Item 1</button>' +
      '<button type="button">Item 2</button>' +
      '<button type="button">Item 3</button>' +
      '</nav>'
    let buttons = window.document.querySelectorAll('button')
    buttons[0]!.focus()
    buttons[1]!.click()

    equal(
      window.document.body.innerHTML,
      '<nav focusgroup="inline">' +
        '<button type="button" tabindex="-1">Item 1</button>' +
        '<button type="button" tabindex="0">Item 2</button>' +
        '<button type="button" tabindex="-1">Item 3</button>' +
        '</nav>'
    )
  })

  test('supports RTL locales', () => {
    let window = new JSDOM().window
    startKeyUX(window, [focusGroupPolyfill()])

    window.document.dir = 'rtl'
    window.document.body.innerHTML =
      '<nav focusgroup="inline">' +
      '<a href="#" type="button">Home</a>' +
      '<a href="#" type="button">About</a>' +
      '<a href="#" type="button">Contact</a>' +
      '</nav>'
    let items = window.document.querySelectorAll('a')
    items[0]!.focus()

    press(window, 'ArrowLeft')
    equal(window.document.activeElement, items[1])

    press(window, 'ArrowRight')
    equal(window.document.activeElement, items[0])
  })

  test('adds focusgroup widget', () => {
    let window = new JSDOM().window
    startKeyUX(window, [focusGroupPolyfill()])
    window.document.body.innerHTML =
      '<div focusgroup>' +
      '<button role="button">Mac</button>' +
      '<button role="button">Windows</button>' +
      '<button role="button">Linux</button>' +
      '</div>'
    let buttons = window.document.querySelectorAll('button')
    buttons[0]!.focus()

    equal(window.document.activeElement, buttons[0])

    press(window, 'ArrowRight')
    equal(window.document.activeElement, buttons[1])

    press(window, 'ArrowLeft')
    equal(window.document.activeElement, buttons[0])

    press(window, 'End')
    equal(window.document.activeElement, buttons[2])

    press(window, 'ArrowRight')
    equal(window.document.activeElement, buttons[2])

    press(window, 'Home')
    equal(window.document.activeElement, buttons[0])

    press(window, 'ArrowLeft')
    equal(window.document.activeElement, buttons[0])
  })

  test('adds focusgroup inline widget', () => {
    let window = new JSDOM().window
    startKeyUX(window, [focusGroupPolyfill()])
    window.document.body.innerHTML =
      '<div focusgroup="inline">' +
      '<button role="button">Mac</button>' +
      '<button role="button">Windows</button>' +
      '<button role="button">Linux</button>' +
      '</div>'
    let buttons = window.document.querySelectorAll('button')
    buttons[0]!.focus()

    equal(window.document.activeElement, buttons[0])

    press(window, 'ArrowRight')
    equal(window.document.activeElement, buttons[1])

    press(window, 'ArrowLeft')
    equal(window.document.activeElement, buttons[0])

    press(window, 'End')
    equal(window.document.activeElement, buttons[2])

    press(window, 'ArrowRight')
    equal(window.document.activeElement, buttons[2])

    press(window, 'Home')
    equal(window.document.activeElement, buttons[0])

    press(window, 'ArrowLeft')
    equal(window.document.activeElement, buttons[0])
  })

  test('adds focusgroup block widget', () => {
    let window = new JSDOM().window
    startKeyUX(window, [focusGroupPolyfill()])
    window.document.body.innerHTML =
      '<div focusgroup="block">' +
      '<button role="button">Dog</button>' +
      '<button role="button">Cat</button>' +
      '<button role="button">Turtle</button>' +
      '</div>'
    let buttons = window.document.querySelectorAll('button')
    buttons[0]!.focus()

    equal(window.document.activeElement, buttons[0])

    press(window, 'ArrowDown')
    equal(window.document.activeElement, buttons[1])

    press(window, 'ArrowUp')
    equal(window.document.activeElement, buttons[0])

    press(window, 'End')
    equal(window.document.activeElement, buttons[2])

    press(window, 'Home')
    equal(window.document.activeElement, buttons[0])

    press(window, 'ArrowLeft')
    equal(window.document.activeElement, buttons[0])

    press(window, 'ArrowRight')
    equal(window.document.activeElement, buttons[0])
  })

  test('disabling focusgroup memory', () => {
    let window = new JSDOM().window
    startKeyUX(window, [focusGroupPolyfill()])
    window.document.body.innerHTML =
      '<div focusgroup="no-memory">' +
      '<button type="button">Item 1</button>' +
      '<button type="button">Item 2</button>' +
      '<button type="button">Item 3</button>' +
      '</div>'
    let buttons = window.document.querySelectorAll('button')
    buttons[0]!.focus()

    press(window, 'ArrowRight')
    equal(window.document.activeElement, buttons[1])

    buttons[1]!.blur()
    buttons[0]!.focus()

    equal(window.document.activeElement, buttons[0])
  })

  test('adds toolbar widget with focusgroup block option', () => {
    let window = new JSDOM().window
    startKeyUX(window, [focusGroupPolyfill()])
    window.document.body.innerHTML =
      '<div role="toolbar" focusgroup="block">' +
      '<div>' +
      '<button type="button">Copy</button>' +
      '<button type="button">Paste</button>' +
      '<button type="button">Cut</button>' +
      '</div>' +
      '<div>' +
      '<input type="checkbox"/>' +
      '</div>' +
      '</div>'
    let buttons = window.document.querySelectorAll('button')
    let checkboxes = window.document.querySelectorAll('[type="checkbox"]')
    buttons[0]!.focus()

    equal(window.document.activeElement, buttons[0])

    press(window, 'ArrowDown')
    equal(window.document.activeElement, buttons[1])

    press(window, 'ArrowUp')
    equal(window.document.activeElement, buttons[0])

    press(window, 'End')
    equal(window.document.activeElement, checkboxes[0])

    press(window, 'Home')
    equal(window.document.activeElement, buttons[0])

    press(window, 'ArrowLeft')
    equal(window.document.activeElement, buttons[0])

    press(window, 'ArrowRight')
    equal(window.document.activeElement, buttons[0])
  })

  test('stops event tracking', () => {
    let window = new JSDOM().window
    let stop = startKeyUX(window, [focusGroupPolyfill()])

    window.document.body.innerHTML =
      '<nav focusgroup="block">' +
      '<a href="#" role="button">Home</a>' +
      '<a href="#" role="button">About</a>' +
      '<a href="#" role="button">Contact</a>' +
      '</nav>'
    let items = window.document.querySelectorAll('a')
    items[0]!.focus()

    press(window, 'ArrowDown')
    equal(window.document.activeElement, items[1])

    stop()
    press(window, 'ArrowDown')
    equal(window.document.activeElement, items[1])
  })

  test('ignores broken DOM', () => {
    let window = new JSDOM().window
    startKeyUX(window, [focusGroupPolyfill()])

    window.document.body.innerHTML =
      '<a href="#" role="button">Home</a>' +
      '<a href="#" role="button">About</a>' +
      '<a href="#" role="button">Contact</a>'
    let items = window.document.querySelectorAll('a')
    items[0]!.focus()

    press(window, 'ArrowDown')
    equal(window.document.activeElement, items[0])

    window.document.body.innerHTML =
      '<nav focusgroup="inline wrap">' +
      '<a href="#" role="button">Home</a>' +
      '<a href="#" role="button">About</a>' +
      '<a href="#" role="button">Contact</a>' +
      '</nav>'
    let another = window.document.querySelectorAll('a')
    another[0]!.focus()

    window.document.querySelector('nav')!.role = ''
    press(window, 'ArrowDown')
    equal(window.document.activeElement, another[0])
  })

  test('enabling wrap behaviors in focusgroup', () => {
    let window = new JSDOM().window
    startKeyUX(window, [focusGroupPolyfill()])
    window.document.body.innerHTML =
      '<div focusgroup="inline wrap">' +
      '<button role="button">Dog</button>' +
      '<button role="button">Cat</button>' +
      '<button role="button">Turtle</button>' +
      '</div>'
    let buttons = window.document.querySelectorAll('button')
    buttons[0]!.focus()

    equal(window.document.activeElement, buttons[0])

    press(window, 'ArrowRight')
    equal(window.document.activeElement, buttons[1])

    press(window, 'ArrowLeft')
    equal(window.document.activeElement, buttons[0])

    press(window, 'End')
    equal(window.document.activeElement, buttons[2])

    press(window, 'ArrowRight')
    equal(window.document.activeElement, buttons[0])

    press(window, 'Home')
    equal(window.document.activeElement, buttons[0])

    press(window, 'ArrowLeft')
    equal(window.document.activeElement, buttons[2])
  })

  test('disabling focusgroup=none elements', () => {
    let window = new JSDOM().window
    startKeyUX(window, [focusGroupPolyfill()])
    window.document.body.innerHTML =
      '<div focusgroup="block">' +
      '<button role="button" focusgroup="none">Button 1</button>' +
      '<button role="button">Button 2</button>' +
      '<button role="button" focusgroup="none">Button 3</button>' +
      '<button role="button">Button 4</button>' +
      '</div>'
    let buttons = window.document.querySelectorAll('button')
    buttons[1]!.focus()

    equal(window.document.activeElement, buttons[1])

    press(window, 'ArrowDown')
    equal(window.document.activeElement, buttons[3])

    press(window, 'ArrowUp')
    equal(window.document.activeElement, buttons[1])

    press(window, 'End')
    equal(window.document.activeElement, buttons[3])

    press(window, 'Home')
    equal(window.document.activeElement, buttons[1])

    press(window, 'ArrowLeft')
    equal(window.document.activeElement, buttons[1])

    press(window, 'ArrowRight')
    equal(window.document.activeElement, buttons[1])
  })

  test('focusgroup=none with wrap behavior', () => {
    let window = new JSDOM().window
    startKeyUX(window, [focusGroupPolyfill()])
    window.document.body.innerHTML =
      '<div focusgroup="inline wrap">' +
      '<button role="button" focusgroup="none">Button 1</button>' +
      '<button role="button">Button 2</button>' +
      '<button role="button" focusgroup="none">Button 3</button>' +
      '<button role="button">Button 4</button>' +
      '</div>'
    let buttons = window.document.querySelectorAll('button')
    buttons[1]!.focus()

    equal(window.document.activeElement, buttons[1])

    press(window, 'ArrowLeft')
    equal(window.document.activeElement, buttons[3])

    press(window, 'End')
    equal(window.document.activeElement, buttons[3])

    press(window, 'ArrowRight')
    equal(window.document.activeElement, buttons[1])

    press(window, 'Home')
    equal(window.document.activeElement, buttons[1])

    press(window, 'ArrowLeft')
    equal(window.document.activeElement, buttons[3])

    press(window, 'ArrowDown')
    equal(window.document.activeElement, buttons[3])

    press(window, 'ArrowUp')
    equal(window.document.activeElement, buttons[3])
  })

  test('skip all elements with focusgroup=none', () => {
    let window = new JSDOM().window
    startKeyUX(window, [focusGroupPolyfill()])
    window.document.body.innerHTML =
      '<div focusgroup="wrap">' +
      '<button role="button" focusgroup="none">Button 1</button>' +
      '<button role="button" focusgroup="none">Button 2</button>' +
      '<button role="button" focusgroup="none">Button 3</button>' +
      '</div>'
    let buttons = window.document.querySelectorAll('button')
    buttons[0]!.focus()

    equal(window.document.activeElement, buttons[0])

    press(window, 'ArrowRight')
    equal(window.document.activeElement, buttons[0])

    press(window, 'ArrowLeft')
    equal(window.document.activeElement, buttons[0])

    press(window, 'Home')
    equal(window.document.activeElement, buttons[0])

    press(window, 'End')
    equal(window.document.activeElement, buttons[0])
  })

  test('compatibility between the menu widget and the focusgroup polyfill', () => {
    let window = new JSDOM().window
    startKeyUX(window, [focusGroupKeyUX(), focusGroupPolyfill()])
    window.document.body.innerHTML =
      '<div role="menu" aria-orientation="horizontal">' +
      '<a href="#" role="menuitem">Item 1</a>' +
      '<a href="#" role="menuitem">Item 2</a>' +
      '<a href="#" role="menuitem">Item 3</a>' +
      '</div>' +
      '<div focusgroup="inline">' +
      '<button role="button">Button 1</button>' +
      '<button role="button">Button 2</button>' +
      '<button role="button">Button 3</button>' +
      '</div>'

    let tabItems = window.document.querySelectorAll('a')
    let fgItems = window.document.querySelectorAll('button')

    tabItems[0]!.focus()
    equal(window.document.activeElement, tabItems[0])

    press(window, 'ArrowRight')
    equal(window.document.activeElement, tabItems[1])

    press(window, 'ArrowLeft')
    equal(window.document.activeElement, tabItems[0])

    fgItems[0]!.focus()
    equal(window.document.activeElement, fgItems[0])

    press(window, 'ArrowRight')
    equal(window.document.activeElement, fgItems[1])

    press(window, 'ArrowLeft')
    equal(window.document.activeElement, fgItems[0])
  })

  test('compatibility between the toolbar widget and the focusgroup polyfill', () => {
    let window = new JSDOM().window
    startKeyUX(window, [focusGroupKeyUX(), focusGroupPolyfill()])
    window.document.body.innerHTML =
      '<div role="tablist">' +
      '<button role="tab">Tab 1</button>' +
      '<button role="tab">Tab 2</button>' +
      '<button role="tab">Tab 3</button>' +
      '</div>' +
      '<div focusgroup="inline">' +
      '<a href="#" role="button">Button 1</a>' +
      '<a href="#" role="button">Button 2</a>' +
      '<a href="#" role="button">Button 3</a>' +
      '</div>'

    let tabItems = window.document.querySelectorAll('button')
    let fgItems = window.document.querySelectorAll('a')

    tabItems[0]!.focus()
    equal(window.document.activeElement, tabItems[0])

    press(window, 'ArrowRight')
    equal(window.document.activeElement, tabItems[1])

    press(window, 'ArrowLeft')
    equal(window.document.activeElement, tabItems[0])

    fgItems[0]!.focus()
    equal(window.document.activeElement, fgItems[0])

    press(window, 'ArrowRight')
    equal(window.document.activeElement, fgItems[1])

    press(window, 'ArrowLeft')
    equal(window.document.activeElement, fgItems[0])
  })

  test('moves focus between cards with links inside', () => {
    let window = new JSDOM().window
    startKeyUX(window, [focusGroupPolyfill()])
    window.document.body.innerHTML =
      '<ul focusgroup="toolbar block">' +
      '<li tabindex="0"><a href="#" tabindex="-1">1</a></li>' +
      '<li tabindex="0"><a href="#" tabindex="-1">2</a></li>' +
      '</ul>'
    let cards = window.document.querySelectorAll('li')
    let links = window.document.querySelectorAll('a')
    function stops(): string {
      return [...window.document.querySelectorAll('li, a')]
        .map(i => i.getAttribute('tabindex'))
        .join(' ')
    }

    cards[0]!.focus()
    equal(stops(), '0 -1 -1 -1')

    press(window, 'ArrowDown')
    equal(window.document.activeElement, cards[1])
    equal(stops(), '-1 -1 0 -1')

    press(window, 'ArrowDown')
    equal(window.document.activeElement, cards[1])

    press(window, { altKey: true, key: 'ArrowUp' })
    equal(window.document.activeElement, cards[1])

    links[0]!.focus()
    equal(stops(), '0 -1 -1 -1')

    press(window, 'ArrowDown')
    equal(window.document.activeElement, links[0])
  })

  test('keeps Tab stop on list changes', async () => {
    let window = new JSDOM().window
    startKeyUX(window, [focusGroupPolyfill()])
    window.document.body.innerHTML =
      '<ul focusgroup="toolbar block">' +
      '<li tabindex="0">1</li><li tabindex="0">2</li>' +
      '</ul>'
    let list = window.document.querySelector('ul')!
    list.querySelector('li')!.focus()

    list.insertAdjacentHTML('beforeend', '<li tabindex="0">3</li>')
    await setTimeout(1)
    equal(
      list.innerHTML,
      '<li tabindex="0">1</li><li tabindex="-1">2</li><li tabindex="-1">3</li>'
    )

    list.querySelector('li')!.remove()
    await setTimeout(1)
    equal(list.innerHTML, '<li tabindex="0">2</li><li tabindex="-1">3</li>')
  })

  test('uses default options of behavior', () => {
    let window = new JSDOM().window
    startKeyUX(window, [focusGroupPolyfill()])
    window.document.body.innerHTML =
      '<div focusgroup="menu"><a href="#">1</a><a href="#">2</a></div>' +
      '<div focusgroup="menu nowrap"><a href="#">3</a><a href="#">4</a></div>' +
      '<div focusgroup="listbox"><a href="#">5</a><a href="#">6</a></div>'
    let items = window.document.querySelectorAll('a')

    items[0]!.focus()
    press(window, 'ArrowRight')
    equal(window.document.activeElement, items[0])
    press(window, 'ArrowUp')
    equal(window.document.activeElement, items[1])

    items[2]!.focus()
    press(window, 'ArrowUp')
    equal(window.document.activeElement, items[2])

    items[4]!.focus()
    press(window, 'ArrowRight')
    equal(window.document.activeElement, items[5])
    press(window, 'ArrowUp')
    equal(window.document.activeElement, items[4])
  })

  test('does not take arrows from text fields', () => {
    let window = new JSDOM().window
    startKeyUX(window, [focusGroupPolyfill()])
    window.document.body.innerHTML =
      '<div focusgroup="toolbar"><input><button>1</button></div>'
    let input = window.document.querySelector('input')!
    input.focus()
    press(window, 'ArrowRight')
    equal(window.document.activeElement, input)
  })

  test('leaves supported groups to the browser', () => {
    let window = new JSDOM().window
    Object.defineProperty(window.HTMLElement.prototype, 'focusGroup', {
      value: ''
    })
    startKeyUX(window, [focusGroupPolyfill()])
    window.document.body.innerHTML =
      '<div focusgroup="toolbar"><a href="#">1</a><a href="#">2</a></div>' +
      '<div focusgroup="inline"><a href="#">3</a><a href="#">4</a></div>'
    let items = window.document.querySelectorAll('a')

    items[0]!.focus()
    press(window, 'ArrowRight')
    equal(window.document.activeElement, items[0])

    items[2]!.focus()
    press(window, 'ArrowRight')
    equal(window.document.activeElement, items[3])
  })

  test('is not mixed with keyboard support of role', () => {
    let window = new JSDOM().window
    startKeyUX(window, [focusGroupKeyUX(), focusGroupPolyfill()])
    window.document.body.innerHTML =
      '<div role="toolbar" focusgroup="toolbar">' +
      '<button type="button">1</button>' +
      '<button type="button">2</button>' +
      '<button type="button">3</button></div>'
    let items = window.document.querySelectorAll('button')
    items[0]!.focus()
    press(window, 'ArrowRight')
    equal(window.document.activeElement, items[1])
  })
})
