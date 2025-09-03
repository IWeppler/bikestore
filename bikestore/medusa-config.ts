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
    resolve: `@minskylab/medusa-payment-mercadopago`,
    options: {
      access_token: process.env.MERCADOPAGO_ACCESS_TOKEN,
      public_key: process.env.MERCADOPAGO_PUBLIC_KEY,
      webhook_secret: process.env.MERCADOPAGO_WEBHOOK_SECRET,
      // Opcional: define un título para el método de pago
      payment_title: "Tarjeta de Crédito/Débito", 
      // Opcional: nombre que aparecerá en el resumen de la tarjeta del cliente
      statement_descriptor: "BIKESTORE"
    },
  },
],
});
