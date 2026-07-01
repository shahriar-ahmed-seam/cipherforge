// ═══════════════════════════════════════════════════════════════════════════
// CipherForge — C++ obfuscation engine (TypeScript port)
// A faithful, dependency-free port of the original Python pipeline:
//   1. literal-aware comment stripping
//   2. preprocessor-aware whitespace minification
//   3. keyword → randomly-generated #define macro substitution
//   4. decoy macros for extra noise
// Everything runs in the browser — source never leaves the page.
// ═══════════════════════════════════════════════════════════════════════════

// ── Seeded PRNG (mulberry32) for reproducible output ────────────────────────
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Rng {
  next(): number;
  int(min: number, max: number): number;
  choice<T>(arr: T[]): T;
  shuffle<T>(arr: T[]): T[];
}

function makeRng(seed: number | null): Rng {
  const base = seed ?? Math.floor(Math.random() * 2 ** 31);
  const r = mulberry32(base);
  const rng: Rng = {
    next: r,
    int: (min, max) => Math.floor(r() * (max - min + 1)) + min,
    choice: (arr) => arr[Math.floor(r() * arr.length)],
    shuffle: (arr) => {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(r() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    },
  };
  return rng;
}

// ── 1. Comment removal (respects string / char literals) ────────────────────
export function stripComments(src: string): string {
  const out: string[] = [];
  let i = 0;
  const n = src.length;
  while (i < n) {
    const c = src[i];
    if (c === '"' || c === "'") {
      const q = c;
      let j = i + 1;
      while (j < n) {
        if (src[j] === '\\') { j += 2; continue; }
        if (src[j] === q) { j += 1; break; }
        j += 1;
      }
      out.push(src.slice(i, j));
      i = j;
    } else if (src.slice(i, i + 2) === '//') {
      let j = i + 2;
      while (j < n && src[j] !== '\n') j += 1;
      i = j;
    } else if (src.slice(i, i + 2) === '/*') {
      let j = src.indexOf('*/', i + 2);
      j = j === -1 ? n : j + 2;
      out.push(' ');
      i = j;
    } else {
      out.push(c);
      i += 1;
    }
  }
  return out.join('');
}

// ── 2. Minification (preprocessor-aware) ────────────────────────────────────
const PREPROC = /^\s*#/;

export function minify(src: string): string {
  const lines = src.split('\n');
  const outLines: string[] = [];
  let codeBuf: string[] = [];

  const flush = () => {
    if (codeBuf.length) {
      const blob = codeBuf.join(' ').replace(/\s+/g, ' ').trim();
      if (blob) outLines.push(blob);
      codeBuf = [];
    }
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (PREPROC.test(line)) {
      flush();
      outLines.push(line.replace(/\s+/g, ' ').trim());
    } else {
      codeBuf.push(line);
    }
  }
  flush();
  return outLines.join('\n') + '\n';
}

// ── 3. Keyword substitution ─────────────────────────────────────────────────
export const KEYWORDS: string[] = [
  'vector', 'string', 'double', 'float', 'unsigned', 'long', 'short',
  'bool', 'char', 'void', 'auto', 'int',
  'continue', 'return', 'switch', 'while', 'break', 'false', 'const',
  'class', 'else', 'true', 'case', 'for', 'if',
  'namespace', 'template', 'typename', 'typedef', 'struct', 'public',
  'private', 'inline', 'static', 'sizeof', 'using',
  'iostream', 'cout', 'cerr', 'endl', 'cin',
  'push_back', 'emplace_back', 'begin', 'end', 'size', 'resize',
  'pair', 'first', 'second', 'map', 'set',
  'assert', 'main', 'nullptr', 'iota',
].sort((a, b) => b.length - a.length);

const DECOY_WORDS = [
  'asm', 'register', 'volatile', 'mutable', 'explicit', 'extern',
  'goto', 'enum', 'union', 'thread_local', 'constexpr', 'decltype',
  'noexcept', 'alignas', 'alignof', 'static_assert', 'wchar_t',
];

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isIdentifier(name: string): boolean {
  return /^[A-Za-z_]\w*$/.test(name);
}

function genPool(count: number, rng: Rng): string[] {
  const names = new Set<string>();
  const families: [string, string][] = [['O', '0'], ['l', '1']];
  const minLen = 4, maxLen = 8;
  let attempts = 0;

  while (names.size < count && attempts < count * 50) {
    attempts++;
    const fam = rng.choice(families);
    const length = rng.int(minLen, maxLen);
    const chars = [fam[0]];
    for (let k = 1; k < length; k++) chars.push(rng.choice([fam[0], fam[1]]));
    const name = chars.join('');
    if (isIdentifier(name)) names.add(name);
  }
  while (names.size < count && attempts < count * 100) {
    attempts++;
    const length = rng.int(minLen, maxLen);
    const chars = ['_'];
    for (let k = 1; k < length; k++) chars.push(rng.choice(['_', '_', 'I', 'l']));
    const name = chars.join('');
    if (isIdentifier(name)) names.add(name);
  }
  return Array.from(names).slice(0, count);
}

function replaceOutsideStrings(line: string, pat: RegExp, repl: string): string {
  const result: string[] = [];
  let i = 0;
  const n = line.length;
  while (i < n) {
    const c = line[i];
    if (c === '"' || c === "'") {
      const q = c;
      let j = i + 1;
      while (j < n) {
        if (line[j] === '\\') { j += 2; continue; }
        if (line[j] === q) { j += 1; break; }
        j += 1;
      }
      result.push(line.slice(i, j));
      i = j;
    } else {
      let nextStr = n;
      for (const q of ['"', "'"]) {
        const pos = line.indexOf(q, i);
        if (pos !== -1 && pos < nextStr) nextStr = pos;
      }
      result.push(line.slice(i, nextStr).replace(pat, repl));
      i = nextStr;
    }
  }
  return result.join('');
}

function replaceKeyword(src: string, kw: string, alias: string): string {
  const pat = new RegExp('\\b' + escapeRe(kw) + '\\b', 'g');
  return src.split('\n').map((line) => {
    if (line.trimStart().startsWith('#')) return line;
    return replaceOutsideStrings(line, pat, alias);
  }).join('\n');
}

function keywordPresent(src: string, kw: string): boolean {
  return new RegExp('\\b' + escapeRe(kw) + '\\b').test(src);
}

export interface ObfuscateOptions {
  seed?: number | null;
  substituteKeywords?: boolean;
  decoys?: boolean;
}

export interface ObfuscateResult {
  output: string;
  macros: { alias: string; keyword: string; decoy: boolean }[];
}

export function obfuscate(src: string, opts: ObfuscateOptions = {}): ObfuscateResult {
  const { seed = null, substituteKeywords = true, decoys = true } = opts;
  const rng = makeRng(seed);

  let work = minify(stripComments(src));
  const macros: { alias: string; keyword: string; decoy: boolean }[] = [];
  const defineLines: string[] = [];

  if (substituteKeywords) {
    const present = KEYWORDS.filter((kw) => keywordPresent(work, kw));
    const names = rng.shuffle(genPool(present.length, rng));
    present.forEach((kw, idx) => {
      const alias = names[idx];
      if (!alias) return;
      defineLines.push(`#define ${alias} ${kw}`);
      macros.push({ alias, keyword: kw, decoy: false });
      work = replaceKeyword(work, kw, alias);
    });
  }

  const used = new Set(macros.map((m) => m.alias));
  if (decoys) {
    const count = rng.int(5, 15);
    const pool = genPool(count + 10, rng);
    let added = 0;
    for (const name of pool) {
      if (used.has(name)) continue;
      const word = rng.choice(DECOY_WORDS);
      defineLines.push(`#define ${name} ${word}`);
      macros.push({ alias: name, keyword: word, decoy: true });
      used.add(name);
      if (++added >= count) break;
    }
  }

  rng.shuffle(defineLines);

  // Split original preprocessor directives from code so includes resolve
  // BEFORE our macros ever take effect.
  const preLines: string[] = [];
  const codeLines: string[] = [];
  for (const line of work.split('\n')) {
    if (line.trimStart().startsWith('#')) preLines.push(line);
    else codeLines.push(line);
  }

  const parts = [...preLines, '', ...defineLines, '', ...codeLines];
  return { output: parts.join('\n').trim() + '\n', macros };
}

export function minifyOnly(src: string): string {
  return minify(stripComments(src));
}

// ── Metrics ──────────────────────────────────────────────────────────────────
export function metrics(original: string, output: string) {
  const inBytes = new TextEncoder().encode(original).length;
  const outBytes = new TextEncoder().encode(output).length;
  const delta = inBytes === 0 ? 0 : Math.round(((inBytes - outBytes) / inBytes) * 100);
  return {
    inBytes,
    outBytes,
    reductionPct: delta,
    inLines: original.split('\n').length,
    outLines: output.split('\n').length,
  };
}
