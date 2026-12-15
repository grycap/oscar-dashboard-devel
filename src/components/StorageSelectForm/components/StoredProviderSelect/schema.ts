import { z } from "zod";

const requiredString = z.string().refine((value) => value.trim().length > 0);

export const storedProviderSchema = z.discriminatedUnion("provider", [
  z.object({
    provider: z.literal("minio"),
    connection: z.object({
      endpoint: requiredString,
      region: requiredString,
      access_key: requiredString,
      secret_key: requiredString,
      verify: z.boolean(),
    }),
  }),
  z.object({
    provider: z.literal("s3"),
    connection: z.object({
      region: requiredString,
      access_key: requiredString,
      secret_key: requiredString,
    }),
  }),
  z.object({
    provider: z.literal("webdav"),
    connection: z.object({
      hostname: requiredString,
      login: requiredString,
      password: requiredString,
    }),
  }),
]);

export type StoredProvider = z.infer<typeof storedProviderSchema>;

export function parseStoredProvider(key: string, value: string): StoredProvider {
  const parsed = storedProviderSchema.parse(JSON.parse(value));
  if (!key.startsWith(`st-${parsed.provider}-`) || !key.slice(`st-${parsed.provider}-`.length).trim()) {
    throw new Error("Storage provider does not match its secret key");
  }
  return parsed;
}
