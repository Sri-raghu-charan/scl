import { Module } from "@nestjs/common";
import { AuthController } from "./auth.controller.js";
import { AuthPolicy } from "./auth.policy.js";
import { AuthRepository } from "./auth.repository.js";
import { AuthService } from "./auth.service.js";

@Module({
  controllers: [AuthController],
  providers: [AuthRepository, AuthPolicy, AuthService],
  exports: [AuthService, AuthPolicy],
})
export class AuthModule {}
