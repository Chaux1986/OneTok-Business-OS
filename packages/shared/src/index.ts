export type ApiResponse<T> =
{
  success: boolean;
  data?: T;
  error?: string;
};


export type ID =
  string;


export const VERSION =
  "1.0.0";

export * from "./errors/index.js";
