import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import { Response, Request } from 'express';
import { RpcException } from '@nestjs/microservices';

@Catch()
export class RpcExceptionFilter implements ExceptionFilter {

  catch(exception: any, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let errors: any = undefined;
    let stack: any = undefined;
    let details: any = undefined;
    let source = 'Unknown'; 

    if (exception instanceof RpcException) {
      source = 'Microservice';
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
      source = 'Gateway';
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
      source = 'Application';
      message = exception.message || message;
      stack = exception.stack;
      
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
    } else if (lowerMessage.includes('bad request') || lowerMessage.includes('نامعتبر') || lowerMessage.includes('validation')) {
      status = HttpStatus.BAD_REQUEST;
    } else if (lowerMessage.includes('conflict') || lowerMessage.includes('duplicate') || lowerMessage.includes('تکراری')) {
      status = HttpStatus.CONFLICT;
    }

    if (errors && Array.isArray(errors) && errors.length > 0) {
      message = 'خطا در اعتبارسنجی داده‌ها';
    }

    const responseBody: any = {
      statusCode: status,
      message,
      timestamp: new Date().toISOString(),
      method: request.method,
      path: `http://localhost:3000${request.url}`,
      source, 
    };

    if (errors && Array.isArray(errors) && errors.length > 0) {
      responseBody.errors = errors;
    }

    if (details) {
      responseBody.details = details;
    }

    if (stack) {
      responseBody.stack = stack;
    }

    response.status(status).json(responseBody);
  }
}