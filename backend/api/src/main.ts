import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import { AppModule } from "./app.module.js";
import { createLogger } from "./common/logger.js";
import { ProblemDetailsFilter } from "./common/problem-details.filter.js";
import { createSessionMiddleware } from "./common/session.middleware.js";
import { APP_ENV } from "./infrastructure/infrastructure.module.js";
import { RedisService } from "./infrastructure/redis.service.js";
import type { AppEnv } from "./config/env.js";

async function bootstrap() {
  const logger = createLogger();
  const app = await NestFactory.create(AppModule, { logger: false });
  const env = app.get<AppEnv>(APP_ENV);
  const redis = app.get(RedisService);

  app.setGlobalPrefix("api/v1");
  app.enableShutdownHooks();

  app.use(
    helmet({
      hsts:
        env.NODE_ENV === "production"
          ? { maxAge: 63072000, includeSubDomains: true, preload: true }
          : false,
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'"],
          imgSrc: ["'self'", "data:", "blob:"],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
        },
      },
    }),
  );
  app.use(cookieParser());
  app.use(createSessionMiddleware(redis));
  app.useGlobalFilters(new ProblemDetailsFilter());

  app.enableCors({
    origin: [env.APP_PUBLIC_URL, env.ADMIN_PUBLIC_URL],
    credentials: true,
    allowedHeaders: [
      "Content-Type",
      "X-CSRF-Token",
      "Idempotency-Key",
      "X-Request-Id",
    ],
  });

  if (env.NODE_ENV !== "production") {
    const swaggerConfig = new DocumentBuilder()
      .setTitle("School Connect API")
      .setDescription("Multi-school platform API for rural schools in India")
      .setVersion("1.0")
      .addCookieAuth("scl_session")
      .build();
    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup("api/v1/docs", app, document);
  }

  await app.listen(env.API_PORT, "0.0.0.0");
  logger.info({ port: env.API_PORT }, "School Connect API started");
}

bootstrap().catch((err) => {
  console.error(
    "API startup failed:",
    err instanceof Error ? err.message : err,
  );
  process.exit(1);
});
