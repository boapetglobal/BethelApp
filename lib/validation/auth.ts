import { z } from "zod";

const email = z
  .string()
  .trim()
  .min(1, "Enter your email address")
  .email("Enter a valid email address")
  .max(254, "That email address is too long");

/**
 * Minimum 10 characters, no composition rules. Length beats symbol theatre,
 * and the specification forbids punitive password policies.
 */
const password = z
  .string()
  .min(10, "Use at least 10 characters")
  .max(128, "That password is too long");

const phone = z
  .string()
  .trim()
  .min(6, "Enter a phone number")
  .max(32, "That phone number is too long")
  .regex(/^[+0-9 ()-]{6,32}$/, "Enter a valid phone number");

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password"),
});

export const registerSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, "Enter your name")
    .max(80, "That name is too long"),
  email,
  phone,
  password,
  confirmPassword: z
    .string()
    .min(10, "Use at least 10 characters")
    .max(128, "That password is too long"),
}).refine((values) => values.password === values.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z.object({
  password,
  confirmPassword: z.string(),
}).refine((values) => values.password === values.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;

export type AuthState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: Record<string, string>;
};

/** Converts a ZodError into the flat shape the forms render. */
export function fieldErrorsFrom(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !result[key]) {
      result[key] = issue.message;
    }
  }
  return result;
}
