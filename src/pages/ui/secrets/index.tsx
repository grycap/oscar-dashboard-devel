import { useCallback, useEffect, useRef, useState } from "react";
import { Eye, EyeOff, LoaderPinwheel, Pencil, Trash } from "lucide-react";
import axios from "axios";
import deleteSecretApi from "@/api/secrets/deleteSecretApi";
import getSecretsApi, { getSecretApi } from "@/api/secrets/getSecretsApi";
import DeleteDialog from "@/components/DeleteDialog";
import GenericTable from "@/components/Table";
import GenericTopbar from "@/components/Topbar";
import SecretFormDialog from "./components/SecretFormDialog";
import { Button } from "@/components/ui/button";
import OscarColors from "@/styles";
import { alert } from "@/lib/alert";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { errorMessage } from "@/lib/error";

interface SecretRow {
  key: string;
}

export default function SecretsView() {
  const [secrets, setSecrets] = useState<SecretRow[]>([]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [revealing, setRevealing] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [itemsToDelete, setItemsToDelete] = useState<SecretRow[]>([]);
  const [formOpen, setFormOpen] = useState(false);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const generation = useRef(0);

  const refresh = useCallback(async () => {
    const request = ++generation.current;
    setValues({});
    setRevealing(new Set());
    setLoading(true);
    setLoadError(false);
    try {
      const keys = await getSecretsApi();
      if (request === generation.current) {
        setSecrets(keys.map((secretKey) => ({ key: secretKey })));
      }
    } catch (error) {
      if (request === generation.current) {
        if (axios.isAxiosError(error) && error.response?.status === 404) {
          setSecrets([]);
        } else {
          setLoadError(true);
        }
      }
    } finally {
      if (request === generation.current) setLoading(false);
    }
  }, []);

  useEffect(() => () => { generation.current++; }, []);

  async function toggleValue(secretKey: string) {
    if (Object.prototype.hasOwnProperty.call(values, secretKey)) {
      setValues((current) => {
        const next = { ...current };
        delete next[secretKey];
        return next;
      });
      return;
    }
    const request = generation.current;
    setRevealing((current) => new Set(current).add(secretKey));
    try {
      const secretValue = await getSecretApi(secretKey);
      if (request === generation.current) {
        setValues((current) => ({ ...current, [secretKey]: secretValue }));
      }
    } catch (error) {
      if (request === generation.current) alert.error(errorMessage(error));
    } finally {
      if (request === generation.current) {
        setRevealing((current) => {
          const next = new Set(current);
          next.delete(secretKey);
          return next;
        });
      }
    }
  }

  async function deleteSecrets() {
    const results = await Promise.allSettled(itemsToDelete.map((item) => deleteSecretApi(item.key)));
    const failed = results.filter((result) => result.status === "rejected").length;
    if (failed) {
      alert.error(`Failed to delete ${failed} of ${results.length} secrets`);
    } else {
      alert.success(results.length === 1 ? "Secret deleted" : "Secrets deleted");
    }
    await refresh();
  }

  return (
    <div className="flex flex-1 flex-col min-w-0">
      <GenericTopbar defaultHeader={{ title: "Secrets", linkTo: "/ui/secrets" }} refresher={refresh}>
        <div className="flex justify-end">
          <SecretFormDialog
            open={formOpen}
            editingKey={editingKey}
            onOpenChange={(open) => {
              if (open) setEditingKey(null);
              setFormOpen(open);
            }}
            onSaved={refresh}
          />
        </div>
      </GenericTopbar>
      <DeleteDialog isOpen={itemsToDelete.length > 0} onClose={() => setItemsToDelete([])} onDelete={deleteSecrets} itemNames={itemsToDelete.map((item) => item.key)} />
      {loading ? (
        <div className="flex flex-1 items-center justify-center" role="status" aria-label="Loading secrets">
          <LoaderPinwheel className="animate-spin" size={60} color={OscarColors.Green3} />
        </div>
      ) : loadError ? (
        <Alert variant="destructive" className="m-4 w-auto">
          <AlertTitle>Failed to load secrets</AlertTitle>
          <AlertDescription>Try refreshing the list.</AlertDescription>
        </Alert>
      ) : (
        <GenericTable<SecretRow>
          idKey="key"
          data={secrets}
          columns={[
            { header: "Key", accessor: "key", sortBy: "key" },
            { header: "Value", accessor: (row) => Object.prototype.hasOwnProperty.call(values, row.key) ? values[row.key] : "••••••••", sortBy: "key" },
          ]}
          actions={[
            { button: (row) => {
              const visible = Object.prototype.hasOwnProperty.call(values, row.key);
              return (
                <Button variant="link" size="icon" aria-label={`${visible ? "Hide" : "Reveal"} value for ${row.key}`} title={visible ? "Hide value" : "Reveal value"} disabled={revealing.has(row.key)} onClick={() => void toggleValue(row.key)}>
                  {visible ? <EyeOff size={20} /> : <Eye size={20} />}
                </Button>
              );
            } },
            { button: (row) => (
              <Button variant="link" size="icon" aria-label={`Edit ${row.key}`} title="Edit secret" onClick={() => { setEditingKey(row.key); setFormOpen(true); }}>
                <Pencil size={20} />
              </Button>
            ) },
            { button: (row) => (
              <Button variant="link" size="icon" aria-label={`Delete ${row.key}`} title="Delete secret" onClick={() => setItemsToDelete([row])}>
                <Trash color={OscarColors.Red} />
              </Button>
            ) },
          ]}
          bulkActions={[
            { button: (items) => <Button variant="destructive" onClick={() => setItemsToDelete(items)}><Trash className="w-4 h-4 mr-2" />Delete secrets</Button> },
          ]}
        />
      )}
    </div>
  );
}
