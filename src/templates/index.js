import { STACKS } from "../constants.js";
import { buildConfigFiles } from "./config.js";
import { buildControllerFiles } from "./controllers.js";
import { buildMiddlewareFiles } from "./middlewares.js";
import { buildModelFiles } from "./models.js";
import { buildNextjsProjectFiles } from "./nextjs.js";
import { buildReactProjectFiles } from "./react.js";
import { buildRootFiles } from "./root.js";
import { buildRouteFiles } from "./routes.js";
import { buildUtilFiles } from "./utils.js";

export function buildExpressProjectFiles(options) {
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

/**
 * Assemble all generated files for the selected stack.
 */
export function buildProjectFiles(options) {
  const stack = options.stack || STACKS.EXPRESS;

  if (stack === STACKS.NEXTJS) {
    return buildNextjsProjectFiles(options);
  }

  if (stack === STACKS.REACT) {
    return buildReactProjectFiles(options, buildExpressProjectFiles);
  }

  return buildExpressProjectFiles(options);
}
