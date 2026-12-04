import express from "express";
import { optionalAuth } from "../middleware/auth.js";
import { globalSearch } from "../controllers/search.controller.js";

const router = express.Router();

router.get("/", optionalAuth, globalSearch);

export default router;
