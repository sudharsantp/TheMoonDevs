import type { z } from "zod";
import type { briefSchema, kitSchema } from "./validation";
export type Brief = z.infer<typeof briefSchema>;
export type Kit = z.infer<typeof kitSchema>;
export type Entry = { id: string; date: string; brief: Brief; kit: Kit };
