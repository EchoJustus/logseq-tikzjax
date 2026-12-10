# Logseq TikZJax (`logseq-tikzjax`)

Render LaTeX and **TikZ** diagrams (`tikzpicture`, `circuitikz`, `pgfplots`, `tikz-cd`, `chemfig`, `forest`, `siunitx`, `tikz-3dplot`, `tikz-feynhand`) offline inside Logseq — with **native CJK (Chinese / Japanese / Korean) layout**, **44 bundled TeX packages**, **persistent preamble snapshots**, and **one-click 3x HD PNG export**.

> Cross-platform siblings: [`obsidian-tikzjax`](https://github.com/EchoJustus/obsidian-tikzjax) · [`remnote-tikzjax`](https://github.com/EchoJustus/remnote-tikzjax) · [`clogem-plugin.tikz`](https://github.com/Cloyez/clogem-press-plugins/tree/main/tikz)

---

## Highlights

- **Native `\DeclareUnicodeCharacter` CJK Support**: Chinese characters work seamlessly inside node labels, `text width=...` auto-wrapped paragraphs (with CJK punctuation kinsoku rules), and even **Chinese TikZ node IDs** like `\node (状态一) {初始化}; \draw (状态一) -- (状态二);`.
- **One-Click Copy as 3x HD PNG**: Hover over any rendered diagram and click the top-left button to copy a 3x high-DPI PNG (with referenced WOFF2 Computer Modern math fonts and active light/dark theme colors resolved inline) straight to your clipboard.
- **44 Bundled LaTeX Packages & Fast Worker Snapshots**: Includes `forest`, `siunitx`, `mathtools`, `xparse`/`expl3`, `circuitikz`, `pgfplots`, `chemfig`, `tikz-cd`, `tikz-3dplot`, `tikz-feynhand`, and 84 TikZ libraries, with IndexedDB preamble snapshots and exact line-number error cards.
- **Dual Authoring Modes in Logseq**: Supports both standard ```` ```tikz ```` fenced code blocks and `/TikZ Diagram` (`{{renderer :tikz}}`) macro blocks.

---

## Usage

### Option 1: Fenced Code Block (Recommended)

Write a ```` ```tikz ```` code block anywhere in Logseq (both concise blocks and full `\begin{document}...\end{document}` blocks work):

````latex
```tikz
\begin{tikzpicture}[>=stealth, node distance=3.2cm]
  \node[draw, rounded corners] (状态零) {状态 $S_0$：初始化};
  \node[draw, rounded corners, right of=状态零] (状态一) {状态 $S_1$：收敛};
  \draw[->] (状态零) -- node[above] {$\alpha > 0$} (状态一);
\end{tikzpicture}
```
````

### Option 2: Slash Command / Macro Renderer

Type `/TikZ Diagram` in any block to insert a ready-to-edit TikZ diagram template, or use `{{renderer :tikz}}` with a child `tikz` code block.

---

## Development & Unpacked Installation

```bash
npm install
npm run build
```

1. In Logseq, enable **Settings → Advanced → Developer mode**.
2. Open **Plugins → Load unpacked plugin** and select this repository root (or the `dist/` folder).

## Acknowledgements & License

- [TikZJax](https://github.com/kisonecat/tikzjax) by [@kisonecat](https://github.com/kisonecat) & [@drgrice1](https://github.com/drgrice1/tikzjax)
- [tikzjax-next](https://github.com/JackVinati/tikzjax-next) by [@JackVinati](https://github.com/JackVinati)
- [obsidian-tikzjax](https://github.com/artisticat1/obsidian-tikzjax) by [@artisticat1](https://github.com/artisticat1)
- Licensed under [GPL-3.0-or-later](./LICENSE) (see [NOTICE](./NOTICE)).
