# Reveal.js Tabset Extension For Quarto

A Reveal.js plugin that brings proper tabset support to Quarto presentations: the arrow keys step through the tabs and the fragments inside them in document order, and a PDF export gives each tab its own page.
Quarto's own `tabset-fragments` option does the same, and the extension steps aside when that option is on.

## Installation

```bash
quarto add mcanouil/quarto-revealjs-tabset@1.6.0
```

This will install the extension under the `_extensions` subdirectory.
If you are using version control, you will want to check in this directory.

## Turning the plugin off

Set `enabled: false` under `revealjs-tabset` in the front matter of a deck, and the plugin does nothing in that deck.

```yaml
revealjs-tabset:
  enabled: false
```

## Schema check

The extension can check tabset attributes while the deck is built, for example a `tab-active` that is not a whole number.
Quarto runs the check only when the deck names `tabset` under `filters:` as well as under `revealjs-plugins:`.

```yaml
revealjs-plugins:
  - tabset
filters:
  - tabset
```

## Documentation

The full documentation lives at <https://m.canouil.dev/quarto-revealjs-tabset/>: the attributes and classes, the fragment order, the PDF behaviour, the relation to Quarto's `tabset-fragments` option, and a deck to step through.

[`example.qmd`](example.qmd) is a short, standalone starting point you can copy.

## Licence

[MIT](https://github.com/mcanouil/quarto-revealjs-tabset?tab=MIT-1-ov-file#readme).
