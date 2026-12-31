import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Post,
  Req,
} from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { RequireRoles } from "../../common/auth.decorators.js";
import type { AuthenticatedRequest } from "../../common/session.middleware.js";
import { ZodValidationPipe } from "../../common/zod-validation.pipe.js";
import { createFeeEntrySchema, reverseFeeEntrySchema } from "./dto/fees.dto.js";
import { FeesService } from "./fees.service.js";

/** Display-only fee module: NO payment gateway endpoints exist. */
@ApiTags("fees")
@Controller("fees")
export class FeesController {
  constructor(private readonly fees: FeesService) {}

  @RequireRoles("school_owner", "principal", "office_admin")
  @Get("summary")
  summary(@Req() req: AuthenticatedRequest) {
    return this.fees.getSummary(req.session!.schoolId!, req.session!.userId);
  }

  @RequireRoles(
    "school_owner",
    "principal",
    "office_admin",
    "parent",
    "student",
  )
  @Get("students/:id")
  studentLedger(@Req() req: AuthenticatedRequest, @Param("id") id: string) {
    return this.fees.getStudentLedger(
      req.session!.schoolId!,
      req.session!.userId,
      id,
    );
  }

  @RequireRoles("school_owner", "principal", "office_admin")
  @Post("entries")
  record(
    @Req() req: AuthenticatedRequest,
    @Headers("idempotency-key") idempotencyKey: string | undefined,
    @Body(new ZodValidationPipe(createFeeEntrySchema))
    body: {
      studentId: string;
      academicYearId: string;
      entryType: "due" | "concession" | "receipt" | "reversal";
      amount: string;
      description: string;
      receiptNo?: string;
      dueDate?: string;
      reversesEntryId?: string;
    },
  ) {
    return this.fees.recordEntry(
      req.session!.schoolId!,
      req.session!.userId,
      body,
      idempotencyKey,
      req.requestId,
    );
  }

  @RequireRoles("school_owner", "principal", "office_admin")
  @Post("entries/:id/reverse")
  reverse(
    @Req() req: AuthenticatedRequest,
    @Param("id") id: string,
    @Body(new ZodValidationPipe(reverseFeeEntrySchema))
    body: { reason: string },
  ) {
    return this.fees.reverseEntry(
      req.session!.schoolId!,
      req.session!.userId,
      id,
      body.reason,
      req.requestId,
    );
  }
}
