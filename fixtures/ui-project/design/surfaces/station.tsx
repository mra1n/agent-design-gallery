import { Frame } from 'adg';
import { Observation } from '../modules/observation';

export default () => <Frame name="overview" width={720} height={480}>
  <main class="flex h-[480px] w-[720px] items-center justify-center bg-canvas">
    <Observation />
  </main>
</Frame>;
