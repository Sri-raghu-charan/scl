import { Global, Module } from "@nestjs/common";
import { loadEnv, type AppEnv } from "../config/env.js";
import { DatabaseService } from "./database.service.js";
import { EmailService } from "./email.service.js";
import { QueueService } from "./queue.service.js";
import { RedisService } from "./redis.service.js";
import { StorageService } from "./storage.service.js";

export const APP_ENV = Symbol("APP_ENV");

@Global()
@Module({
  providers: [
    { provide: APP_ENV, useFactory: (): AppEnv => loadEnv() },
    {
      provide: DatabaseService,
      useFactory: (env: AppEnv) => new DatabaseService(env),
      inject: [APP_ENV],
    },
    {
      provide: RedisService,
      useFactory: (env: AppEnv) => new RedisService(env),
      inject: [APP_ENV],
    },
    {
      provide: StorageService,
      useFactory: (env: AppEnv) => new StorageService(env),
      inject: [APP_ENV],
    },
    {
      provide: EmailService,
      useFactory: (env: AppEnv) => new EmailService(env),
      inject: [APP_ENV],
    },
    {
      provide: QueueService,
      useFactory: (env: AppEnv) => new QueueService(env),
      inject: [APP_ENV],
    },
  ],
  exports: [
    APP_ENV,
    DatabaseService,
    RedisService,
    StorageService,
    EmailService,
    QueueService,
  ],
})
export class InfrastructureModule {}
