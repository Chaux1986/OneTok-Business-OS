import "dotenv/config";

import {
  createApp,
} from "./bootstrap/app.js";

import {
  env,
} from "./config/env.js";

import {
  container,
} from "./container/index.js";

import {
  RenewalScheduler,
} from "./modules/subscriptions/services/renewal-scheduler.service.js";


async function start() {

  const app =
    await createApp();


  await app.listen({

    port: env.PORT,

    host: "0.0.0.0",

  });


  const renewalScheduler =
    new RenewalScheduler({
      engine: container.services.billingEngine,
      intervalMs: env.BILLING_RENEWAL_INTERVAL_MS,
      enabled: env.BILLING_RENEWAL_ENABLED,
    });

  renewalScheduler.start();

  void renewalScheduler.runNow();


  app.log.info(
    `API running on port ${env.PORT}`,
  );


  const shutdown = () => {
    renewalScheduler.stop();
    app
      .close()
      .then(() => process.exit(0))
      .catch(() => process.exit(1));
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

}


start()
.catch(
  (error) => {

    console.error(
      error,
    );

    process.exit(1);

  },
);
