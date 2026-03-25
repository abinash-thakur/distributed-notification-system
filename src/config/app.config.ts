export default () => ({
    port: Number(process.env.PORT ?? 3000),
    jwtSecret: process.env.JWT_SECRET ?? 'change-me',
    database: {
        host: process.env.DB_HOST ?? 'localhost',
        port: Number(process.env.DB_PORT ?? 5432),
        username: process.env.DB_USERNAME ?? 'postgres',
        password: process.env.DB_PASSWORD ?? 'postgres',
        name: process.env.DB_NAME ?? 'notifications',
    },
    redis: {
        host: process.env.REDIS_HOST ?? 'localhost',
        port: Number(process.env.REDIS_PORT ?? 6379),
        password: process.env.REDIS_PASSWORD || undefined,
    },
    queue: {
        prefix: process.env.QUEUE_PREFIX ?? 'notification-system',
        // Default: 100 jobs per 60s; overridable via env vars
        max: Number(process.env.QUEUE_RATE_LIMIT_MAX ?? 100),
        duration: Number(process.env.QUEUE_RATE_LIMIT_DURATION ?? 60_000),
    },
});
