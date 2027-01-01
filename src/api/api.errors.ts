import type { ValidationError as FieldError } from 'express-validator';
import { StatusCodes } from '../config/status-codes.ts';

class CustomAPIError extends Error {
  readonly statusCode: number;
  readonly errors?: FieldError[];

  constructor(message: string, statusCode: number, errors?: FieldError[]) {
    super(message);
    this.name = 'CustomAPIError';
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

class BadRequestError extends CustomAPIError {
  constructor(message: string) {
    super(message, StatusCodes.BAD_REQUEST);
  }
}

class NotFoundError extends CustomAPIError {
  constructor(message: string) {
    super(message, StatusCodes.NOT_FOUND);
  }
}

class UnauthenticatedError extends CustomAPIError {
  constructor(message: string) {
    super(message, StatusCodes.UNAUTHORIZED);
  }
}

class UnauthorizedError extends CustomAPIError {
  constructor(message: string) {
    super(message, StatusCodes.FORBIDDEN);
  }
}

class ValidationError extends CustomAPIError {
  constructor(message: string, errors: FieldError[]) {
    super(message, StatusCodes.BAD_REQUEST, errors);
  }
}

const CustomError = {
  BadRequestError,
  CustomAPIError,
  NotFoundError,
  UnauthenticatedError,
  UnauthorizedError,
  ValidationError,
};

export default CustomError;
