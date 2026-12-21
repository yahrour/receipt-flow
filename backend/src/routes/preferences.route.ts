import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import {
  getPreferencesController,
  updatePreferencesController,
} from "../controllers/preferences.controller.js";

export const preferencesRouter = Router();

preferencesRouter.patch("/", authMiddleware, updatePreferencesController);
preferencesRouter.get("/", authMiddleware, getPreferencesController);
