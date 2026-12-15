import { useCallback, useEffect, useId, useRef, useState } from "react";
import axios from "axios";
import { getSecretApi, getStorageProviderSecretsApi } from "@/api/secrets/getSecretsApi";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { parseStoredProvider, StoredProvider } from "./schema";

interface StoredProviderSelectProps {
  onChange: (provider: StoredProvider | null) => void;
}

export default function StoredProviderSelect({ onChange }: StoredProviderSelectProps) {
  const [keys, setKeys] = useState<string[]>([]);
  const [selectedKey, setSelectedKey] = useState("");
  const [loadingList, setLoadingList] = useState(true);
  const [loadingValue, setLoadingValue] = useState(false);
  const [listError, setListError] = useState(false);
  const [valueError, setValueError] = useState(false);
  const listRequest = useRef(0);
  const valueRequest = useRef(0);
  const selectId = useId();

  const loadList = useCallback(async () => {
    const request = ++listRequest.current;
    setLoadingList(true);
    setListError(false);
    try {
      const result = await getStorageProviderSecretsApi();
      if (request === listRequest.current) setKeys(result);
    } catch (error) {
      if (request === listRequest.current) {
        if (axios.isAxiosError(error) && error.response?.status === 404) setKeys([]);
        else setListError(true);
      }
    } finally {
      if (request === listRequest.current) setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    void loadList();
    return () => {
      listRequest.current++;
      valueRequest.current++;
    };
  }, [loadList]);

  async function loadValue(key: string) {
    const request = ++valueRequest.current;
    setSelectedKey(key);
    setLoadingValue(true);
    setValueError(false);
    onChange(null);
    try {
      const config = parseStoredProvider(key, await getSecretApi(key));
      if (request === valueRequest.current) onChange(config);
    } catch {
      if (request === valueRequest.current) setValueError(true);
    } finally {
      if (request === valueRequest.current) setLoadingValue(false);
    }
  }

  return (
    <div className="mb-2 grid gap-2">
      <Label htmlFor={selectId}>Saved storage provider</Label>
      <Select value={selectedKey} onValueChange={(key) => void loadValue(key)} disabled={loadingList || listError || keys.length === 0}>
        <SelectTrigger id={selectId}>
          <SelectValue placeholder={loadingList ? "Loading providers..." : "Select a saved provider"} />
        </SelectTrigger>
        <SelectContent>
          {keys.map((key) => <SelectItem key={key} value={key}>{key}</SelectItem>)}
        </SelectContent>
      </Select>
      {!loadingList && !listError && keys.length === 0 && <p className="text-sm text-muted-foreground">No saved storage providers available.</p>}
      {loadingValue && <p role="status" className="text-sm text-muted-foreground">Loading provider...</p>}
      {listError && (
        <div role="alert" className="text-sm text-destructive">
          Failed to load storage providers.{" "}
          <Button type="button" variant="link" className="h-auto p-0" onClick={() => void loadList()}>Retry</Button>
        </div>
      )}
      {valueError && (
        <div role="alert" className="text-sm text-destructive">
          Failed to load a valid storage provider.{" "}
          <Button type="button" variant="link" className="h-auto p-0" onClick={() => void loadValue(selectedKey)}>Retry</Button>
        </div>
      )}
      <p className="text-xs text-muted-foreground">The provider credentials will be copied into the service configuration.</p>
    </div>
  );
}
