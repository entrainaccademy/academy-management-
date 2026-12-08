import { z } from "zod";
import { isValidPhoneNumber } from "libphonenumber-js/max";

/** Accepts international numbers ("+971 50 123 4567"). Numbers without "+" are checked as Indian numbers. */
export const phone = z.string().trim().max(25).refine((value) => /^\+?[\d\s()-]+$/.test(value) && (value.startsWith("+") ? isValidPhoneNumber(value) : isValidPhoneNumber(value, "IN")), "Enter a valid phone number");
