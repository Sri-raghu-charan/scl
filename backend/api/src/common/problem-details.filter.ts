import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import type { Response, Request } from "express";
import type { ProblemDetails } from "@scl/shared";

@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request & { requestId?: string }>();
    const requestId = req.requestId ?? "unknown";

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let title = "Internal Server Error";
    let detail: string | undefined;
    let code: string | undefined;
    let errors: Array<{ field: string; message: string }> | undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const response = exception.getResponse();
      if (typeof response === "string") {
        title = response;
      } else if (typeof response === "object" && response !== null) {
        const body = response as Record<string, unknown>;
        title = typeof body.title === "string" ? body.title : exception.message;
        detail = typeof body.detail === "string" ? body.detail : undefined;
        code = typeof body.code === "string" ? body.code : undefined;
        if (Array.isArray(body.errors)) {
          errors = body.errors as Array<{ field: string; message: string }>;
        }
      }
    } else if (
      typeof exception === "object" &&
      exception !== null &&
      "code" in exception &&
      (exception as { code?: string }).code === "23505"
    ) {
      status = HttpStatus.CONFLICT;
      title = "Conflict";
      detail = "A record with this unique value already exists.";
      code = "UNIQUE_CONFLICT";
    }

    const problem: ProblemDetails = {
      type: `https://schoolconnect.local/problems/${status}`,
      title,
      status,
      detail,
      instance: req.url,
      requestId,
      code,
      errors,
    };

    res.status(status).type("application/problem+json").json(problem);
  }
}
