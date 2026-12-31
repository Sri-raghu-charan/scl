import { Module } from "@nestjs/common";
import { FeesController } from "./fees.controller.js";
import { FeesPolicy } from "./fees.policy.js";
import { FeesRepository } from "./fees.repository.js";
import { FeesService } from "./fees.service.js";

@Module({
  controllers: [FeesController],
  providers: [FeesRepository, FeesPolicy, FeesService],
  exports: [FeesService],
})
export class FeesModule {}
