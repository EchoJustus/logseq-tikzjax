# Logseq TikZJax CJK (`logseq-tikzjax-cjk`)

Render LaTeX and **TikZ** diagrams (`tikzpicture`, `circuitikz`, `pgfplots`, `tikz-cd`, `chemfig`, `tikz-3dplot`) offline inside Logseq — **with out-of-the-box CJK (Chinese / Japanese / Korean) text compatibility** and **one-click HD PNG export**.

## Why This Repository Exists

This project builds upon the original [TikZJax](https://github.com/kisonecat/tikzjax) WebAssembly engine (by [@kisonecat](https://github.com/kisonecat) and [@drgrice1's fork](https://github.com/drgrice1/tikzjax/tree/ww-modifications)) and [obsidian-tikzjax](https://github.com/artisticat1/obsidian-tikzjax) (by [@artisticat1](https://github.com/artisticat1)).

While several note platforms have basic TikZJax integrations, **very few support Chinese / CJK text**: native TikZJax only ships stripped-down Computer Modern fonts, causing Chinese labels in TikZ diagrams to fail compilation or disappear. **`logseq-tikzjax-cjk`** bridges this gap:
- **Out-of-the-box CJK Support**: Accurately calculates mixed Chinese/ASCII character widths via `\makebox` placeholders during TeX compilation and restores native Unicode CJK glyphs into the resulting SVG.
- **One-Click Copy as HD PNG**: Hover over any rendered diagram and click the top-left copy button to export a 3x high-DPI PNG (with Computer Modern math fonts inlined and dark/light theme colors resolved) straight to your clipboard.
- **Dual Authoring Modes in Logseq**: Works with standard ```` ```tikz ```` fenced code blocks as well as `/TikZ Diagram (CJK)` (`{{renderer :tikz}}`) macro blocks.

> Cross-platform siblings: [`obsidian-tikzjax-cjk`](https://github.com/EchoJustus/obsidian-tikzjax-cjk) · [`remnote-tikzjax-cjk`](https://github.com/EchoJustus/remnote-tikzjax-cjk)

---

## Usage

### Option 1: Fenced Code Block (Recommended)

Write a ```` ```tikz ```` code block anywhere in Logseq:

````latex
```tikz
\begin{document}
  \begin{tikzpicture}[>=stealth, node distance=2.8cm]
    \node[draw, rounded corners] (s1) {状态 $S_0$：初始化};
    \node[draw, rounded corners, right of=s1] (s2) {状态 $S_1$：收敛};
    \draw[->] (s1) -- node[above] {$\alpha > 0$} (s2);
  \end{tikzpicture}
\end{document}
```
````

### Option 2: Slash Command / Macro Renderer

Type `/TikZ Diagram (CJK)` in any block to insert a `{{renderer :tikz}}` macro with a child `tikz` code block.

---

## Development & Unpacked Installation

```bash
npm install
npm run build
```

1. In Logseq, enable **Settings → Advanced → Developer mode**.
2. Open **Plugins → Load unpacked plugin** and select this repository root (or the `dist/` folder).

## Acknowledgements & License

- [TikZJax](https://github.com/kisonecat/tikzjax) by [@kisonecat](https://github.com/kisonecat) & [@drgrice1's fork](https://github.com/drgrice1/tikzjax/tree/ww-modifications)
- [obsidian-tikzjax](https://github.com/artisticat1/obsidian-tikzjax) by [@artisticat1](https://github.com/artisticat1)
- Licensed under the [MIT License](./LICENSE).
