process.env.NODE_ENV = "test";
process.env.PORT = "4000";
process.env.DATABASE_URL = "postgresql://postgres:postgres@localhost:5432/tradeai?schema=public";
process.env.JWT_SECRET = "test-secret-with-at-least-thirty-two-characters";
process.env.JWT_EXPIRES_IN = "1h";
process.env.CORS_ORIGIN = "http://localhost:5173,http://localhost:8080";
process.env.ADMIN_SEED_EMAIL = "admin@tradeai.dev";
process.env.ADMIN_SEED_PASSWORD = "Admin@12345";
