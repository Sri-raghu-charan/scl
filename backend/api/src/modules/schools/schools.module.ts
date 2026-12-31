import { Module } from "@nestjs/common";
import { SchoolsController } from "./schools.controller.js";
import { SchoolsPolicy } from "./schools.policy.js";
import { SchoolsRepository } from "./schools.repository.js";
import { SchoolsService } from "./schools.service.js";

@Module({
  controllers: [SchoolsController],
  providers: [SchoolsRepository, SchoolsPolicy, SchoolsService],
  exports: [SchoolsService],
})
export class SchoolsModule {}
