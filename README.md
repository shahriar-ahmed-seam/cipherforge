<div align="center">

# CipherForge

### Minify and obfuscate C++ — right in your browser.

A fast, **private** C++ obfuscator and minifier. Strip comments, crush whitespace, and rewrite keywords into cryptic `#define` macros. Everything runs client-side — your source never touches a server.

[![React](https://img.shields.io/badge/React-18-61dafb?logo=react&logoColor=white)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Vite](https://img.shields.io/badge/Vite-6-646cff?logo=vite&logoColor=white)](https://vitejs.dev)
[![License: MIT](https://img.shields.io/badge/License-MIT-a855f7.svg)](./LICENSE)

</div>

---

## Why

Competitive programmers sometimes want their submissions to be hard to copy at a glance. CipherForge takes clean C++ and:

1. **Strips comments** (while respecting string and char literals).
2. **Minifies whitespace** — keeping preprocessor directives on their own lines, as the standard requires.
3. **Rewrites keywords** (`int`, `for`, `vector`, `cout`, …) into randomly generated look-alike identifiers such as `O0O0O` / `l1ll1` via `#define` macros.
4. **Sprinkles decoy macros** that are never used, to add noise.

Because it's a pure text transform, it runs entirely in your browser — **nothing is uploaded**, which matters when the input is your own unpublished solution.

## Features

- 🔒 **100% client-side** — private by construction.
- ⚡ **Live transform** as you type, with size/line **metrics** and a reduction %.
- 🎛️ Toggle **keyword macros**, **decoy noise**, and a **fixed seed** for reproducible output.
- 🗺️ **Macro map** showing every alias → keyword (and which are decoys).
- 📋 **Copy / download** the result; **share** the source via URL.
- 📚 Built-in **sample library** (Two Sum, Sieve, DSU).
- 🖥️ A matching **Python CLI** in [`/cli`](./cli) for scripting and pipelines.

## Getting started

```bash
git clone https://github.com/shahriar-ahmed-seam/cipherforge.git
cd cipherforge
npm install
npm run dev        # http://localhost:5173
npm run build      # -> dist/
```

## Project structure

```
├─ cli/            Original Python CLI (obfuscate.py, minify.py)
└─ src/
   ├─ engine/      obfuscator.ts — the TypeScript transform pipeline
   ├─ components/  Hero · CodePane
   ├─ lib/         brand · share · samples
   └─ styles/      Design-system stylesheet
```

## How it works

```
 source ─▶ stripComments ─▶ minify ─▶ keyword→macro ─▶ + decoys ─▶ output
                                          (seeded RNG, literal-aware)
```

The web engine is a faithful port of the reference `cli/obfuscate.py`, so both produce equivalent output.

## Deployment

Static SPA — optimised for **Vercel** (`vercel.json` included):

```bash
vercel --prod
```

## Disclaimer

Obfuscation is a deterrent, not security. Use responsibly and in line with the rules of any contest or platform you submit to.

## Credits

Hero photography by [Shubham Dhage](https://unsplash.com/@theshubhamdhage) on [Unsplash](https://unsplash.com). Built by [shahriar-ahmed-seam](https://github.com/shahriar-ahmed-seam).

## License

[MIT](./LICENSE) © 2026 Shahriar Ahmed
