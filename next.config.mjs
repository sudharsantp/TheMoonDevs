import { PHASE_DEVELOPMENT_SERVER } from "next/constants.js";

// Production builds must not overwrite assets served by the dev server.
export default function config(phase) {
  return {
    devIndicators: false,
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
  };
}
