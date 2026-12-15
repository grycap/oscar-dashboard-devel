import axios from "axios";

export default async function getSecretsApi(): Promise<string[]> {
  const { data } = await axios.get<unknown>("system/secrets/");
  if (!Array.isArray(data) || !data.every((key) => typeof key === "string")) {
    throw new Error("Invalid secrets list response");
  }
  return data;
}

export async function getSecretApi(key: string): Promise<string> {
  const { data, headers } = await axios.get<string>("system/secrets", {
    params: { key },
    responseType: "text",
  });
  if (headers["content-type"]?.toLowerCase().includes("application/json")) {
    const value: unknown = JSON.parse(data);
    if (typeof value !== "string") {
      throw new Error("Invalid secret response");
    }
    return value;
  }
  return data;
}
