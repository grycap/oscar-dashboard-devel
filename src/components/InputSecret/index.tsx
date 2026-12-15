import { useEffect, useId, useImperativeHandle, useRef, useState } from "react";
import { Anchor as PopoverAnchor } from "@radix-ui/react-popover";
import axios from "axios";
import { AlertCircle, CornerDownLeft, KeyRound, LoaderCircle, ShieldCheck } from "lucide-react";
import getSecretsApi from "@/api/secrets/getSecretsApi";
import { Button } from "@/components/ui/button";
import { Input, InputProps } from "@/components/ui/input";
import { Popover, PopoverContent } from "@/components/ui/popover";

export interface InputSecretProps extends Omit<InputProps, "value" | "defaultValue" | "onChange"> {
  value: string;
  onValueChange: (value: string) => void;
  ref?: React.Ref<HTMLInputElement>;
}

function InputSecret({ value, onValueChange, onKeyDown, ref, ...props }: InputSecretProps) {
    const [open, setOpen] = useState(false);
    const [keys, setKeys] = useState<string[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(false);
    const requestId = useRef(0);
    const inputRef = useRef<HTMLInputElement | null>(null);
    const menuRef = useRef<HTMLDivElement | null>(null);
    const restoreFocus = useRef(false);
    const optionRefs = useRef<(HTMLButtonElement | null)[]>([]);
    const popoverId = useId();

    useImperativeHandle(ref, () => {
      if (!inputRef.current) throw new Error("InputSecret input is not mounted");
      return inputRef.current;
    }, []);

    useEffect(() => () => { requestId.current++; }, []);

    useEffect(() => {
      if (!open) return;
      function closeOnOutsideClick(event: PointerEvent) {
        if (event.target instanceof Node && !menuRef.current?.contains(event.target)) {
          restoreFocus.current = false;
          requestId.current++;
          setOpen(false);
        }
      }
      document.addEventListener("pointerdown", closeOnOutsideClick, true);
      return () => document.removeEventListener("pointerdown", closeOnOutsideClick, true);
    }, [open]);

    async function loadSecrets() {
      const request = ++requestId.current;
      setLoading(true);
      setError(false);
      setKeys([]);
      try {
        const result = await getSecretsApi();
        if (request === requestId.current) setKeys(result);
      } catch (requestError) {
        if (request === requestId.current && !(axios.isAxiosError(requestError) && requestError.response?.status === 404)) {
          setError(true);
        }
      } finally {
        if (request === requestId.current) setLoading(false);
      }
    }

    function handleOpenChange(nextOpen: boolean) {
      if (!nextOpen) requestId.current++;
      setOpen(nextOpen);
    }

    function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
      onKeyDown?.(event);
      if (
        !props.readOnly && !props.disabled && !event.defaultPrevented && event.ctrlKey && !event.altKey && !event.metaKey &&
        !event.shiftKey && (event.key === " " || event.code === "Space")
      ) {
        event.preventDefault();
        event.stopPropagation();
        if (!event.repeat && !open) {
          setOpen(true);
          void loadSecrets();
        }
      }
    }

    function selectSecret(key: string) {
      onValueChange(`{{oscar.${key}}}`);
      restoreFocus.current = true;
      handleOpenChange(false);
    }

    function handleMenuKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
      if (props.disabled || props.readOnly || keys.length === 0) return;

      const current = optionRefs.current.findIndex((option) => option === document.activeElement);
      let next: number;
      if (event.key === "Home") next = 0;
      else if (event.key === "End") next = keys.length - 1;
      else if (event.key === "ArrowDown") next = current < 0 ? 0 : (current + 1) % keys.length;
      else next = current < 0 ? keys.length - 1 : (current - 1 + keys.length) % keys.length;

      event.preventDefault();
      event.stopPropagation();
      optionRefs.current[next]?.focus();
    }

    return (
      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverAnchor asChild>
          <div className="flex items-center gap-2" style={{ width: props.width, flex: props.flex }}>
            <Input
              {...props}
              ref={inputRef}
              value={value}
              onChange={(event) => onValueChange(event.target.value)}
              onKeyDown={handleKeyDown}
              aria-haspopup="dialog"
              aria-keyshortcuts="Control+Space"
              aria-expanded={open}
              aria-controls={open ? popoverId : undefined}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-6 w-6 shrink-0 text-muted-foreground"
              aria-label="Secret selection shortcut"
              tooltipLabel="Press Ctrl+Space in the input to select a secret."
            >
              <AlertCircle size={16} aria-hidden="true" />
            </Button>
          </div>
        </PopoverAnchor>
        <PopoverContent
          ref={menuRef}
          id={popoverId}
          align="start"
          side="top"
          className="w-80 max-w-[calc(100vw-2rem)] max-h-[var(--radix-popover-content-available-height)] overflow-y-auto p-0"
          aria-label="Select a secret"
          onKeyDown={handleMenuKeyDown}
          onEscapeKeyDown={() => { restoreFocus.current = true; }}
          onCloseAutoFocus={(event) => {
            if (restoreFocus.current) {
              event.preventDefault();
              inputRef.current?.focus();
              restoreFocus.current = false;
            }
          }}
        >
          <div className="flex items-start gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300">
              <KeyRound size={16} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h4 className="text-sm font-semibold">Select a secret</h4>
              <p className="mt-0.5 text-xs text-muted-foreground">Insert a reference to an existing key.</p>
            </div>
          </div>
          <div className="p-2">
            {loading ? (
              <p role="status" className="flex items-center gap-2 px-2 py-3 text-sm text-muted-foreground">
                <LoaderCircle size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true" />
                Loading secrets...
              </p>
            ) : error ? (
              <div role="alert" className="grid gap-2 px-2 py-2 text-sm text-destructive">
                <span className="flex items-center gap-2"><AlertCircle size={16} aria-hidden="true" />Failed to load secrets.</span>
                <Button type="button" variant="outline" size="sm" className="w-fit" onClick={() => void loadSecrets()}>Retry</Button>
              </div>
            ) : keys.length === 0 ? (
              <p className="px-2 py-3 text-sm text-muted-foreground">No secrets available.</p>
            ) : (
              <div className="grid max-h-60 gap-0.5 overflow-y-auto" aria-label="Available secrets">
                {keys.map((key, index) => (
                  <Button key={key} ref={(element) => { optionRefs.current[index] = element; }} type="button" variant="ghost" disabled={props.readOnly || props.disabled} className="group h-auto min-h-9 w-full justify-start gap-2.5 whitespace-normal px-2 py-2 text-left font-normal focus:bg-slate-100 focus:text-slate-900 focus:ring-2 focus:ring-inset focus:ring-slate-400 dark:focus:bg-slate-800 dark:focus:text-slate-50 dark:focus:ring-slate-500" onClick={() => selectSecret(key)}>
                    <KeyRound size={15} className="shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span className="min-w-0 flex-1 break-all">{key}</span>
                    <CornerDownLeft size={14} className="shrink-0 text-muted-foreground opacity-0 group-hover:opacity-100 group-focus:opacity-100" aria-hidden="true" />
                  </Button>
                ))}
              </div>
            )}
          </div>
          <div className="flex items-center gap-1.5 border-t border-slate-200 px-4 py-2 text-xs text-muted-foreground dark:border-slate-800">
            <ShieldCheck size={14} aria-hidden="true" />
            Only secret names are shown
          </div>
        </PopoverContent>
      </Popover>
    );
}

export default InputSecret;
