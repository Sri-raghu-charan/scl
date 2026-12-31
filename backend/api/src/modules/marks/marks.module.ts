import { Module } from "@nestjs/common";
import { MarksController } from "./marks.controller.js";
import { MarksPolicy } from "./marks.policy.js";
import { MarksRepository } from "./marks.repository.js";
import { MarksService } from "./marks.service.js";

@Module({
  controllers: [MarksController],
  providers: [MarksRepository, MarksPolicy, MarksService],
  exports: [MarksService],
})
export class MarksModule {}
