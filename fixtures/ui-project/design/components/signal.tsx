import { Frame } from 'adg';

// 独立的环境监测样例；不描摹 ADG 的控件或页面。
export function Signal({ label = '风速稳定', settled = false }) {
  return <div class="flex items-center gap-3 rounded-panel border border-border bg-surface p-4 text-text">
    <span class={settled ? 'h-4 w-4 rounded-full bg-accent' : 'h-4 w-4 rounded-full bg-text-tertiary'} />
    <span>{label}</span>
  </div>;
}

export default () => [
  <Frame name="quiet"><Signal /></Frame>,
  <Frame name="received"><Signal label="已收到观测记录" settled /></Frame>,
];
