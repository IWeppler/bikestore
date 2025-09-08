import { CreateInventoryLevelInput, ExecArgs } from "@medusajs/framework/types";
import {
  ContainerRegistrationKeys,
  Modules,
  ProductStatus,
} from "@medusajs/framework/utils";
import {
  createApiKeysWorkflow,
  createInventoryLevelsWorkflow,
  createProductCategoriesWorkflow,
  createProductsWorkflow,
  createRegionsWorkflow,
  createSalesChannelsWorkflow,
  createShippingOptionsWorkflow,
  createShippingProfilesWorkflow,
  createStockLocationsWorkflow,
  createTaxRegionsWorkflow,
  linkSalesChannelsToApiKeyWorkflow,
  linkSalesChannelsToStockLocationWorkflow,
  updateStoresWorkflow,
} from "@medusajs/medusa/core-flows";

export default async function seedDemoData({ container }: ExecArgs) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER);
  const link = container.resolve(ContainerRegistrationKeys.LINK);
  const query = container.resolve(ContainerRegistrationKeys.QUERY);
  // const fulfillmentModuleService = container.resolve(Modules.FULFILLMENT);
  const salesChannelModuleService = container.resolve(Modules.SALES_CHANNEL);
  const storeModuleService = container.resolve(Modules.STORE);

  // --- 1. CONFIGURACIÓN DE PAÍSES Y MONEDAS ---
  const europeanCountries = ["gb", "de", "dk", "se", "fr", "es", "it"]
  const northAmericanCountries = ["us", "ca"]
  // Ampliamos a otros países de LATAM para el ejemplo
  const latamCountries = ["ar", "br", "cl", "co", "mx", "pe"]

  logger.info("Configurando la tienda y monedas...")
  const [store] = await container.resolve(Modules.STORE).listStores()

  await updateStoresWorkflow(container).run({
    input: {
      selector: { id: store.id },
      update: {
        supported_currencies: [
          { currency_code: "ars", is_default: true },
          { currency_code: "eur", is_default: false },
          { currency_code: "usd", is_default: false },
        ],
      },
    },
  })
  logger.info("Monedas ARS, EUR, y USD configuradas.")

  // --- 2. CREACIÓN DE CANALES DE VENTA ---
  logger.info("Creando canales de venta...")
  const { result: salesChannelsResult } = await createSalesChannelsWorkflow(
    container
  ).run({
    input: {
      salesChannelsData: [
        { name: "Latinoamérica" },
        { name: "Norteamérica" },
        { name: "Europa" },
      ],
    },
  })
  const [
    latamSalesChannel,
    northAmericaSalesChannel,
    europeSalesChannel,
  ] = salesChannelsResult
  logger.info("Canales de venta creados.")

  // --- 3. CREACIÓN DE REGIONES ---
  logger.info("Creando regiones...")
  await createRegionsWorkflow(container).run({
    input: {
      regions: [
        {
          name: "Latinoamérica",
          currency_code: "ars",
          countries: latamCountries,
          payment_providers: ["manual_manual"], // Reemplazar con "mercadopago"
        },
        {
          name: "Norteamérica",
          currency_code: "usd",
          countries: northAmericanCountries,
          payment_providers: ["manual_manual"], // Reemplazar con "stripe"
        },
        {
          name: "Europa",
          currency_code: "eur",
          countries: europeanCountries,
          payment_providers: ["manual_manual"], // Reemplazar con "stripe"
        },
      ],
    },
  })
  logger.info("Regiones creadas.")

// --- 4. CREACIÓN DE UBICACIONES DE STOCK ---
  logger.info("Creando ubicaciones de stock...")
  const { result: stockLocationsResult } =
    await createStockLocationsWorkflow(container).run({
      input: {
        locations: [
          {
            name: "Depósito Principal (Argentina)",
            address: {
              city: "Tostado",
              country_code: "ar",
              province: "Santa Fe",
              postal_code: "3060",
              address_1: "Calle Falsa 123",
            },
          },
        ],
      },
    })
  const [argentinaStockLocation] = stockLocationsResult

  // --- 5. ASOCIAR CANALES DE VENTA A UBICACIONES DE STOCK ---
  await linkSalesChannelsToStockLocationWorkflow(container).run({
    input: {
      id: argentinaStockLocation.id,
      add: [
        latamSalesChannel.id,
        northAmericaSalesChannel.id,
        europeSalesChannel.id,
      ],
    },
  })
  logger.info("Canales de venta asociados al stock.")

  // --- 6. CREACIÓN DE PERFILES Y OPCIONES DE ENVÍO ---
  logger.info("Creando perfiles y opciones de envío...")
  const fulfillmentModuleService = container.resolve(Modules.FULFILLMENT)

  const { result: shippingProfileResult } =
    await createShippingProfilesWorkflow(container).run({
      input: { data: [{ name: "Productos Físicos", type: "default" }] },
    })
  const [shippingProfile] = shippingProfileResult

  const [fulfillmentSetArgentina] =
    await fulfillmentModuleService.createFulfillmentSets([
      {
        name: "Envío Nacional (LATAM)",
        type: "shipping",
        service_zones: [
          {
            name: "Latinoamérica",
            geo_zones: latamCountries.map((c) => ({
              type: "country",
              country_code: c,
              name: c.toUpperCase(), 
            })),
          },
        ],
      },
    ])

  await createShippingOptionsWorkflow(container).run({
    input: [
      {
        name: "Envío Estándar",
        price_type: "flat",
        service_zone_id: fulfillmentSetArgentina.service_zones[0].id,
        shipping_profile_id: shippingProfile.id,
        provider_id: "manual_manual",
        type: {
          label: "Estándar",
          description: "Entrega en 3-5 días hábiles.",
          code: "standard-ar",
        },
        prices: [{ currency_code: "ars", amount: 150000 }], // $1,500 ARS
        rules: [],
      },
    ],
  })

const [fulfillmentSetInternational] =
    await fulfillmentModuleService.createFulfillmentSets([
      {
        name: "Envío Internacional",
        type: "shipping",
        service_zones: [
          {
            name: "Internacional",
            geo_zones: [
              ...europeanCountries.map((c) => ({
                type: "country" as const,
                country_code: c,
              })),
              ...northAmericanCountries.map((c) => ({
                type: "country" as const,
                country_code: c,
              })),
            ],
          },
        ],
      },
    ])

  await createShippingOptionsWorkflow(container).run({
    input: [
      {
        name: "Standard International",
        price_type: "flat",
        service_zone_id: fulfillmentSetInternational.service_zones[0].id,
        shipping_profile_id: shippingProfile.id,
        provider_id: "manual_manual",
        type: {
          label: "Standard",
          description: "5-10 business days.",
          code: "standard-intl",
        },
        prices: [
          { currency_code: "usd", amount: 2000 }, // $20.00 USD
          { currency_code: "eur", amount: 1800 }, // €18.00 EUR
        ],
        rules: [],
      },
    ],
  })
  logger.info("Opciones de envío creadas exitosamente.")

// --- 7. CREACIÓN DE CLAVE DE API PUBLICABLE ---
  logger.info("Seeding publishable API key data...")
  const { result: pubKeyResult } = await createApiKeysWorkflow(container).run({
    input: {
      api_keys: [{ title: "Storefront", type: "publishable", created_by: "seed-script" }],
    },
  })
  const pubKey = pubKeyResult[0]

  await linkSalesChannelsToApiKeyWorkflow(container).run({
    input: {
      id: pubKey.id,
      add: [
        latamSalesChannel.id,
        northAmericaSalesChannel.id,
        europeSalesChannel.id,
      ],
    },
  })
  logger.info("Clave de API creada y asociada a canales de venta.")




// --- 8. CREACIÓN DE PRODUCTOS ---
  logger.info("Seeding product data...")
  const { result: categoryResult } = await createProductCategoriesWorkflow(
    container
  ).run({
    input: {
      product_categories: [
        { name: "Bicicletas", is_active: true },
        { name: "Accesorios", is_active: true },
      ],
    },
  })

  await createProductsWorkflow(container).run({
    input: {
      products: [
        {
          title: "Bicicleta de Montaña Pro",
          category_ids: [categoryResult.find((c) => c.name === "Bicicletas")!.id],
          description: "Una bicicleta robusta para cualquier terreno.",
          handle: "bici-montana-pro",
          status: ProductStatus.PUBLISHED,
          shipping_profile_id: shippingProfile.id,
          images: [{ url: "https://medusa-public-images.s3.eu-west-1.amazonaws.com/sweatshirt-vintage-front.png" }], // URL de imagen de ejemplo
          options: [{ title: "Tamaño", values: ["M", "L"] }],
          variants: [
            {
              title: "M",
              sku: "BICI-PRO-M",
              options: { Tamaño: "M" },
              prices: [
                { currency_code: "ars", amount: 85000000 }, // $850,000 ARS
                { currency_code: "usd", amount: 95000 },   // $950 USD
                { currency_code: "eur", amount: 88000 },   // €880 EUR
              ],
            },
            {
              title: "L",
              sku: "BICI-PRO-L",
              options: { Tamaño: "L" },
              prices: [
                { currency_code: "ars", amount: 85000000 },
                { currency_code: "usd", amount: 95000 },
                { currency_code: "eur", amount: 88000 },
              ],
            },
          ],
          sales_channels: [{ id: latamSalesChannel.id }, { id: northAmericaSalesChannel.id }, { id: europeSalesChannel.id }],
        },
        {
            title: "Casco de Ciclismo",
            category_ids: [categoryResult.find((c) => c.name === "Accesorios")!.id],
            description: "Casco ligero y seguro para tus aventuras.",
            handle: "casco-ciclismo",
            status: ProductStatus.PUBLISHED,
            shipping_profile_id: shippingProfile.id,
            images: [{ url: "https://medusa-public-images.s3.eu-west-1.amazonaws.com/tee-black-front.png" }], // URL de imagen de ejemplo
            options: [{ title: "Color", values: ["Negro", "Blanco"] }],
            variants: [
              {
                title: "Negro",
                sku: "CASCO-BLK",
                options: { Color: "Negro" },
                prices: [
                  { currency_code: "ars", amount: 7500000 }, // $75,000 ARS
                  { currency_code: "usd", amount: 8000 },   // $80 USD
                  { currency_code: "eur", amount: 7500 },   // €75 EUR
                ],
              },
              {
                title: "Blanco",
                sku: "CASCO-WHT",
                options: { Color: "Blanco" },
                prices: [
                    { currency_code: "ars", amount: 7500000 },
                    { currency_code: "usd", amount: 8000 },
                    { currency_code: "eur", amount: 7500 },
                ],
              },
            ],
            sales_channels: [{ id: latamSalesChannel.id }, { id: northAmericaSalesChannel.id }, { id: europeSalesChannel.id }],
          },
      ],
    },
  })
  logger.info("Productos creados exitosamente.")

  // --- 9. CREACIÓN DE NIVELES DE INVENTARIO ---
  logger.info("Seeding inventory levels.")
  const { data: inventoryItems } = await query.graph({
    entity: "inventory_item",
    fields: ["id"],
  })

  const inventoryLevels: CreateInventoryLevelInput[] = inventoryItems.map(
    (item) => ({
      location_id: argentinaStockLocation.id,
      stocked_quantity: 100,
      inventory_item_id: item.id,
    })
  )

  await createInventoryLevelsWorkflow(container).run({
    input: { inventory_levels: inventoryLevels },
  })
  logger.info("Niveles de inventario creados.")
}