import { Injectable } from "@nestjs/common";
import { SCHOOL_ROLES, type Role } from "@scl/shared";

@Injectable()
export class NotificationsPolicy {
  canAccess(role: Role): boolean {
    return (SCHOOL_ROLES as readonly string[]).includes(role);
  }
}
