export function buildRouteFiles() {
  const healthRoutesContent = `import { Router } from "express";
import { healthCheck } from "../controllers/health.controller.js";

const router = Router();

router.get("/", healthCheck);

export default router;
`;

  const authRoutesContent = `import { Router } from "express";
import {
  getCurrentUser,
  loginUser,
  logoutUser,
  registerUser,
} from "../controllers/auth.controller.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { upload } from "../middlewares/multer.middleware.js";

const router = Router();

router.post("/register", upload.single("avatar"), registerUser);
router.post("/login", loginUser);
router.post("/logout", verifyJWT, logoutUser);
router.get("/me", verifyJWT, getCurrentUser);

export default router;
`;

  return [
    { path: "routes/health.routes.js", content: healthRoutesContent },
    { path: "routes/auth.routes.js", content: authRoutesContent },
  ];
}
