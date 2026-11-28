// Gera src/styles.css a partir de src/design-system/tokens.json (a fonte da verdade do design system).
// Uso: npm run tokens   (o build também roda este script antes de compilar)
import { readFileSync, writeFileSync } from 'node:fs';

const SRC = 'src/design-system/tokens.json';
const OUT = 'src/styles.css';
const THEMES = { papel: ':root', camera: '[data-theme="camera"]' };

const tokens = JSON.parse(readFileSync(SRC, 'utf8'));

// "{palette-soft}" vira var(--palette-soft); qualquer outro valor passa como está.
const css = (v) => String(v).replace(/^\{([\w-]+)\}$/, 'var(--$1)');

const blocks = Object.fromEntries(Object.values(THEMES).map((sel) => [sel, []]));
function add(name, value, comment) {
  const line = (v) => `  --${name}: ${css(v)};${comment ? ` /* ${comment} */` : ''}`;
  if (value !== null && typeof value === 'object') {
    for (const [theme, v] of Object.entries(value)) {
      if (!THEMES[theme]) throw new Error(`${name}: tema desconhecido "${theme}"`);
      blocks[THEMES[theme]].push(line(v));
    }
  } else {
    blocks[':root'].push(line(value));
  }
}

for (const t of tokens.color.tokens) add(t.name, t.value);

const type = tokens.type;
add('font-serif', type.families.serif);
add('font-sans', type.families.sans);
for (const [fam, v] of Object.entries(type.variations ?? {})) add(`font-${fam}-variation`, v);
const textClasses = [];
for (const group of type.groups) {
  for (const s of group.styles) {
    const n = s.name.replace(/^text-/, '');
    add(`font-size-${n}`, s.fontSize);
    add(`line-height-${n}`, s.lineHeight);
    add(`font-weight-${n}`, s.fontWeight);
    if (s.letterSpacing) add(`letter-spacing-${n}`, s.letterSpacing);
    const rules = [
      `font-family: var(--font-${group.family})`,
      `font-size: var(--font-size-${n})`,
      `line-height: var(--line-height-${n})`,
      `font-weight: var(--font-weight-${n})`,
    ];
    if (s.letterSpacing) rules.push(`letter-spacing: var(--letter-spacing-${n})`);
    if (type.variations?.[group.family]) rules.push(`font-variation-settings: var(--font-${group.family}-variation)`);
    // README do design system: o sobretítulo é caixa-alta via CSS (o texto fica em caixa de frase).
    if (n === 'eyebrow') rules.push('text-transform: uppercase');
    textClasses.push(`.${s.name} {\n  ${rules.join(';\n  ')};\n}`);
  }
}

for (const key of ['spacing', 'radius', 'border', 'size', 'shadow', 'opacity', 'duration', 'easing', 'zIndex']) {
  for (const t of tokens[key]?.tokens ?? []) add(t.name, t.value);
}

const durations = tokens.duration.tokens.map((t) => `    --${t.name}: 0ms;`).join('\n');

const out = `/*
 * GERADO por scripts/build-tokens.mjs a partir de src/design-system/tokens.json.
 * Não edite à mão: mude o tokens.json e rode \`npm run tokens\`.
 * Design system: ${tokens.name} (versão ${tokens.version}).
 */

${Object.entries(blocks)
  .map(([sel, lines]) => `${sel} {\n${lines.join('\n')}\n}`)
  .join('\n\n')}

/* Movimento: com prefers-reduced-motion as durações vão a zero. */
@media (prefers-reduced-motion: reduce) {
  :root {
${durations}
  }
}

${textClasses.join('\n\n')}
`;

writeFileSync(OUT, out);
console.log(`${OUT} gerado a partir de ${SRC}`);
