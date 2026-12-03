import { CliError } from '../cli-output.mjs';

export function compareFixtureUrl(adapter, fixture) {
  if (!fixture || typeof fixture !== 'object' || Array.isArray(fixture) || typeof fixture.url !== 'string' ||
      !['light', 'dark'].includes(fixture.theme) || typeof fixture.locale !== 'string' || !fixture.locale ||
      !Number.isFinite(Date.parse(fixture.clock))) {
    throw new CliError('CONFIG_INVALID', 'compare.fixture must return url, theme (light/dark), locale and a valid clock; fix adg.config.mjs');
  }
  if (fixture.timezone !== undefined) {
    try {
      if (typeof fixture.timezone !== 'string' || !fixture.timezone || /^[+-]/.test(fixture.timezone)) throw new Error();
      new Intl.DateTimeFormat('en-US', { timeZone: fixture.timezone });
    } catch { throw new CliError('CONFIG_INVALID', 'compare.fixture timezone must be a valid IANA time zone such as Asia/Shanghai; fix adg.config.mjs'); }
  }
  if (!adapter.start && !/^https?:\/\//i.test(fixture.url)) {
    throw new CliError('CONFIG_INVALID', 'Relative fixture URL needs compare.start; add it or return an absolute URL');
  }
  try {
    const url = new URL(fixture.url, `http://127.0.0.1:${adapter.port}`);
    if (['http:', 'https:'].includes(url.protocol)) return url.href;
  } catch (cause) {
    throw new CliError('CONFIG_INVALID', 'Fixture URL must be a valid HTTP or HTTPS URL; fix compare.fixture', { cause });
  }
  throw new CliError('CONFIG_INVALID', 'Fixture URL must use HTTP or HTTPS; fix compare.fixture');
}
