// // src/env.ts
// import { createEnv } from '@t3-oss/env-core';
// import { z } from 'zod';

// export const env = createEnv({
//   server: {
//     DATABASE_URL: z.string().url(),
//     FRONTEND_URL: z.string().url(),
//     JWT_SECRET: z.string().min(2),
//     JWT_REFRESH_SECRET: z.string().min(2),
//     JWT_EXPIRES_IN: z.string().min(1),
//     ACCESS_TOKEN_COOKIE: z.string().min(1),
//     REFRESH_TOKEN_COOKIE: z.string().min(1),
//     ACCESS_TOKEN_EXP_MS: z.string().min(1),
//     REFRESH_TOKEN_EXP_MS: z.string().min(1),
//     PORT: z.string().regex(/^\d+$/).transform(Number).default(8000),
//     NODE_ENV: z
//       .enum(['development', 'test', 'production'])
//       .default('development'),
//     MAILJET_API_PUBLIC_KEY: z.string().min(1),
//     MAILJET_API_PRIVATE_KEY: z.string().min(1),
//     SENDER_EMAIL_ADDRESS: z.string().min(1),
//     ADMIN_EMAIL_ADDRESS: z.string().min(1),
//     SUPPORT_EMAIL_ADDRESS: z.string().min(1),
//     SUPPORT_PHONE_NUMBER: z.string().min(1),
//     CLOUDFLARE_ACCOUNT_ID: z.string().min(1),
//     CLOUDFLARE_ACCESS_KEY_ID: z.string().min(1),
//     CLOUDFLARE_SECRET_ACCESS_KEY: z.string().min(1),
//     CLOUDFLARE_BUCKET_NAME: z.string().min(1),
//     CLOUDFLARE_PUBLIC_URL: z.string().min(1),
//   },
//   runtimeEnv: process.env,
// });
