import "dotenv/config";

import {
  createApp,
} from "./bootstrap/app.js";

import {
  env,
} from "./config/env.js";


async function start() {

  const app =
    await createApp();


  await app.listen({

    port: env.PORT,

    host: "0.0.0.0",

  });


  app.log.info(
    `API running on port ${env.PORT}`,
  );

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
