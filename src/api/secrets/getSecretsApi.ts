import axios from "axios";

export default async function getSecretsApi(): Promise<string[]> {
  const { data } = await axios.get<unknown>("system/secrets/");
  if (!Array.isArray(data) || !data.every((key) => typeof key === "string")) {
    throw new Error("Invalid secrets list response");
  }
  return data;
}

export async function getStorageProviderSecretsApi(): Promise<string[]> {
  const keys = await getSecretsApi();
  return keys.filter((key) => {
    const prefix = /^st-(?:minio|s3|webdav)-/.exec(key);
    return prefix !== null && key.slice(prefix[0].length).trim().length > 0;
  });
}

export async function getSecretApi(key: string): Promise<string> {
  const { data, headers } = await axios.get<string>("system/secrets", {
    params: { key },
    responseType: "text",
  });
  const contentType = headers["content-type"];
  if (typeof contentType === "string" && contentType.toLowerCase().includes("application/json")) {
    const value: unknown = JSON.parse(data);
    if (typeof value !== "string") {
      throw new Error("Invalid secret response");
    }
    return value;
  }
  return data;
}
