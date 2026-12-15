import axios from "axios";

export default async function updateSecretApi(key: string, value: string): Promise<void> {
  await axios.put("system/secrets", { [key]: value });
}
