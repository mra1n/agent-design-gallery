import { Frame } from 'adg';
import { homeFrames } from '../fixtures/hub';
import { HubBar, HubHeading, HubThemeControl, LiveInstances, ProjectList } from '../modules/hub-home';

export default () =>
  homeFrames.map(({ name, narrow, width, height }) => (
    <Frame
      name={name}
      width={width}
      height={height}
      fixture={`hub-home-${name}`}
      capture={{ page: true, viewport: `${width}x${height}` }}
    >
      <div class="flex flex-col gap-8 bg-canvas p-3" style={{ width, height }}>
        <div class="flex w-full items-center justify-between gap-3">
          <HubBar />
          <HubThemeControl />
        </div>
        <main class={`mx-auto flex w-full flex-col gap-8 ${narrow ? '' : 'max-w-[1080px] pt-6'}`}>
          <section class="flex flex-col gap-4">
            <HubHeading />
            <ProjectList narrow={narrow} />
          </section>
          <LiveInstances narrow={narrow} />
        </main>
      </div>
    </Frame>
  ));
