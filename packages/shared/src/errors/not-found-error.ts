import { AppError } from "./app-error.js";

export class NotFoundError extends AppError {
  constructor(
    message = "Not Found",
  ) {
    super(
      message,
      404,
      "NOT_FOUND",
    );
  }
}
