// ─── Brand & Media Constants ─────────────────────────────────────────────────

export const BRAND = {
  name: 'CipherForge',
  tagline: 'Minify and obfuscate C++ — right in your browser.',
  description:
    'A fast, private C++ obfuscator and minifier. Strip comments, crush whitespace, and rewrite keywords into cryptic #define macros. Everything runs client-side — your source never leaves the page.',
  repo: 'https://github.com/shahriar-ahmed-seam/cipherforge',
} as const;

// Unsplash CDN hotlink (license-compliant) — attribution in the footer.
export const HERO_IMAGE =
  'https://images.unsplash.com/photo-1639322537228-f710d846310a?q=80&w=2400&auto=format&fit=crop';

export const HERO_CREDIT = {
  author: 'Shubham Dhage',
  href: 'https://unsplash.com/@theshubhamdhage?utm_source=cipherforge&utm_medium=referral',
  platform: 'Unsplash',
  platformHref: 'https://unsplash.com/?utm_source=cipherforge&utm_medium=referral',
} as const;
