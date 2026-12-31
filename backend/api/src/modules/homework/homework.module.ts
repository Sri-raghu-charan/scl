import { Module } from "@nestjs/common";
import { HomeworkController } from "./homework.controller.js";
import { HomeworkPolicy } from "./homework.policy.js";
import { HomeworkRepository } from "./homework.repository.js";
import { HomeworkService } from "./homework.service.js";

@Module({
  controllers: [HomeworkController],
  providers: [HomeworkRepository, HomeworkPolicy, HomeworkService],
  exports: [HomeworkService],
})
export class HomeworkModule {}
