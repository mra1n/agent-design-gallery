import { readFile } from 'node:fs/promises';

const labels = { added: '新增', removed: '删除', changed: '已变化', unchanged: '无变化',
  'viewport-changed': '视口变化', 'not-comparable': '无法比较', failed: '失败', selected: '选集' };
const escape = value => String(value ?? '').replace(/[&<>"']/g, character =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
const viewport = value => value ? value.width + ' × ' + value.height : '无';
const revision = value => value ? escape(value.rev ?? value.kind) + (value.sha ? ' · ' + escape(value.sha.slice(0, 12)) : '') : '未设置（选集评审）';

export async function sceneReport(data, images) {
  const tokens = await readFile(new URL('../../public/tokens.css', import.meta.url), 'utf8');
  const image = (source, label) => `<figure><figcaption>${label}</figcaption>${source
    ? `<img src="${escape(images.get(source))}" alt="${label}" loading="lazy">` : '<p>无可用截图</p>'}</figure>`;
  const rows = data.comparisons.map(row => `<article><h2>${escape(row.title)} <small>${escape(row.id)}</small></h2>
    <p>${row.theme === 'dark' ? '深色主题' : '浅色主题'} · ${labels[row.status]} · 变更前 ${viewport(row.beforeSize)} → 变更后 ${viewport(row.afterSize)}
    ${row.pixels ? ' · 变化像素 ' + row.pixels.differentPixels + ' / ' + row.pixels.areaPixels : ''}</p>
    <p>分类：${escape(row.classification?.before?.layer ?? '无')} / ${escape(row.classification?.before?.board ?? '')} → ${escape(row.classification?.after?.layer ?? '无')} / ${escape(row.classification?.after?.board ?? '')}</p>
    <div class="images">${image(row.images.before, '变更前（Before）')}${image(row.images.after, '变更后（After）')}${image(row.images.difference, '像素差异')}</div>
    ${row.reason ? `<p>${escape(row.reason)}</p>` : ''}</article>`).join('');
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'">
    <title>场景评审 · ${escape(data.projectName)}</title><style>${tokens}
    *{box-sizing:border-box}body{margin:0;padding:32px;background:var(--canvas);color:var(--text);font:var(--text-body)/1.6 var(--font-ui)}
    main{max-width:1440px;margin:auto}header,article{margin-bottom:24px}h1{font-size:24px}h2{font-size:var(--text-title)}
    small{color:var(--text-secondary);font-size:var(--text-meta)}article{padding:20px;background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-panel)}
    .images{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}figure{margin:0;min-width:0}figcaption{margin-bottom:8px}
    img{display:block;width:100%;height:auto;background:var(--review-well);border:1px solid var(--border)}
    pre{white-space:pre-wrap;overflow-wrap:anywhere;padding:16px;background:var(--surface-sunken);font-family:var(--font-mono)}
    @media(max-width:700px){body{padding:16px}.images{grid-template-columns:1fr}}
    </style></head><body><main><header><h1>场景评审 · ${escape(data.projectName)}</h1>
    <p>${data.complete ? '评审完整' : '评审不完整：以下结果不足以证明所有场景的变化'} · ${escape(data.generatedAt)}</p>
    <p>基准：${revision(data.base)}<br>当前：${revision(data.current)}</p>
    <p>${Object.entries(data.counts).map(([status, count]) => labels[status] + ' ' + count).join(' · ')}</p>
    <p>差异图标出解码后发生变化的像素；视口不同时使用两侧最大宽高比较，缺少区域计入差异。截图已内嵌，可离线查看。</p></header>
    ${rows || '<p>没有可展示的场景。</p>'}
    ${data.failures.length ? `<section><h2>错误详情</h2><pre>${escape(JSON.stringify(data.failures, null, 2))}</pre></section>` : ''}
    </main></body></html>`;
}
