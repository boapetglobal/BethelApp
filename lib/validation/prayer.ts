import { z } from "zod";

export type FormState = {
  status: "idle" | "error" | "success";
  message?: string;
  fieldErrors?: Record<string, string>;
};

export function fieldErrorsFrom(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === "string" && !result[key]) result[key] = issue.message;
  }
  return result;
}

export const journalSchema = z.object({
  title: z.string().trim().min(1, "Give this prayer a title").max(160),
  body: z.string().trim().max(8000).optional().default(""),
  categoryId: z.string().uuid().nullish(),
});

export const requestSchema = z.object({
  title: z.string().trim().min(1, "Give the request a short title").max(160),
  body: z.string().trim().min(5, "Write the request").max(8000),
  categoryId: z.string().uuid().nullish(),
  isAnonymous: z.boolean(),
  isConfidential: z.boolean(),
  wantsFollowUp: z.boolean(),
  contactName: z.string().trim().max(120).optional().default(""),
  contactEmail: z
    .string()
    .trim()
    .max(254)
    .refine((value) => value === "" || z.string().email().safeParse(value).success, "Enter a valid email"),
  consent: z.literal(true, { message: "Please confirm before sending" }),
});
