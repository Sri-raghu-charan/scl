import { Module } from "@nestjs/common";
import { NotificationsController } from "./notifications.controller.js";
import { NotificationsPolicy } from "./notifications.policy.js";
import { NotificationsRepository } from "./notifications.repository.js";
import { NotificationsService } from "./notifications.service.js";

@Module({
  controllers: [NotificationsController],
  providers: [
    NotificationsRepository,
    NotificationsPolicy,
    NotificationsService,
  ],
  exports: [NotificationsService],
})
export class NotificationsModule {}
