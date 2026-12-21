import { app } from "./app.js";
import { env } from "./config/env.js";

app.listen(env.APP_PORT, env.APP_HOST, () => {
  console.log(`Server running on port ${env.APP_PORT} in ${env.NODE_ENV} mode`);
});
