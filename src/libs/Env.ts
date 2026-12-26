import { createEnv } from "@t3-oss/env-nextjs"

import * as z from "zod"

export const Env = createEnv({
  server: {
    INDEXNOW_KEY: z.string().min(8).max(128).optional(),
  },

  client: {
    NEXT_PUBLIC_APP_URL: z.url().optional(),
    NEXT_PUBLIC_SITE_URL: z.url().optional(),
    NEXT_PUBLIC_GA_MEASUREMENT_ID: z
      .string()
      .regex(/^G-[A-Z0-9]+$/u)
      .optional(),
    NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION: z.string().min(1).optional(),
    NEXT_PUBLIC_BING_SITE_VERIFICATION: z.string().min(1).optional(),
    NEXT_PUBLIC_PVUV_SITE_ID: z.string().trim().min(1).optional(),
    NEXT_PUBLIC_PVUV_API_URL: z.url().optional(),
    NEXT_PUBLIC_POSTHOG_KEY: z.string().trim().min(1).optional(),
    NEXT_PUBLIC_POSTHOG_HOST: z.url().optional(),
  },

  shared: {
    NODE_ENV: z.enum(["test", "development", "production"]).optional(),
  },

  // You need to destructure all the keys manually

  runtimeEnv: {
    INDEXNOW_KEY: process.env.INDEXNOW_KEY,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    NEXT_PUBLIC_GA_MEASUREMENT_ID: process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID,
    NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION:
      process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
    NEXT_PUBLIC_BING_SITE_VERIFICATION:
      process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION,
    NEXT_PUBLIC_PVUV_SITE_ID: process.env.NEXT_PUBLIC_PVUV_SITE_ID,
    NEXT_PUBLIC_PVUV_API_URL: process.env.NEXT_PUBLIC_PVUV_API_URL,
    NEXT_PUBLIC_POSTHOG_KEY: process.env.NEXT_PUBLIC_POSTHOG_KEY,
    NEXT_PUBLIC_POSTHOG_HOST: process.env.NEXT_PUBLIC_POSTHOG_HOST,
    NODE_ENV: process.env.NODE_ENV,
  },
})
