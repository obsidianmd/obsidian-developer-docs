---
aliases:
  - Plugins/Guides/Supporting Pop-Out Windows
permalink: /plugins/guides/pop-out-windows
description: Use the correct document, window, and constructors when your plugin renders in pop-out windows.
---
With the release of [Obsidian v0.15.0](https://obsidian.md/changelog/2022-06-14-desktop-v0.15.0/), the pop-out windows feature was added to the desktop version of Obsidian.

For most plugins, this feature should work out-of-the-box. However, some things work differently when your plugin renders things in pop-out windows. For guidance on creating elements and handling events, see [[HTML elements]].

Most importantly, pop-out windows come with a complete different set of globals. Each pop-out window introduces its own `Window` object, `Document` object, and fresh copies of all global constructors (like `HTMLElement` and `MouseEvent`).

This means that some of the things you previously had assumed to be global and use only _a single_ definition, will now only work in the main window. Here are some examples:

```ts
declare const myElement: HTMLElement;
declare const someElement: HTMLElement;
declare const element: HTMLElement;

// This will always append to the main window
document.body.appendChild(myElement);

// Before Obsidian 1.16.0, this is false if the element was created by a pop-out window
if (myElement instanceof HTMLElement) {

}

element.on('click', '.my-css-class', (event) => {
    // Before Obsidian 1.16.0, this is false if the event is triggered in a pop-out window
    if (event instanceof MouseEvent) {

    }
});
```

The Obsidian API includes various helper function and accessors to better support pop-out windows:

- A global `activeWindow` and `activeDocument` variable, which always points to the current focused window and its document.
- An `element.win` and `element.doc` getter, which respectively point to the `Window` and `Document` objects that the element belongs to.
- `instanceof` checks that work across windows. Starting with Obsidian 1.16.0, checks against node and event classes, such as `element instanceof HTMLElement` and `event instanceof MouseEvent`, also match nodes and events from other windows. Other classes, such as `File` or `DOMRect`, still only match objects from the same window. If the `minAppVersion` of your plugin is lower than 1.16.0, use `element.instanceOf(HTMLElement)` and `event.instanceOf(MouseEvent)` instead. Both methods are deprecated since 1.16.0.
- `HTMLElement.onWindowMigrated(callback)` which hooks a callback on the element for when it is inserted into a different window than it originally was in. This can be used for complex renderers like canvases to re-initialize the rendering context.

Using these APIs, the previous example would look like this:

```ts
declare const myElement: HTMLElement;
declare const someElement: HTMLElement;
declare const element: HTMLElement;

// Bad: myElement would be added to the currently focused document, which is not necessarily the one you want
activeDocument.body.appendChild(myElement);
// Good: This will append myElement to the same window as someElement
someElement.doc.body.appendChild(myElement);

// Since Obsidian 1.16.0, this works correctly in pop-out windows
if (myElement instanceof HTMLElement) {

}

// Before Obsidian 1.16.0, the check above is false for an element created by a pop-out window.
// If the minAppVersion of your plugin is lower than 1.16.0, use instanceOf() instead.
if (myElement.instanceOf(HTMLElement)) {

}

element.on('click', '.my-css-class', (event) => {
    // Since Obsidian 1.16.0, this works correctly in pop-out windows
    if (event instanceof MouseEvent) {

    }

    // Before Obsidian 1.16.0, use this form for events from pop-out windows
    if (event.instanceOf(MouseEvent)) {

    }
});
```

## Use the element's document and window

When an operation belongs to a particular view or element, use that element's `doc` and `win` getters. For example, use `containerEl.doc` to access the selection in that document, and `containerEl.win` for window-specific operations such as `getComputedStyle()`.

To create elements, call `createEl()`, `createDiv()`, or `createSpan()` on a parent element, as described in [[HTML elements]]. These helpers create the element with the main window's constructors and insert it into the parent, so its `doc` and `win` are those of the parent, wherever the parent is.

```ts
function addDetails(containerEl: HTMLElement): void {
  const detailsEl = containerEl.createDiv({ text: 'Details' });

  const color = containerEl.win.getComputedStyle(containerEl).color;
  detailsEl.setCssStyles({ color });
}
```

Avoid creating elements through a pop-out window's document, such as `containerEl.doc.createElement()` or `activeDocument.createElement()`. An element keeps the constructors of the window that created it, even after you move it to another window. If it outlives the pop-out window, it keeps the closed window's objects in memory. Elements created by the main window don't have this problem.

`activeWindow` and `activeDocument` follow keyboard focus. Use them when you intentionally want the focused window, rather than as replacements for the window and document of a known element. Focus can change while an asynchronous operation is pending, so don't use the active document to decide where to put the result of an operation started in another view.

A view can move between windows. Read `el.win` and `el.doc` when you need them instead of caching them for the lifetime of the view. If a renderer needs to reinitialize window-specific resources after a move, use `onWindowMigrated()`. It returns a function that unregisters the callback; register that function with the component that owns the renderer so it runs when the component unloads.

Test your interface in the main window, in a pop-out window, and after moving its tab between them. Include opening the same view in two panes and changing focus while an operation is pending.
