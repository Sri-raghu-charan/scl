import { Injectable, NotFoundException } from "@nestjs/common";
import { adjustAccentForAa } from "@scl/shared";
import { AuditService } from "../audit/audit.service.js";
import { SchoolsRepository } from "./schools.repository.js";

@Injectable()
export class SchoolsService {
  constructor(
    private readonly repo: SchoolsRepository,
    private readonly audit: AuditService,
  ) {}

  async getCurrentSchool(schoolId: string, userId: string) {
    const school = await this.repo.getSchoolWithBranding(schoolId, userId);
    if (!school)
      throw new NotFoundException({
        title: "School not found",
        code: "NOT_FOUND",
      });
    return {
      ...school,
      accentLightAa: adjustAccentForAa(
        school.accent_color ?? "#1F5C47",
        "#FFFFFF",
      ),
      accentDarkAa: adjustAccentForAa(
        school.accent_color ?? "#1F5C47",
        "#111715",
      ),
    };
  }

  async updateBranding(
    schoolId: string,
    userId: string,
    accentColor: string,
    tagline?: string,
    requestId?: string,
  ) {
    const normalized = adjustAccentForAa(accentColor, "#FFFFFF");
    await this.repo.upsertBranding(schoolId, userId, normalized, tagline);
    await this.audit.record({
      schoolId,
      actorUserId: userId,
      action: "school.branding.updated",
      entityType: "school_branding",
      requestId,
      metadata: { accentColor: normalized },
    });
    return { accentColor: normalized, tagline: tagline ?? null };
  }

  async getMeHome(schoolId: string, userId: string, role: string) {
    const [school, summary] = await Promise.all([
      this.getCurrentSchool(schoolId, userId),
      this.repo.getHomeSummary(schoolId, userId, role),
    ]);
    return { school, ...summary };
  }
}
