import { build } from 'esbuild';
import { mkdirSync, readFileSync, readdirSync, renameSync, rmSync, existsSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash, randomUUID } from 'node:crypto';
import { isMainThread, threadId } from 'node:worker_threads';

// Allowed kit packages are bundled into a split ESM vendor build instead of
// into every source bundle. Each source bundle reads them through
// `globalThis[VENDOR_GLOBAL](generation, specifier)` shims, so package exports
// need no static linking and every package keeps the kit boundary rewrites
// applied by the source bundler. Package modules are therefore evaluated once
// per thread and generation, like React itself. Build output is shared by the
// threads of one process through a content-addressed directory.

export const VENDOR_GLOBAL = '__adgKitVendor';
export const VENDOR_GENERATION_TOKEN = '__ADG_KIT_VENDOR_GENERATION__';

const vendorRoot = path.join(tmpdir(), 'adg-kit-vendor');
const processDirectory = path.join(vendorRoot, String(process.pid));
const vendors = new Map();
const generations = new Map();
let nextGeneration = 0, prepared = false;

globalThis[VENDOR_GLOBAL] ??= (generation, specifier) => {
  const modules = generations.get(generation);
  if (!modules?.has(specifier)) throw Error(`Kit package ${specifier} is not loaded for vendor generation ${generation}`);
  return modules.get(specifier);
};

/** Remove the vendor builds created by this process. */
export function removeProcessVendors() {
  rmSync(processDirectory, { recursive: true, force: true });
}
// Worker threads end before the process; the main thread owns cleanup.
if (isMainThread) process.once('exit', removeProcessVendors);

const alive = pid => {
  try { process.kill(pid, 0); return true; }
  catch (error) { return error.code === 'EPERM'; }
};

function prepare() {
  if (prepared) return;
  prepared = true;
  let entries = [];
  try { entries = readdirSync(vendorRoot); } catch {}
  for (const name of entries) {
    const pid = Number(name);
    if (Number.isInteger(pid) && pid !== process.pid && !alive(pid)) rmSync(path.join(vendorRoot, name), { recursive: true, force: true });
  }
}

export class VendorUnavailable extends Error {}

async function buildVendor(list, { plugin, resolveDir, key }) {
  const directory = path.join(processDirectory, createHash('sha256').update(JSON.stringify([key, list])).digest('hex').slice(0, 24));
  const manifest = path.join(directory, 'manifest.json');
  if (existsSync(manifest)) return { directory, ...JSON.parse(readFileSync(manifest, 'utf8')) };
  const staging = `${directory}.${threadId}.${randomUUID()}`;
  mkdirSync(staging, { recursive: true });
  try {
    const result = await build({
      entryPoints: list.map((specifier, index) => ({ in: `adg-vendor-entry:${specifier}`, out: `entry-${index}` })),
      bundle: true, splitting: true, format: 'esm', platform: 'node', outdir: staging,
      outExtension: { '.js': '.mjs' }, write: true, metafile: true, logLevel: 'silent',
      plugins: [{
        name: 'adg-kit-vendor-entry',
        setup(api) {
          api.onResolve({ filter: /^adg-vendor-entry:/ }, args => ({ path: args.path.slice('adg-vendor-entry:'.length), namespace: 'adg-vendor-entry' }));
          api.onLoad({ filter: /.*/, namespace: 'adg-vendor-entry' }, args => ({
            contents: `import * as m from ${JSON.stringify(args.path)};\nexport default m;\n`, loader: 'js', resolveDir,
          }));
        },
      }, plugin],
    });
    // Record each entry's chunk closure by file name for the observation hint.
    const outputs = Object.fromEntries(Object.entries(result.metafile.outputs).map(([file, output]) => [path.basename(file),
      output.imports.filter(item => !item.external).map(item => path.basename(item.path))]));
    const data = { list, outputs };
    writeFileSyncAtomic(path.join(staging, 'manifest.json'), JSON.stringify(data));
    try { renameSync(staging, directory); }
    catch (error) {
      // Another thread published the same build first.
      if (!existsSync(manifest)) throw error;
      rmSync(staging, { recursive: true, force: true });
    }
    return { directory, ...JSON.parse(readFileSync(manifest, 'utf8')) };
  } catch (error) {
    rmSync(staging, { recursive: true, force: true });
    throw error;
  }
}

function writeFileSyncAtomic(file, text) {
  const temporary = `${file}.${randomUUID()}.tmp`;
  writeFileSync(temporary, text);
  renameSync(temporary, file);
}

/**
 * Load the vendor generation covering `specifiers` for one project and return
 * its id. `seed` lists further specifiers the project imports, so the first
 * generation usually covers every source. `plugin` rewrites React imports
 * inside packages exactly as the source bundler does.
 */
export async function loadVendor(key, specifiers, { plugin, resolveDir, dynamic, seed = () => [] }) {
  let vendor = vendors.get(key);
  if (!vendor) vendors.set(key, vendor = { specifiers: new Set(), generation: null, failed: new Set(), seeded: false, pending: Promise.resolve() });
  const run = vendor.pending.then(async () => {
    if (vendor.generation !== null && specifiers.every(specifier => vendor.specifiers.has(specifier))) return;
    if (specifiers.some(specifier => vendor.failed.has(specifier))) throw new VendorUnavailable('A kit package could not be added to the vendor build.');
    prepare();
    const required = [...new Set([...vendor.specifiers, ...specifiers])].sort();
    let built;
    if (!vendor.seeded) {
      vendor.seeded = true;
      const seeded = [...new Set([...required, ...seed()])].sort();
      // A seed that cannot be bundled (types-only or non-JS entry) must not block required packages.
      if (seeded.length > required.length) built = await buildVendor(seeded, { plugin, resolveDir, key }).catch(() => null);
    }
    try { built ??= await buildVendor(required, { plugin, resolveDir, key }); }
    catch (error) {
      // Avoid rebuilding the same failing union for every later source.
      for (const specifier of specifiers) if (!vendor.specifiers.has(specifier)) vendor.failed.add(specifier);
      throw new VendorUnavailable(error.message, { cause: error });
    }
    const generation = `${threadId}:${++nextGeneration}`;
    const closure = (file, seen = new Set()) => {
      if (seen.has(file)) return seen;
      seen.add(file);
      for (const item of built.outputs[file] ?? []) closure(item, seen);
      return seen;
    };
    const texts = new Map(), modules = new Map(), dynamicSpecifiers = new Set();
    const read = file => { if (!texts.has(file)) texts.set(file, dynamic(readFileSync(path.join(built.directory, file), 'utf8'))); return texts.get(file); };
    for (const [index, specifier] of built.list.entries()) {
      const entry = `entry-${index}.mjs`;
      const namespace = (await import(pathToFileURL(path.join(built.directory, entry)).href)).default;
      // Keep ESM semantics for default imports: `default` is the package's own default export.
      modules.set(specifier, Object.assign(Object.create(null), namespace, { __esModule: true }));
      if ([...closure(entry)].some(read)) dynamicSpecifiers.add(specifier);
    }
    generations.set(generation, modules);
    vendor.specifiers = new Set(built.list);
    vendor.generation = generation;
    vendor.dynamic = dynamicSpecifiers;
  });
  vendor.pending = run.catch(() => {});
  await run;
  return { generation: vendor.generation, dynamic: specifiers.some(specifier => vendor.dynamic.has(specifier)) };
}
