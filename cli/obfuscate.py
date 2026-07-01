#!/usr/bin/env python3
"""
C++ Obfuscator for Codeforces submissions.
Strips comments, minifies whitespace, and replaces common keywords
with randomly generated #define macros.

Usage: python obfuscate.py <input.cpp> [-o output.cpp]
"""

import argparse
import random
import re
import string
import sys


# ---------------------------------------------------------------------------
# 1. Comment removal (respects string / char literals)
# ---------------------------------------------------------------------------

def strip_comments(src: str) -> str:
    """Remove // and /* */ comments while preserving string/char literals."""
    result = []
    i = 0
    n = len(src)
    while i < n:
        # String literal
        if src[i] == '"':
            j = i + 1
            while j < n:
                if src[j] == '\\':
                    j += 2
                    continue
                if src[j] == '"':
                    j += 1
                    break
                j += 1
            result.append(src[i:j])
            i = j
        # Char literal
        elif src[i] == "'":
            j = i + 1
            while j < n:
                if src[j] == '\\':
                    j += 2
                    continue
                if src[j] == "'":
                    j += 1
                    break
                j += 1
            result.append(src[i:j])
            i = j
        # Single-line comment
        elif src[i:i+2] == '//':
            j = i + 2
            while j < n and src[j] != '\n':
                j += 1
            # keep the newline itself so line structure isn't destroyed
            i = j
        # Multi-line comment
        elif src[i:i+2] == '/*':
            j = src.find('*/', i + 2)
            if j == -1:
                j = n
            else:
                j += 2
            # Replace with a single space to avoid token merging
            result.append(' ')
            i = j
        else:
            result.append(src[i])
            i += 1
    return ''.join(result)


# ---------------------------------------------------------------------------
# 2. Minification
# ---------------------------------------------------------------------------

_PREPROCESSOR_RE = re.compile(r'^\s*#')

def minify(src: str) -> str:
    """Collapse unnecessary whitespace while keeping preprocessor directives
    on their own lines (required by the C/C++ standard)."""
    lines = src.split('\n')
    out_lines: list[str] = []
    code_tokens: list[str] = []  # accumulates non-preprocessor code

    def flush_code():
        if code_tokens:
            blob = ' '.join(code_tokens)
            # collapse runs of whitespace
            blob = re.sub(r'\s+', ' ', blob).strip()
            if blob:
                out_lines.append(blob)
            code_tokens.clear()

    for raw in lines:
        line = raw.strip()
        if not line:
            continue
        if _PREPROCESSOR_RE.match(line):
            flush_code()
            # Minify whitespace inside the directive itself
            out_lines.append(re.sub(r'\s+', ' ', line).strip())
        else:
            code_tokens.append(line)

    flush_code()
    return '\n'.join(out_lines) + '\n'


# ---------------------------------------------------------------------------
# 3. Obfuscated-name generation
# ---------------------------------------------------------------------------

def _gen_pool(count: int, rng: random.Random) -> list[str]:
    """Generate *count* unique, hard-to-read identifier names."""
    names: set[str] = set()
    # Family 1: O/0 mixtures  (e.g. O0O0O, OO00O)
    # Family 2: l/1 mixtures  (e.g. l1l1l, ll11l)
    # Family 3: underscore runs with occasional I/l (e.g. __I__, _l__)
    families = [
        ('O', '0'),
        ('l', '1'),
    ]
    min_len, max_len = 4, 8
    attempts = 0
    while len(names) < count and attempts < count * 50:
        attempts += 1
        fam = rng.choice(families)
        length = rng.randint(min_len, max_len)
        # first char must be a letter
        chars = [fam[0]]
        for _ in range(length - 1):
            chars.append(rng.choice(fam))
        name = ''.join(chars)
        if name.isidentifier() and not name.isdigit():
            names.add(name)
    # Family 3 – underscore-based
    while len(names) < count and attempts < count * 100:
        attempts += 1
        length = rng.randint(min_len, max_len)
        chars = ['_']
        for _ in range(length - 1):
            chars.append(rng.choice(['_', '_', 'I', 'l']))
        name = ''.join(chars)
        if name.isidentifier():
            names.add(name)
    return list(names)[:count]


# Keywords / identifiers we are willing to substitute.
# Ordered so longer tokens are tried first (avoids partial replace issues).
KEYWORDS = [
    # types
    'vector', 'string', 'double', 'float', 'unsigned', 'long', 'short',
    'bool', 'char', 'void', 'auto', 'int',
    # control
    'continue', 'return', 'switch', 'while', 'break', 'false', 'const',
    'class', 'else', 'true', 'case', 'for', 'if',
    # STL / common
    'namespace', 'template', 'typename', 'typedef', 'struct', 'public',
    'private', 'inline', 'static', 'sizeof', 'using',
    # IO
    'iostream', 'cout', 'cerr', 'endl', 'cin',
    # other common
    'push_back', 'emplace_back', 'begin', 'end', 'size', 'resize',
    'pair', 'first', 'second', 'map', 'set',
    'assert', 'main',
    'nullptr', 'iota',
]

# Sort longest-first so replacements are unambiguous.
KEYWORDS.sort(key=lambda k: -len(k))


def _keyword_present(src: str, kw: str) -> bool:
    return re.search(r'\b' + re.escape(kw) + r'\b', src) is not None


def obfuscate_keywords(src: str, rng: random.Random):
    """Return (new_source, list_of_defines)."""
    # Determine which keywords actually appear.
    present = [kw for kw in KEYWORDS if _keyword_present(src, kw)]
    names = _gen_pool(len(present), rng)
    rng.shuffle(names)

    defines: list[str] = []
    for kw, alias in zip(present, names):
        defines.append(f'#define {alias} {kw}')
        # Replace whole-word occurrences, but NOT inside preprocessor
        # directives that were already in the source (like #include).
        src = _replace_keyword(src, kw, alias)
    return src, defines


def _replace_keyword(src: str, kw: str, alias: str) -> str:
    """Replace keyword *kw* with *alias* everywhere except inside
    preprocessor lines and string/char literals."""
    pat = re.compile(r'\b' + re.escape(kw) + r'\b')
    lines = src.split('\n')
    new_lines = []
    for line in lines:
        stripped = line.lstrip()
        if stripped.startswith('#'):
            # Don't touch preprocessor directives
            new_lines.append(line)
            continue
        # Protect string and char literals from replacement.
        new_lines.append(_replace_outside_strings(line, pat, alias))
    return '\n'.join(new_lines)


def _replace_outside_strings(line: str, pat: re.Pattern, repl: str) -> str:
    """Apply *pat* substitution only outside string/char literals."""
    result = []
    i = 0
    n = len(line)
    while i < n:
        if line[i] in ('"', "'"):
            q = line[i]
            j = i + 1
            while j < n:
                if line[j] == '\\':
                    j += 2
                    continue
                if line[j] == q:
                    j += 1
                    break
                j += 1
            result.append(line[i:j])
            i = j
        else:
            # Find next string/char literal start
            next_str = n
            for q in ('"', "'"):
                pos = line.find(q, i)
                if pos != -1 and pos < next_str:
                    next_str = pos
            chunk = line[i:next_str]
            result.append(pat.sub(repl, chunk))
            i = next_str
    return ''.join(result)


# ---------------------------------------------------------------------------
# 4. Extra noise: sprinkle a few decoy #defines that are never used
# ---------------------------------------------------------------------------

DECOY_WORDS = [
    'asm', 'register', 'volatile', 'mutable', 'explicit', 'extern',
    'goto', 'enum', 'union', 'thread_local', 'constexpr', 'decltype',
    'noexcept', 'alignas', 'alignof', 'static_assert', 'wchar_t',
]


def generate_decoys(count: int, rng: random.Random, used_names: set[str]) -> list[str]:
    pool = _gen_pool(count + 10, rng)
    decoys = []
    for name in pool:
        if name in used_names:
            continue
        word = rng.choice(DECOY_WORDS)
        decoys.append(f'#define {name} {word}')
        if len(decoys) >= count:
            break
    return decoys


# ---------------------------------------------------------------------------
# 5. Pipeline
# ---------------------------------------------------------------------------

def obfuscate(src: str, seed: int | None = None) -> str:
    rng = random.Random(seed)

    src = strip_comments(src)
    src = minify(src)
    src, defines = obfuscate_keywords(src, rng)

    used_names = {d.split()[1] for d in defines}
    decoys = generate_decoys(rng.randint(5, 15), rng, used_names)

    all_defines = defines + decoys
    rng.shuffle(all_defines)

    # Rebuild: original preprocessor directives (#include, #ifdef, etc.) first
    # so they are parsed BEFORE our macros take effect.  Obfuscation #defines
    # come after all includes so they never corrupt standard-library headers.
    pre_lines = []
    code_lines = []
    for line in src.split('\n'):
        if line.lstrip().startswith('#'):
            pre_lines.append(line)
        else:
            code_lines.append(line)

    # Order: original preprocessor → obfuscation defines → code body.
    parts = pre_lines + [''] + all_defines + [''] + code_lines
    return '\n'.join(parts).strip() + '\n'


# ---------------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------------

def main():
    parser = argparse.ArgumentParser(
        description='Obfuscate a C++ file for Codeforces submission.')
    parser.add_argument('input', help='Path to the input C++ file')
    parser.add_argument('-o', '--output', default=None,
                        help='Path to output file (default: stdout)')
    parser.add_argument('-s', '--seed', type=int, default=None,
                        help='RNG seed for reproducible output')
    args = parser.parse_args()

    with open(args.input, 'r', encoding='utf-8') as f:
        src = f.read()

    result = obfuscate(src, seed=args.seed)

    if args.output:
        with open(args.output, 'w', encoding='utf-8') as f:
            f.write(result)
        print(f'Wrote obfuscated file to {args.output}', file=sys.stderr)
    else:
        sys.stdout.write(result)


if __name__ == '__main__':
    main()
