import axios from "axios";

export default async function createSecretApi(key: string, value: string): Promise<void> {
  await axios.post("system/secrets", { [key]: value });
}
