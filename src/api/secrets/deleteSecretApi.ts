import axios from "axios";

export default async function deleteSecretApi(key: string): Promise<void> {
  await axios.delete("system/secrets", { params: { key } });
}
