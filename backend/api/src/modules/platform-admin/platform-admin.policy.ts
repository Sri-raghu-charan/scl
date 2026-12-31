import { Injectable } from "@nestjs/common";
import type { Role } from "@scl/shared";

@Injectable()
export class PlatformAdminPolicy {
  isSuperAdmin(role: Role): boolean {
    return role === "super_admin";
  }
}
