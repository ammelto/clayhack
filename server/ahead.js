// The page begins with something small (src/start.js), which then sends for the game. This has the browser fetch the game from the first moment on, instead of only when that asks for it.
export const ahead = () => ({
  name: 'fetch-ahead', apply: 'build',
  transformIndexHtml: { order: 'post', handler(html, { bundle, chunk }) {
    const files = new Set(), looks = new Set(), had = (f) => html.includes(f), take = (name) => { const c = bundle?.[name]; if (!c || files.has(name)) return; files.add(name); for (const f of c.viteMetadata?.importedCss || []) looks.add(f); c.imports.forEach(take); };
    for (const name of chunk?.dynamicImports || []) if (/^src\/all\.js$|\/src\/all\.js$/.test(bundle?.[name]?.facadeModuleId || '')) take(name);
    return [...[...looks].filter((f) => !had(f)).map((f) => ({ tag: 'link', attrs: { rel: 'stylesheet', crossorigin: true, href: `./${f}` }, injectTo: 'head' })), ...[...files].filter((f) => !had(f)).map((f) => ({ tag: 'link', attrs: { rel: 'modulepreload', crossorigin: true, href: `./${f}` }, injectTo: 'head' }))];
  } },
});
