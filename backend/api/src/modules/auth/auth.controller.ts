import { Body, Controller, Get, Post, Req, Res } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import type { Response } from "express";
import {
  emailLoginSchema,
  schoolRegistrationSchema,
  studentLoginSchema,
  unifiedSignupSchema,
} from "@scl/shared";
import { ALL_ROLES } from "@scl/shared";
import {
  AllowNoConsent,
  AllowPendingPassword,
  AllowPreMfa,
  Public,
  RequireRoles,
} from "../../common/auth.decorators.js";
import {
  SESSION_COOKIE_NAME,
  type AuthenticatedRequest,
} from "../../common/session.middleware.js";
import { ZodValidationPipe } from "../../common/zod-validation.pipe.js";
import { AuthService } from "./auth.service.js";
import { mfaVerifySchema } from "./dto/mfa.dto.js";

@ApiTags("auth")
@Controller()
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Get("public/schools")
  async publicSchools() {
    return this.auth.listPublicSchools();
  }

  @Public()
  @Post("onboarding/school-registrations")
  async registerSchool(
    @Body(new ZodValidationPipe(schoolRegistrationSchema))
    body: {
      schoolName: string;
      address: string;
      managerName: string;
      email: string;
      password: string;
    },
  ) {
    return this.auth.registerSchool(body);
  }

  @Public()
  @Post("onboarding/signups")
  async signup(
    @Body(new ZodValidationPipe(unifiedSignupSchema))
    body: {
      schoolId: string;
      designation: string;
      fullName: string;
      email?: string;
      password: string;
      admissionNo?: string;
    },
  ) {
    return this.auth.signup(body);
  }

  @Public()
  @Post("auth/login")
  async login(
    @Body(new ZodValidationPipe(emailLoginSchema))
    body: { email: string; password: string },
    @Req() req: AuthenticatedRequest,
    @Res({ passthrough: true }) res: Response,
  ) {
    const session = await this.auth.loginWithEmail(
      body.email,
      body.password,
      req.ip ?? "unknown",
    );
    res.cookie(
      SESSION_COOKIE_NAME,
      session.sessionId,
      this.auth.getCookieOptions(),
    );
    return {
      role: session.role,
      schoolId: session.schoolId,
      csrfToken: session.csrfToken,
      mfaRequired: !session.mfaVerified,
      mustChangePassword: session.mustChangePassword,
      consentRequired: session.consentRequired,
    };
  }

  @Public()
  @Post("auth/student-login")
  async studentLogin(
    @Body(new ZodValidationPipe(studentLoginSchema))
    body: { schoolCode: string; admissionNo: string; password: string },
    @Req() req: AuthenticatedRequest,
    @Res({ passthrough: true }) res: Response,
  ) {
    const session = await this.auth.loginStudent(
      body.schoolCode,
      body.admissionNo,
      body.password,
      req.ip ?? "unknown",
    );
    res.cookie(
      SESSION_COOKIE_NAME,
      session.sessionId,
      this.auth.getCookieOptions(),
    );
    return {
      role: session.role,
      schoolId: session.schoolId,
      csrfToken: session.csrfToken,
      mustChangePassword: session.mustChangePassword,
      consentRequired: session.consentRequired,
    };
  }

  @RequireRoles(...ALL_ROLES)
  @AllowPreMfa()
  @AllowPendingPassword()
  @AllowNoConsent()
  @Get("auth/me")
  me(@Req() req: AuthenticatedRequest) {
    const s = req.session!;
    return {
      userId: s.userId,
      schoolId: s.schoolId,
      role: s.role,
      csrfToken: s.csrfToken,
      mfaVerified: s.mfaVerified,
      mustChangePassword: s.mustChangePassword,
      consentRequired: s.consentRequired,
      locale: s.locale,
    };
  }

  @RequireRoles("super_admin", "school_owner")
  @AllowPreMfa()
  @Post("auth/mfa/enroll")
  async enrollMfa(@Req() req: AuthenticatedRequest) {
    return this.auth.enrollMfa(req.session!);
  }

  @RequireRoles("super_admin", "school_owner")
  @AllowPreMfa()
  @Post("auth/mfa/verify")
  async verifyMfa(
    @Req() req: AuthenticatedRequest,
    @Body(new ZodValidationPipe(mfaVerifySchema)) body: { code: string },
  ) {
    const updated = await this.auth.verifyMfa(req.session!, body.code);
    return { mfaVerified: updated.mfaVerified };
  }

  @RequireRoles(...ALL_ROLES)
  @AllowPreMfa()
  @AllowPendingPassword()
  @AllowNoConsent()
  @Post("auth/logout")
  async logout(
    @Req() req: AuthenticatedRequest,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.auth.logout(req.session!.sessionId);
    res.clearCookie(SESSION_COOKIE_NAME, { path: "/" });
    return { ok: true };
  }
}
