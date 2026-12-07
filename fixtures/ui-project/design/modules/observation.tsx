import { Frame } from 'adg';
import { Signal } from '../components/signal';

export function Observation({ received = false }) {
  return <section class="flex w-[420px] flex-col gap-4 rounded-panel border border-border bg-surface p-6 text-text">
    <h1 class="text-title">南岸监测站</h1>
    <p class="text-body text-text-secondary">独立合成观测内容，用于验收真实 Viewer 的画布、导航与播放。</p>
    <Signal label={received ? '已收到观测记录' : '风速稳定'} settled={received} />
    <button data-adg-id="receive" class="rounded-field bg-accent px-4 py-2 text-on-accent">
      {received ? '观测已完成' : '接收观测'}
    </button>
  </section>;
}

export default () => [
  <Frame name="ready"><Observation /></Frame>,
  <Frame name="received"><Observation received /></Frame>,
];
