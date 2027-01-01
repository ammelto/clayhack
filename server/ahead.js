import { readdirSync, readFileSync } from 'node:fs';
// The page begins with something small (src/start.js), which then sends for the game. This has the browser fetch the game from the first moment on, instead of only when that asks for it.
export const ahead = () => ({
  name: 'fetch-ahead', apply: 'build',
  transformIndexHtml: { order: 'post', handler(html, { bundle, chunk }) {
    const files = new Set(), looks = new Set(), had = (f) => html.includes(f), take = (name) => { const c = bundle?.[name]; if (!c || files.has(name)) return; files.add(name); for (const f of c.viteMetadata?.importedCss || []) looks.add(f); c.imports.forEach(take); };
    for (const name of chunk?.dynamicImports || []) if (/^src\/all\.js$|\/src\/all\.js$/.test(bundle?.[name]?.facadeModuleId || '')) take(name);
    return [...[...looks].filter((f) => !had(f)).map((f) => ({ tag: 'link', attrs: { rel: 'stylesheet', crossorigin: true, href: `./${f}` }, injectTo: 'head' })), ...[...files].filter((f) => !had(f)).map((f) => ({ tag: 'link', attrs: { rel: 'modulepreload', crossorigin: true, href: `./${f}` }, injectTo: 'head' }))];
  } },
});
// What is seen first is in the page itself (the lump of clay in index.html), so that nothing has to be fetched for it.
const FIRST = 'url(./src/ui/first.webp)';
export const within = () => ({ name: 'first-picture', transformIndexHtml: { order: 'pre', handler: (html) => html.replace(FIRST, () => `url(data:image/webp;base64,${readFileSync(new URL('../src/ui/first.webp', import.meta.url)).toString('base64')})`) } });
// The sheets of the models that are made while the title is (src/ui/kneading/). The page chooses one of them before anything else runs, so it has to know where they all are.
const LIST = '[/* models */]', SHEETS = new URL('../src/ui/kneading/', import.meta.url), FROM = 'src/ui/kneading/';
export const models = () => {
  const all = readdirSync(SHEETS).filter((f) => f.endsWith('.webp')).sort(); let build = false;
  return {
    name: 'models-to-make', configResolved(c) { build = c.command === 'build'; },
    buildStart() { if (build) for (const f of all) this.emitFile({ type: 'asset', name: f, originalFileName: FROM + f, source: readFileSync(new URL(f, SHEETS)) }); },
    transformIndexHtml: { order: 'post', handler(html, { bundle } = {}) { const at = (f) => `./${bundle ? Object.values(bundle).find((b) => b.originalFileNames?.includes(FROM + f)).fileName : FROM + f}`; return html.includes(LIST) ? html.replace(LIST, () => JSON.stringify(all.map((f) => [f.slice(0, -5), at(f)]))) : html; } },
  };
};
