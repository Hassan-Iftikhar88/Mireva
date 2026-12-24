import { z } from 'zod';

const schema = z.object({
  PORT: z.coerce.number().int().positive().default(4000),
  MONGODB_URI: z.url({ protocol: /^mongodb(\+srv)?$/ }),
  REDIS_URL: z.url({ protocol: /^rediss?$/ }),
  JWT_SECRET: z.string().min(32, 'must be at least 32 characters'),
    GEMINI_API_KEY: z.string().min(20, 'looks too short'),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  // Show which setting is wrong, never its value.
  const problems = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`);
  throw new Error(`Invalid environment variables:\n${problems.join('\n')}`);
}

export const env = parsed.data;