// src/filters/rpc-exception.filter.ts
import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus, Logger } from '@nestjs/common';
import { Response, Request } from 'express';
import { RpcException } from '@nestjs/microservices';

@Catch()
export class RpcExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(RpcExceptionFilter.name);

  catch(exception: any, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let errors: any = undefined;
    let stack: any = undefined;
    let details: any = undefined;

    if (exception instanceof RpcException) {
      const error = exception.getError();
      
      if (typeof error === 'object' && error !== null) {
        status = (error as any).status || HttpStatus.INTERNAL_SERVER_ERROR;
        message = (error as any).message || message;
        errors = (error as any).errors;
        details = (error as any).details;
        stack = (error as any).stack;
      } else if (typeof error === 'string') {
        message = error;
      }
    }
    
    else if (exception?.response) {
      const responseData = exception.response;
      
      if (exception.status) {
        status = exception.status;
      }
      
      if (typeof responseData === 'string') {
        message = responseData;
      } else if (typeof responseData === 'object') {
        message = responseData.message || message;
        
        if (responseData.message && Array.isArray(responseData.message)) {
          errors = responseData.message;
          message = 'خطا در اعتبارسنجی داده‌ها';
        }
        
        if (responseData.error && !message) {
          message = responseData.error;
        }
      }
      
      stack = exception.stack;
    }
    
    else if (exception instanceof Error) {
      message = exception.message || message;
      stack = exception.stack;
      
      // اگر خطای دیتابیس بود
      if ((exception as any).code) {
        details = {
          code: (exception as any).code,
          detail: (exception as any).detail,
          table: (exception as any).table,
          constraint: (exception as any).constraint,
        };
      }
    }

    const lowerMessage = message.toLowerCase();

    if (lowerMessage.includes('not found') || lowerMessage.includes('یافت نشد')) {
      status = HttpStatus.NOT_FOUND;
    } else if (lowerMessage.includes('unauthorized') || lowerMessage.includes('احراز هویت')) {
      status = HttpStatus.UNAUTHORIZED;
    } else if (lowerMessage.includes('forbidden') || lowerMessage.includes('دسترسی')) {
      status = HttpStatus.FORBIDDEN;
    } else if (lowerMessage.includes('bad request') || lowerMessage.includes('نامعتبر')) {
      status = HttpStatus.BAD_REQUEST;
    } else if (lowerMessage.includes('conflict') || lowerMessage.includes('duplicate') || lowerMessage.includes('تکراری')) {
      status = HttpStatus.CONFLICT;
    } else if (lowerMessage.includes('validation') || lowerMessage.includes('اعتبارسنجی')) {
      status = HttpStatus.BAD_REQUEST;
    }

    if (errors && Array.isArray(errors) && errors.length > 0) {
      message = 'خطا در اعتبارسنجی داده‌ها';
    }

    const logData = {
      status,
      message,
      method: request.method,
      path: request.url,
      ip: request.ip || request.socket?.remoteAddress,
      timestamp: new Date().toISOString(),
      errors: errors || undefined,
      details: details || undefined,
      stack: stack || undefined,
    };

    if (status >= 500) {
      this.logger.error(` [${request.method}] ${request.url} - ${status} - ${message}`);
      this.logger.debug(' Details:', logData);
      console.log(logData.details);
      
    } else {
      this.logger.warn(` [${request.method}] ${request.url} - ${status} - ${message}`);
      this.logger.debug(' Details:', logData);
    }

    const responseBody: any = {
      statusCode: status,
      message,
      timestamp: new Date().toISOString(),
      method: request.method,
      path: `http://localhost:3000${request.url}`,
    };

    if (errors && Array.isArray(errors) && errors.length > 0) {
      responseBody.errors = errors;
    }

    if (details) {
      responseBody.details = details;
    }

    if (process.env.NODE_ENV === 'development' && stack) {
      responseBody.stack = stack;
    }

    response.status(status).json(responseBody);
  }
}