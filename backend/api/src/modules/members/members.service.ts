import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import type { Role } from "@scl/shared";
import { AuditService } from "../audit/audit.service.js";
import { AuthPolicy } from "../auth/auth.policy.js";
import { MembersRepository } from "./members.repository.js";

@Injectable()
export class MembersService {
  constructor(
    private readonly repo: MembersRepository,
    private readonly authPolicy: AuthPolicy,
    private readonly audit: AuditService,
  ) {}

  async listApprovals(schoolId: string, actorUserId: string, actorRole: Role) {
    const rows = await this.repo.listPendingSignups(schoolId, actorUserId);
    return rows.filter((r) =>
      this.authPolicy.canApproveDesignation(actorRole, r.designation),
    );
  }

  async approve(
    schoolId: string,
    actorUserId: string,
    actorRole: Role,
    requestId: string,
    studentId?: string,
    httpReqId?: string,
  ) {
    const pending = await this.repo.listPendingSignups(schoolId, actorUserId);
    const target = pending.find((r) => r.id === requestId);
    if (!target)
      throw new NotFoundException({
        title: "Signup request not found",
        code: "NOT_FOUND",
      });
    if (!this.authPolicy.canApproveDesignation(actorRole, target.designation)) {
      throw new ForbiddenException({
        title: "Cannot approve this designation",
        code: "FORBIDDEN",
      });
    }
    const approved = await this.repo.approveSignup(
      schoolId,
      actorUserId,
      requestId,
      studentId,
    );
    if (!approved)
      throw new NotFoundException({
        title: "Request already processed",
        code: "CONFLICT",
      });
    await this.audit.record({
      schoolId,
      actorUserId,
      action: "member.signup.approved",
      entityType: "signup_request",
      entityId: requestId,
      requestId: httpReqId,
      metadata: { designation: approved.designation },
    });
    return { id: requestId, status: "approved" as const };
  }

  async reject(
    schoolId: string,
    actorUserId: string,
    requestId: string,
    reason: string,
    httpReqId?: string,
  ) {
    const rejected = await this.repo.rejectSignup(
      schoolId,
      actorUserId,
      requestId,
      reason,
    );
    if (!rejected)
      throw new NotFoundException({
        title: "Signup request not found",
        code: "NOT_FOUND",
      });
    await this.audit.record({
      schoolId,
      actorUserId,
      action: "member.signup.rejected",
      entityType: "signup_request",
      entityId: requestId,
      requestId: httpReqId,
    });
    return { id: requestId, status: "rejected" as const };
  }

  getCurrentConsent() {
    return this.repo.getActiveConsentVersion();
  }

  async acceptConsent(
    schoolId: string,
    parentUserId: string,
    studentId: string,
    consentVersionId: string,
    verificationMethod: string,
    httpReqId?: string,
  ) {
    const id = await this.repo.acceptConsent(
      schoolId,
      parentUserId,
      studentId,
      consentVersionId,
      verificationMethod,
    );
    await this.audit.record({
      schoolId,
      actorUserId: parentUserId,
      action: "dpdp.consent.accepted",
      entityType: "parental_consent",
      entityId: id,
      requestId: httpReqId,
      metadata: { verificationMethod },
    });
    return { id, status: "accepted" as const };
  }

  async withdrawConsent(
    schoolId: string,
    parentUserId: string,
    consentId: string,
    reason: string,
    httpReqId?: string,
  ) {
    const row = await this.repo.withdrawConsent(
      schoolId,
      parentUserId,
      consentId,
      reason,
    );
    if (!row)
      throw new NotFoundException({
        title: "Consent not found",
        code: "NOT_FOUND",
      });
    await this.audit.record({
      schoolId,
      actorUserId: parentUserId,
      action: "dpdp.consent.withdrawn",
      entityType: "parental_consent",
      entityId: consentId,
      requestId: httpReqId,
    });
    return { id: consentId, status: "withdrawn" as const };
  }

  async submitDpdpRequest(
    schoolId: string,
    userId: string,
    input: { studentId?: string; requestType: string; details: string },
  ) {
    const id = await this.repo.createDpdpRequest(schoolId, userId, input);
    return { id, status: "open" as const };
  }
}
