import { buildConfigFiles } from "./config.js";
import { buildControllerFiles } from "./controllers.js";
import { buildMiddlewareFiles } from "./middlewares.js";
import { buildModelFiles } from "./models.js";
import { buildRootFiles } from "./root.js";
import { buildRouteFiles } from "./routes.js";
import { buildUtilFiles } from "./utils.js";

/**
 * Assemble all generated files for the scaffolded Express + MongoDB project.
 */
export function buildProjectFiles(options) {
  return [
    ...buildRootFiles(options),
    ...buildConfigFiles(),
    ...buildUtilFiles(),
    ...buildModelFiles(),
    ...buildMiddlewareFiles(),
    ...buildControllerFiles(),
    ...buildRouteFiles(),
    { path: "uploads/.gitkeep", content: "" },
  ];
}
