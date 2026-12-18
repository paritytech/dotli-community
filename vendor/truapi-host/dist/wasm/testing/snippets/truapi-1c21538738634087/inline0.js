
let module;
export async function read() {
  const url = new URL("../../truapi_verifiable_bg.wasm", import.meta.url);
  if (url.protocol === "file:") {
    // Node's fetch rejects file: URLs. The specifier is a variable so browser
    // bundlers never try to resolve a Node builtin.
    const fsModule = "node:fs/promises";
    const { readFile } = await import(/* @vite-ignore */ /* webpackIgnore: true */ fsModule);
    return new Uint8Array(await readFile(url));
  }
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status} ${response.statusText}`);
  return new Uint8Array(await response.arrayBuffer());
}
export async function start(wasm) {
  const glue = await import(/* @vite-ignore */ new URL("../../truapi_verifiable.js", import.meta.url).href);
  await glue.default({ module_or_path: wasm });
  module = glue;
}
export const member = (...args) => module.member(...args);
export const sign = (...args) => module.sign(...args);
export const alias = (...args) => module.alias(...args);
export const prove = (...args) => module.prove(...args);
export const prove_multi_context = (...args) => module.prove_multi_context(...args);
