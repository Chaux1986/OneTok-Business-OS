import { z } from "zod";

const MONEY_REGEX = /^\d+(\.\d{1,4})?$/;
const RATE_REGEX = /^\d+(\.\d{1,8})?$/;
const PERCENT_REGEX = /^\d+(\.\d{1,2})?$/;

export const moneyStringSchema = z
  .string()
  .regex(MONEY_REGEX, "Must be a decimal amount with up to 4 decimal places");

export const rateStringSchema = z
  .string()
  .regex(RATE_REGEX, "Must be a rate with up to 8 decimal places");

export const percentStringSchema = z
  .string()
  .regex(PERCENT_REGEX, "Must be a percentage with up to 2 decimal places");

export const moneyInputSchema = z
  .union([z.number().finite(), moneyStringSchema])
  .transform((v) => String(v));
