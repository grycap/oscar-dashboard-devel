import { useId, useState } from "react";
import { ChevronRight } from "lucide-react";

interface ConnectionCredentialsProps {
  hasErrors: boolean;
  children: React.ReactNode;
}

export default function ConnectionCredentials({ hasErrors, children }: ConnectionCredentialsProps) {
  const [open, setOpen] = useState(false);
  const contentId = useId();

  return (
    <div className={`border rounded-xl bg-slate-50 mt-3 ${hasErrors ? "border-red-500" : "border-slate-200"}`}>
      <button
        type="button"
        className="flex w-full items-center gap-1 rounded-xl px-4 py-3 text-left text-sm font-medium text-slate-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        aria-expanded={open}
        aria-controls={contentId}
        onClick={() => setOpen((current) => !current)}
      >
        <ChevronRight size={16} className={`transition-transform duration-200 motion-reduce:transition-none ${open ? "rotate-90" : ""}`} />
        Connection Credentials
      </button>
      <div
        id={contentId}
        aria-hidden={!open}
        className={`grid transition-[grid-template-rows,visibility] duration-200 ease-in-out motion-reduce:transition-none ${open ? "visible grid-rows-[1fr]" : "invisible grid-rows-[0fr]"}`}
      >
        <div className="min-h-0 overflow-hidden">
          <div className="px-4 pb-4">{children}</div>
        </div>
      </div>
    </div>
  );
}
