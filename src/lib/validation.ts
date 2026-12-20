import { z } from "zod";
export const briefSchema = z.object({
  mode: z.enum(["Film", "Music"]),
  project: z.string().max(120),
  brief: z.string().trim().min(20).max(4000),
  genre: z.string().min(1).max(80),
  tone: z.enum([
    "Cinematic",
    "Emotional",
    "Energetic",
    "Mysterious",
    "Minimal",
    "Anime-inspired",
  ]),
  language: z.enum(["English", "Tamil", "Hindi", "Japanese"]),
  audience: z.string().max(200),
});
export const kitSchema = z.object({
  titles: z.array(z.string().min(1).max(100)).length(5),
  description: z.string().min(20).max(5000),
  hashtags: z
    .array(z.string().regex(/^#[\p{L}\p{M}\p{N}_]+$/u))
    .min(8)
    .max(12),
  thumbnailHooks: z.array(z.string().min(1).max(80)).length(3),
});
