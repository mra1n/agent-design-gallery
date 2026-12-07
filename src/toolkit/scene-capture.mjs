import { launch } from './browser.mjs';
import { sceneTarget } from './scene-provider.mjs';

const timeout = 15_000;
const cancelled = () => new DOMException('Scene capture cancelled.', 'AbortError');

function abortable(work, signal, dispose = () => {}) {
  signal.throwIfAborted();
  return new Promise((resolve, reject) => {
    const abort = () => reject(signal.reason);
    signal.addEventListener('abort', abort, { once: true });
    Promise.resolve().then(() => { signal.throwIfAborted(); return work(); }).then(value => {
      if (signal.aborted) return dispose(value);
      resolve(value);
    }, reject).catch(() => {}).finally(() => signal.removeEventListener('abort', abort));
  });
}

function release(batch) {
  return Promise.allSettled([
    batch.session?.then(session => session.close()),
    batch.browser?.then(browser => browser.close()),
  ]);
}

export function createSceneCapture() {
  const batches = new Map(), pending = new Set();
  let closed = false;
  function capture(provider, scene, theme) {
    if (closed) throw cancelled();
    let batch = batches.get(provider);
    if (!batch) {
      batch = { controller: new AbortController(), jobs: new Map() };
      batches.set(provider, batch);
    }
    const key = scene.id + ':' + theme;
    if (batch.jobs.has(key)) return batch.jobs.get(key);
    if (pending.size >= 4) throw new Error('Scene capture is busy; refresh to try again.');
    const work = run(batch, provider, scene, theme).finally(async () => {
      batch.jobs.delete(key);
      try {
        if (!batch.jobs.size && batches.get(provider) === batch) {
          batches.delete(provider);
          batch.controller.abort(cancelled());
          await release(batch);
        }
      } finally { pending.delete(work); }
    });
    batch.jobs.set(key, work);
    pending.add(work);
    return work;
  }
  return {
    capture,
    async close() {
      closed = true;
      for (const batch of batches.values()) batch.controller.abort(cancelled());
      await Promise.allSettled(pending.keys());
    },
  };
}

async function run(batch, provider, scene, theme) {
  const signal = AbortSignal.any([batch.controller.signal, AbortSignal.timeout(timeout)]);
  let stage = 'start', context;
  try {
    if (!batch.session) {
      const startSignal = AbortSignal.any([batch.controller.signal, AbortSignal.timeout(timeout)]);
      batch.session = abortable(async () => {
        const session = await provider.start({ signal: startSignal });
        if (typeof session?.open !== 'function' || typeof session.close !== 'function') {
          if (typeof session?.close === 'function') await session.close();
          throw new Error('start() must return an open() and close() method.');
        }
        return session;
      }, startSignal, session => session.close());
    }
    const session = await abortable(() => batch.session, signal);
    stage = 'open';
    const { url, selector } = sceneTarget(await abortable(() => session.open(scene.id, { signal }), signal));
    stage = 'browser';
    batch.browser ??= abortable(launch, batch.controller.signal, browser => browser.close());
    const browser = await abortable(() => batch.browser, signal);
    context = await abortable(() => browser.newContext({
      viewport: { width: scene.width, height: scene.height }, colorScheme: theme,
      reducedMotion: 'reduce', locale: 'en-US', timezoneId: 'UTC', serviceWorkers: 'block',
    }), signal, value => value.close());
    const page = await abortable(async () => {
      await context.routeWebSocket('**/*', socket => socket.close());
      await context.route('**/*', route => new URL(route.request().url()).origin === url.origin ? route.continue() : route.abort());
      return context.newPage();
    }, signal);
    stage = 'navigate';
    const response = await abortable(() => page.goto(url.href, { waitUntil: 'load', timeout }), signal);
    if (!response?.ok() || new URL(page.url()).origin !== url.origin)
      throw new Error(response ? 'The preview returned HTTP ' + response.status() + ' or left its origin.' : 'The preview did not respond.');
    stage = 'ready';
    if (selector) await abortable(() => page.locator('css=' + selector).first().waitFor({ state: 'visible', timeout }), signal);
    await abortable(() => page.evaluate(() => document.fonts.ready.then(() => {})), signal);
    stage = 'capture';
    return await abortable(() => page.screenshot({ animations: 'disabled', timeout }), signal);
  } catch (error) {
    if (batch.controller.signal.aborted) throw batch.controller.signal.reason;
    const detail = signal.aborted || error.name === 'TimeoutError' ? 'Timed out.' : String(error.message ?? error).split('\n')[0];
    throw new Error('Scene ' + scene.id + ' (' + stage + '): ' + detail, { cause: error });
  } finally {
    await context?.close().catch(() => {});
  }
}
