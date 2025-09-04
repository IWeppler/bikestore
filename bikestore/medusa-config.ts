import { loadEnv, defineConfig } from "@medusajs/framework/utils";

loadEnv(process.env.NODE_ENV || "development", process.cwd());

module.exports = defineConfig({
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL,
    http: {
      storeCors: process.env.STORE_CORS!,
      adminCors: process.env.ADMIN_CORS!,
      authCors: process.env.AUTH_CORS!,
      jwtSecret: process.env.JWT_SECRET || "supersecret",
      cookieSecret: process.env.COOKIE_SECRET || "supersecret",
    }
  },
    plugins: [
  {
    resolve: `@nicogorga/medusa-payment-mercadopago`,
    options: {
      access_token: process.env.MERCADOPAGO_ACCESS_TOKEN,
      public_key: process.env.MERCADOPAGO_PUBLIC_KEY,
      webhook_secret: process.env.MERCADOPAGO_WEBHOOK_SECRET,
      statement_descriptor: "BIKESTORE", 
        sandbox: process.env.NODE_ENV === "development", 
    },
  },
],
});
