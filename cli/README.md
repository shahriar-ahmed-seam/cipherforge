# CipherForge CLI (Python)

The original command-line tools that inspired the web app. Zero dependencies —
just Python 3.9+.

## Obfuscate

```bash
python cli/obfuscate.py solve.cpp -o submit.cpp
python cli/obfuscate.py solve.cpp --seed 42   # reproducible output
```

## Minify only

```bash
python cli/minify.py solve.cpp -o solve.min.cpp
```

Both stream to stdout when `-o` is omitted, so they compose in a pipeline.

> The web app (`/src`) is a faithful TypeScript port of `obfuscate.py`, so the
> browser and CLI produce equivalent transformations.
