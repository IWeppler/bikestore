import { loadEnv, defineConfig } from "@medusajs/framework/utils";

loadEnv(process.env.NODE_ENV || "development", process.cwd());

module.exports = defineConfig({
  // `projectConfig` contiene la configuración del núcleo del backend.
  projectConfig: {
    databaseUrl: process.env.DATABASE_URL,
    http: {
      storeCors: process.env.STORE_CORS!,
      adminCors: process.env.ADMIN_CORS!,
      authCors: process.env.AUTH_CORS!,
      jwtSecret: process.env.JWT_SECRET || "supersecret",
      cookieSecret: process.env.COOKIE_SECRET || "supersecret",
    },
  },

  admin: {},

  plugins: [
    {
      resolve: `@medusajs/admin`,
      /** @type {import('@medusajs/admin').PluginOptions} */
      options: {
        // Esta opción es clave para el desarrollo, ya que reconstruye
        // el admin automáticamente cuando hacés cambios en `src/admin`.
        autoRebuild: true, 
      },
    },
    // Tu plugin de Mercado Pago sigue aquí
    {
      resolve: `@nicogorga/medusa-payment-mercadopago`,
      options: {
        access_token: process.env.MERCADOPAGO_ACCESS_TOKEN,
        public_key: process.env.MERCADOPAGO_PUBLIC_KEY,
        webhook_secret: process.env.MERCADOPAGO_WEBHOOK_SECRET,
        statement_descriptor: "BIKESTORE",
        sandbox: process.env.NODE_ENV === "development",
        country: "AR",
        success_url: `${process.env.STORE_URL}/order/confirmed/{cart_id}`,
        decline_url: `${process.env.STORE_URL}/order/declined`,
        pending_url: `${process.env.STORE_URL}/order/pending`,
        webhook_url: `${process.env.MEDUSA_BACKEND_URL}/mercadopago/hooks`,
      },
    },
  ],
});
