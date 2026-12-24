---
aliases: editor extension
permalink: plugins/editor/extensions
---

Editor extensions let you customize the experience of editing notes in Obsidian. This page explains what editor extensions are, and when to use them.

Obsidian uses CodeMirror 6 (CM6) to power the Markdown editor. Just like Obsidian, CM6 has plugins of its own, called _extensions_. In other words, an Obsidian _editor extension_ is the same thing as a _CodeMirror 6 extension_.

The API for building editor extensions is a bit unconventional and requires that you have a basic understanding of its architecture before you get started. This section aims to give you enough context and examples for you to get started. If you want to learn more about building editor extensions, refer to the [CodeMirror 6 documentation](https://codemirror.net/docs/).

## Do I need an editor extension?

Building editor extensions can be challenging, so before you start building one, consider whether you really need it.

- If you want to change how to convert Markdown to HTML in the Reading view, consider building a [[Markdown post processing|Markdown post processor]].
- If you want to change how the document looks and feels in Live Preview, you need to build an editor extension.

## Registering editor extensions

CodeMirror 6 (CM6) is a powerful engine for editing code using web technologies. At its core, the editor itself has a minimal set of features. Any features you'd expect from a modern editor are available as _extensions_ that you can pick and choose. While Obsidian comes with many of these extensions out-of-the-box, you can also register your own.

To register an editor extension, use [[registerEditorExtension|registerEditorExtension()]] in the `onload` method of your Obsidian plugin:

```ts
onload() {
  this.registerEditorExtension([examplePlugin, exampleField]);
}
```

While CM6 supports several types of extensions, two of the most common ones are [[View plugins]] and [[State fields]].

## Editors in tables and canvases

Obsidian also adds your editor extensions to the editors in table cells and canvas cards. These editors differ from the main editor of a note:

- **Table cells**: In Live Preview, the table cell being edited has an editor of its own, nested inside the editor of the note. It only contains the text of that cell, so a position in it isn't a position in the note.
- **Canvas cards**: The editor of a card is inside an `<iframe>`, which has its own `Document` and `Window`. Neither `document` nor `activeDocument` refers to them, even while the user is typing in the card.

### Query the DOM from the editor

`document.querySelector()` doesn't find an editor in a canvas card. Search from `view.dom` instead, and use `view.dom.doc` and `view.dom.win` when you need the document or window that contains the editor.

A query on the editor of a note also returns elements of the table cell editor nested in it. To check whether an editor is nested in another one, use `view.dom.parentElement?.closest('.cm-editor')`.

### Show tooltips

While the user edits a table cell, both the cell editor and the note editor run your extension. An extension that shows a [tooltip](https://codemirror.net/examples/tooltip/) at the cursor then shows it twice. To show it once, only provide the tooltip in the editor that has focus:

```ts
import { EditorState, StateEffect, StateField } from '@codemirror/state';
import { EditorView, showTooltip, Tooltip } from '@codemirror/view';

const setFocused = StateEffect.define<boolean>();

const focusedField = StateField.define<boolean>({
  create: () => false,
  update(focused, transaction) {
    for (const effect of transaction.effects) {
      if (effect.is(setFocused)) focused = effect.value;
    }
    return focused;
  },
});

function getCursorTooltip(state: EditorState): Tooltip | null {
  if (!state.field(focusedField)) return null;

  return {
    pos: state.selection.main.head,
    create: () => ({ dom: createDiv({ text: 'Example tooltip' }) }),
  };
}

export const cursorTooltipExtension = [
  focusedField,
  EditorView.focusChangeEffect.of((_state, focusing) => {
    return setFocused.of(focusing);
  }),
  showTooltip.compute([focusedField, 'selection'], getCursorTooltip),
];
```

CodeMirror adds tooltips to the editor's own element, so a tooltip that extends past the table or the canvas card is cut off. Keep tooltips small. For example, `max-width: 100vw` keeps a tooltip within the width of the card, because `vw` units are relative to the `<iframe>`.

The `parent` option of [tooltips()](https://codemirror.net/docs/ref/#view.tooltips) moves tooltips to another element, such as `document.body`, where the table no longer cuts them off. Before you use it, consider that:

- It applies to every tooltip in the editor, including the ones from Obsidian and other plugins.
- Tooltip coordinates are relative to the window that contains the editor. If the parent is in a different document, as `document.body` is for canvas cards and [[Support pop-out windows|pop-out windows]], the tooltip appears in the wrong place.
