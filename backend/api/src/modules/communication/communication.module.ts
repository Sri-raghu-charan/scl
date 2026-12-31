import { Module } from "@nestjs/common";
import { CommunicationController } from "./communication.controller.js";
import { CommunicationPolicy } from "./communication.policy.js";
import { CommunicationRepository } from "./communication.repository.js";
import { CommunicationService } from "./communication.service.js";

@Module({
  controllers: [CommunicationController],
  providers: [
    CommunicationRepository,
    CommunicationPolicy,
    CommunicationService,
  ],
  exports: [CommunicationService],
})
export class CommunicationModule {}
