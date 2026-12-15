import { useRef, useState } from "react";
import { Plus } from "lucide-react";
import createSecretApi from "@/api/secrets/createSecretApi";
import updateSecretApi from "@/api/secrets/updateSecretApi";
import AWSProvider, { AWSProviderFormRef } from "@/components/StorageSelectForm/components/AWSProvider";
import MinIOProvider, { MinIOProviderFormRef } from "@/components/StorageSelectForm/components/MinIOProvider";
import WebdavProvider, { WebdavProviderFormRef } from "@/components/StorageSelectForm/components/WebDavProvider";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { alert } from "@/lib/alert";

type StorageProvider = "minio" | "s3" | "webdav";

interface SecretFormDialogProps {
  open: boolean;
  editingKey: string | null;
  onOpenChange: (open: boolean) => void;
  onSaved: () => Promise<void>;
}

export default function SecretFormDialog({ open, editingKey, onOpenChange, onSaved }: SecretFormDialogProps) {
  const [saving, setSaving] = useState(false);

  function handleOpenChange(nextOpen: boolean) {
    if (!saving) onOpenChange(nextOpen);
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="mainGreen" className="gap-2" disabled={saving}>
          <Plus size={20} /> New
        </Button>
      </DialogTrigger>
      {open && (
        <DialogContent className="w-[calc(100%-2rem)] max-h-[90vh] sm:max-w-[600px] gap-4 flex flex-col">
          <DialogHeader>
            <DialogTitle>{editingKey !== null ? "Edit Secret" : "New Secret"}</DialogTitle>
          </DialogHeader>
          <hr />
          <SecretForm
            editingKey={editingKey}
            saving={saving}
            setSaving={setSaving}
            onClose={() => onOpenChange(false)}
            onSaved={onSaved}
          />
        </DialogContent>
      )}
    </Dialog>
  );
}

interface SecretFormProps {
  editingKey: string | null;
  saving: boolean;
  setSaving: (saving: boolean) => void;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

function SecretForm({ editingKey, saving, setSaving, onClose, onSaved }: SecretFormProps) {
  const [key, setKey] = useState(editingKey ?? "");
  const [value, setValue] = useState("");
  const [formMode, setFormMode] = useState<"secret" | "storage">("secret");
  const [provider, setProvider] = useState<StorageProvider | "">("");
  const awsRef = useRef<AWSProviderFormRef>(null);
  const minioRef = useRef<MinIOProviderFormRef>(null);
  const webdavRef = useRef<WebdavProviderFormRef>(null);

  function changeFormMode(mode: "secret" | "storage") {
    if (mode === formMode) return;
    if (mode === "secret") {
      setProvider("");
    }
    setFormMode(mode);
  }

  async function saveSecret(event: React.FormEvent) {
    event.preventDefault();
    if (!key.trim() || saving) return;
    let secretValue = value;
    let secretKey = key;
    if (formMode === "storage") {
      if (!provider) {
        alert.error("Select a storage provider");
        return;
      }
      const providerForm = provider === "s3" ? awsRef.current : provider === "minio" ? minioRef.current : webdavRef.current;
      if (!providerForm || !providerForm.validate()) {
        alert.error("Please fill in all required storage provider fields");
        return;
      }
      secretValue = JSON.stringify(providerForm.getProviderConfig());
      secretKey = `st-${provider}-${key}`;
    }
    setSaving(true);
    try {
      if (editingKey !== null) {
        await updateSecretApi(editingKey, secretValue);
      } else {
        await createSecretApi(secretKey, secretValue);
      }
      onClose();
      alert.success(editingKey !== null ? "Secret updated" : "Secret created");
      await onSaved();
    } catch {
      alert.error(editingKey !== null ? "Failed to update secret" : "Failed to create secret");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="flex flex-col gap-4 min-h-0" onSubmit={saveSecret}>
      <div className="grid gap-2 overflow-y-auto">
        {editingKey === null && (
          <div className="grid gap-2">
            <Label htmlFor="secret-type">Secret Type</Label>
            <Select value={formMode} onValueChange={(next) => {
              if (next === "secret" || next === "storage") changeFormMode(next);
            }} disabled={saving}>
              <SelectTrigger id="secret-type"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="secret">Secret</SelectItem>
                <SelectItem value="storage">Storage provider</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}
        <div className="grid gap-2">
          <Label htmlFor="secret-key">Key</Label>
          {formMode === "storage" ? (
            <div className="flex items-stretch">
              <span id="secret-key-prefix" className="flex items-center rounded-l-md border border-r-0 border-input bg-muted px-3 text-sm text-muted-foreground">
                {provider ? `st-${provider}-` : "st-"}
              </span>
              <Input id="secret-key" className="rounded-l-none" aria-describedby="secret-key-prefix" value={key} onChange={(event) => setKey(event.target.value)} disabled={saving} required />
            </div>
          ) : (
            <Input id="secret-key" value={key} onChange={(event) => setKey(event.target.value)} disabled={editingKey !== null || saving} required />
          )}
        </div>
        {formMode === "storage" ? (
          <div className="grid gap-2">
            <Label htmlFor="secret-provider">Storage Provider</Label>
            <Select value={provider} onValueChange={(next) => {
              if (next === "minio" || next === "s3" || next === "webdav") setProvider(next);
            }} disabled={saving}>
              <SelectTrigger id="secret-provider"><SelectValue placeholder="Select a provider" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="minio">MinIO External</SelectItem>
                <SelectItem value="webdav">WebDAV</SelectItem>
                <SelectItem value="s3">Amazon S3</SelectItem>
              </SelectContent>
            </Select>
            <fieldset disabled={saving}>
              {provider === "s3" && <AWSProvider ref={awsRef} region="" access_key="" secret_key="" />}
              {provider === "minio" && <MinIOProvider ref={minioRef} endpoint="" region="" access_key="" secret_key="" verify={true} />}
              {provider === "webdav" && <WebdavProvider ref={webdavRef} hostname="" login="" password="" />}
            </fieldset>
          </div>
        ) : (
          <div className="grid gap-2">
            <Label htmlFor="secret-value">Value</Label>
            <Input id="secret-value" type="password" autoComplete="new-password" value={value} onChange={(event) => setValue(event.target.value)} disabled={saving} />
          </div>
        )}
      </div>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onClose} disabled={saving}>Cancel</Button>
        <Button type="submit" disabled={!key.trim() || saving}>{saving ? "Saving..." : editingKey !== null ? "Update" : "Create"}</Button>
      </div>
    </form>
  );
}
