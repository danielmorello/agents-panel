import { createApp, loadAppConfig } from './server';

const config = loadAppConfig();
const app = createApp(config);

app.listen(config.port, () => {
  // eslint-disable-next-line no-console
  console.log(`[agents-panel] listening on ${config.port}`);
});
