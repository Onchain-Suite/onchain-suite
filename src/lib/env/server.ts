import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

/**
 * Deploy-time environment guard. `next.config.ts` imports this module, so a
 * production build on Vercel fails, naming the variable, instead of shipping
 * an app that breaks at runtime because a secret was left out.
 *
 * Required only on a production deploy (`VERCEL_ENV=production`): CI, preview
 * and local builds run without the secrets. Elsewhere a value is still checked
 * for shape when it is set (a URL must be a URL).
 */
const onProductionDeploy = process.env.VERCEL_ENV === "production";

const secret = z.string().min(1);
const requiredOnDeploy = onProductionDeploy ? secret : secret.optional();

export const serverEnv = createEnv({
  server: {
    /** The server's backend API key; without it every proxied call is 401. */
    BACKEND_API_KEY: requiredOnDeploy,
    /** Payload CMS (blog, admin): it refuses to start without these. */
    PAYLOAD_SECRET: requiredOnDeploy,
    DATABASE_URI: requiredOnDeploy,
    /** Optional: falls back to the production API (see `lib/backend.ts`). */
    BACKEND_URL: z.url().optional(),
    APP_URL: z.url().optional(),
  },
  client: {
    NEXT_PUBLIC_BACKEND_URL: z.url().optional(),
    NEXT_PUBLIC_APP_URL: z.url().optional(),
    NEXT_PUBLIC_SERVER_URL: z.url().optional(),
  },
  experimental__runtimeEnv: {
    NEXT_PUBLIC_BACKEND_URL: process.env.NEXT_PUBLIC_BACKEND_URL,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_SERVER_URL: process.env.NEXT_PUBLIC_SERVER_URL,
  },
  emptyStringAsUndefined: true,
  // Names the variables, never their values.
  onValidationError: (issues) => {
    const names = issues.map((issue) => issue.path?.join(".")).join(", ");
    throw new Error(`Missing or invalid environment variables: ${names}`);
  },
});
