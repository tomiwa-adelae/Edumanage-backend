"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.env = void 0;
const env_core_1 = require("@t3-oss/env-core");
const zod_1 = require("zod");
exports.env = (0, env_core_1.createEnv)({
    server: {
        DATABASE_URL: zod_1.z.string().url(),
        FRONTEND_URL: zod_1.z.string().url(),
        JWT_SECRET: zod_1.z.string().min(2),
        JWT_REFRESH_SECRET: zod_1.z.string().min(2),
        JWT_EXPIRES_IN: zod_1.z.string().min(1),
        ACCESS_TOKEN_COOKIE: zod_1.z.string().min(1),
        REFRESH_TOKEN_COOKIE: zod_1.z.string().min(1),
        ACCESS_TOKEN_EXP_MS: zod_1.z.string().min(1),
        REFRESH_TOKEN_EXP_MS: zod_1.z.string().min(1),
        PORT: zod_1.z.string().regex(/^\d+$/).transform(Number).default(8000),
        NODE_ENV: zod_1.z
            .enum(['development', 'test', 'production'])
            .default('development'),
        MAILJET_API_PUBLIC_KEY: zod_1.z.string().min(1),
        MAILJET_API_PRIVATE_KEY: zod_1.z.string().min(1),
        SENDER_EMAIL_ADDRESS: zod_1.z.string().min(1),
        ADMIN_EMAIL_ADDRESS: zod_1.z.string().min(1),
        SUPPORT_EMAIL_ADDRESS: zod_1.z.string().min(1),
        SUPPORT_PHONE_NUMBER: zod_1.z.string().min(1),
        CLOUDFLARE_ACCOUNT_ID: zod_1.z.string().min(1),
        CLOUDFLARE_ACCESS_KEY_ID: zod_1.z.string().min(1),
        CLOUDFLARE_SECRET_ACCESS_KEY: zod_1.z.string().min(1),
        CLOUDFLARE_BUCKET_NAME: zod_1.z.string().min(1),
        CLOUDFLARE_PUBLIC_URL: zod_1.z.string().min(1),
    },
    runtimeEnv: process.env,
});
//# sourceMappingURL=env.js.map