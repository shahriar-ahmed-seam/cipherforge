#!/usr/bin/env python3
"""
C++ Minifier — strips comments and collapses whitespace.
Usage: python minify.py <input.cpp> [-o output.cpp]
"""

import argparse
import re
import sys


def strip_comments(src: str) -> str:
    """Remove // and /* */ comments while preserving string/char literals."""
    result = []
    i, n = 0, len(src)
    while i < n:
        if src[i] == '"':                          # string literal
            j = i + 1
            while j < n:
                if src[j] == '\\': j += 2; continue
                if src[j] == '"':  j += 1; break
                j += 1
            result.append(src[i:j]); i = j
        elif src[i] == "'":                        # char literal
            j = i + 1
            while j < n:
                if src[j] == '\\': j += 2; continue
                if src[j] == "'":  j += 1; break
                j += 1
            result.append(src[i:j]); i = j
        elif src[i:i+2] == '//':                   # single-line comment
            j = i + 2
            while j < n and src[j] != '\n': j += 1
            i = j                                  # drop comment, keep \n
        elif src[i:i+2] == '/*':                   # multi-line comment
            j = src.find('*/', i + 2)
            j = (j + 2) if j != -1 else n
            result.append(' ')                     # replace with space
            i = j
        else:
            result.append(src[i]); i += 1
    return ''.join(result)


_PREPROC = re.compile(r'^\s*#')


def minify(src: str) -> str:
    """Collapse whitespace; keep preprocessor directives on their own lines."""
    lines = src.split('\n')
    pre_lines: list[str] = []
    code_buf: list[str] = []

    def flush():
        if code_buf:
            blob = re.sub(r'\s+', ' ', ' '.join(code_buf)).strip()
            if blob:
                pre_lines.append(blob)
            code_buf.clear()

    for raw in lines:
        line = raw.strip()
        if not line:
            continue
        if _PREPROC.match(line):
            flush()
            pre_lines.append(re.sub(r'\s+', ' ', line))
        else:
            code_buf.append(line)

    flush()
    return '\n'.join(pre_lines) + '\n'


def process(src: str) -> str:
    return minify(strip_comments(src))


def main():
    ap = argparse.ArgumentParser(description='Minify a C++ file.')
    ap.add_argument('input', help='Input .cpp file')
    ap.add_argument('-o', '--output', default=None, help='Output file (default: stdout)')
    args = ap.parse_args()

    with open(args.input, encoding='utf-8') as f:
        src = f.read()

    result = process(src)

    if args.output:
        with open(args.output, 'w', encoding='utf-8') as f:
            f.write(result)
        print(f'Wrote {args.output}', file=sys.stderr)
    else:
        sys.stdout.write(result)


if __name__ == '__main__':
    main()
