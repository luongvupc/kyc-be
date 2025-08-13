import {
    CallHandler,
    ExecutionContext,
    Injectable,
    NestInterceptor,
  } from '@nestjs/common';
  import { Observable } from 'rxjs';
  import { tap, catchError } from 'rxjs/operators';
  import { Reflector } from '@nestjs/core';
  import { SKIP_LOGGING } from '../decorators/skip-logging.decorator';
  
  @Injectable()
  export class LoggingInterceptor implements NestInterceptor {
    constructor(private readonly reflector: Reflector) {}
    intercept(ctx: ExecutionContext, next: CallHandler): Observable<any> {
      const skipLogging = this.reflector.get(SKIP_LOGGING, ctx.getHandler());
      if (skipLogging) {
        return next.handle();
      }
      
      const now = Date.now();
  
      // Only HTTP in this example (you can branch for RPC/WebSocket if needed)
      const req = ctx.switchToHttp().getRequest<Request & { user?: any }>();
      const res = ctx.switchToHttp().getResponse();
  
      const method = (req as any).method;
      const url = (req as any).originalUrl || (req as any).url;
      const userId = (req as any).user?.userId ?? 'guest';
      const ip = (req as any).ip;
  
      // Log BEFORE handler
      // (you can attach a correlationId here if you have one)
      // console.log(`[REQ] ${method} ${url} user=${userId} ip=${ip}`);
  
      return next.handle().pipe(
        tap((data) => {
          const ms = Date.now() - now;
          // Size is optional (stringify for small responses only)
          let size: number | undefined;
          try {
            const s = JSON.stringify(data);
            size = Buffer.byteLength(s);
          } catch {/* ignore */}
  
          const statusCode = (res as any).statusCode;
          console.log(
            `[OK ] ${method} ${url} ${statusCode} user=${userId} ip=${ip} ${ms}ms` +
            (size ? ` size=${size}B` : ''),
          );
        }),
        catchError((err) => {
          const ms = Date.now() - now;
          const statusCode = err?.status ?? 500;
          console.error(
            `[ERR] ${method} ${url} ${statusCode} user=${userId} ip=${ip} ${ms}ms msg="${err?.message}"`,
          );
          throw err;
        }),
      );
    }
  }
  