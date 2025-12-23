export class AppError extends Error {
    constructor(
      public statusCode: number,
      public override message: string,
      public isOperational = true,
      public code?: string
    ) {
      super(message);
      Object.setPrototypeOf(this, AppError.prototype);
      Error.captureStackTrace(this, this.constructor);
    }
  }
  
  export class ValidationError extends AppError {
    constructor(message: string, public fields?: Record<string, string[]>) {
      super(400, message, true, 'VALIDATION_ERROR');
    }
  }
  
  export class NotFoundError extends AppError {
    constructor(resource: string) {
      super(404, `${resource} not found`, true, 'NOT_FOUND');
    }
  }
  
  export class UnauthorizedError extends AppError {
    constructor(message = 'Unauthorized') {
      super(401, message, true, 'UNAUTHORIZED');
    }
  }
  
  export class ForbiddenError extends AppError {
    constructor(message = 'Forbidden') {
      super(403, message, true, 'FORBIDDEN');
    }
  }