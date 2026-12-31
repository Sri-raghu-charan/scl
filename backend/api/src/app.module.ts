import { Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { AccessGuard } from "./common/access.guard.js";
import { HealthController } from "./common/health.controller.js";
import { InfrastructureModule } from "./infrastructure/infrastructure.module.js";
import { AcademicsModule } from "./modules/academics/academics.module.js";
import { AuditModule } from "./modules/audit/audit.module.js";
import { AuthModule } from "./modules/auth/auth.module.js";
import { CommunicationModule } from "./modules/communication/communication.module.js";
import { FeesModule } from "./modules/fees/fees.module.js";
import { FilesModule } from "./modules/files/files.module.js";
import { HomeworkModule } from "./modules/homework/homework.module.js";
import { MarksModule } from "./modules/marks/marks.module.js";
import { MembersModule } from "./modules/members/members.module.js";
import { NotificationsModule } from "./modules/notifications/notifications.module.js";
import { PlatformAdminModule } from "./modules/platform-admin/platform-admin.module.js";
import { SchoolsModule } from "./modules/schools/schools.module.js";

@Module({
  imports: [
    InfrastructureModule,
    AuditModule,
    AuthModule,
    SchoolsModule,
    MembersModule,
    AcademicsModule,
    HomeworkModule,
    MarksModule,
    FeesModule,
    CommunicationModule,
    NotificationsModule,
    FilesModule,
    PlatformAdminModule,
  ],
  controllers: [HealthController],
  providers: [{ provide: APP_GUARD, useClass: AccessGuard }],
})
export class AppModule {}
