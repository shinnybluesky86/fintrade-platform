// app/pages/verification.tsx
import type React from "react";
import { useEffect, useRef, useState } from "react";
import UserMenu from "@/components/user/avatarmenu";
import { FileText, FileX, ChevronsUpDown, Check } from "lucide-react";
import { Listbox } from "@headlessui/react";
import { useToast } from "@/hooks/use-toast";

const PUBLIC_KYC_BASE = "https://daimondrock-ai.com";

type PublicDoc = {
  _id: string;
  name: string;
  required: boolean;
  enabled: boolean;
  documentTypes: string[];
};

type UIItem = {
  doc: PublicDoc;
  selectedType: string;
  file: File | null;
  url: string | null;
};

const useIsDark = () => {
  const get = () =>
    document.documentElement.classList.contains("dark") ||
    localStorage.getItem("theme") === "dark" ||
    (!localStorage.getItem("theme") &&
      window.matchMedia?.("(prefers-color-scheme: dark)").matches);
  const [isDark, setIsDark] = useState<boolean>(() => get());
  useEffect(() => {
    const mql = window.matchMedia?.("(prefers-color-scheme: dark)");
    const update = () => setIsDark(get());
    mql?.addEventListener?.("change", update);
    const mo = new MutationObserver(update);
    mo.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    window.addEventListener("storage", update);
    return () => {
      mql?.removeEventListener?.("change", update);
      mo.disconnect();
      window.removeEventListener("storage", update);
    };
  }, []);
  return isDark;
};

const VerificationCenterPage: React.FC = () => {
  const isDark = useIsDark();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [items, setItems] = useState<UIItem[]>([]);
  const prevUrls = useRef<Record<string, string | null>>({});
  const { toast } = useToast();

  useEffect(() => {
    (async () => {
      const res = await fetch(`${PUBLIC_KYC_BASE}/api/kyc/public/docs`);
      const data = await res.json();
      const docs: PublicDoc[] = (data?.documents || []).filter(
        (d: PublicDoc) => d.enabled
      );
      const ui: UIItem[] = docs.map((d) => ({
        doc: d,
        selectedType: d.documentTypes[0] || "",
        file: null,
        url: null,
      }));
      setItems(ui);
    })();
    return () => {
      Object.values(prevUrls.current).forEach(
        (u) => u && URL.revokeObjectURL(u)
      );
    };
  }, []);

  const onPick = (idx: number, file: File | null) => {
    setItems((list) => {
      const next = [...list];
      const it = { ...next[idx] };
      if (prevUrls.current[it.doc._id]) {
        URL.revokeObjectURL(prevUrls.current[it.doc._id]!);
        prevUrls.current[it.doc._id] = null;
      }
      it.file = file;
      it.url = file ? URL.createObjectURL(file) : null;
      if (it.url) prevUrls.current[it.doc._id] = it.url;
      next[idx] = it;
      return next;
    });
  };

  const onSelectType = (idx: number, type: string) => {
    setItems((list) => {
      const next = [...list];
      next[idx] = { ...next[idx], selectedType: type };
      return next;
    });
  };

  const removePicked = (idx: number) => onPick(idx, null);

  const submitAll = async () => {
    if (!items.length) return;

    // basic validation: required docs must have file
    const missing = items.filter((i) => i.doc.required && !i.file);
    if (missing.length) {
      toast({
        title: "Missing required documents",
        description: `Please upload: ${missing.map((m) => m.doc.name).join(", ")}`,
        variant: "destructive",
      });
      return;
    }

    const fd = new FormData();
    const meta = items.map((i) => ({
      docId: i.doc._id,
      docName: i.doc.name,
      selectedType: i.selectedType || "",
      hasFile: !!i.file,
    }));

    meta.forEach((m) => {
      if (m.hasFile) {
        const file = items.find((x) => x.doc._id === m.docId)!.file!;
        fd.append("files", file, file.name);
      }
    });

    fd.append("items", JSON.stringify(meta));
    fd.append("name", localStorage.getItem("userName") || "");
    fd.append("email", localStorage.getItem("userEmail") || "");

    try {
      const token = localStorage.getItem("userToken");
      if (!token) {
        toast({
          title: "Authentication required",
          description: "No token found, please log in again.",
          variant: "destructive",
        });
        return;
      }

      const res = await fetch(`${PUBLIC_KYC_BASE}/api/user/kyc/submit`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: fd,
      });

      if (!res.ok) throw new Error(await res.text());

      toast({
        title: "Documents submitted",
        description: "Your documents have been sent for review.",
      });

      setItems((list) =>
        list.map((i) => ({
          ...i,
          file: null,
          url: null,
        }))
      );
      Object.values(prevUrls.current).forEach(
        (u) => u && URL.revokeObjectURL(u)
      );
      prevUrls.current = {};
    } catch (e: any) {
      toast({
        title: "Submission failed",
        description: e?.message || "Failed to submit documents.",
        variant: "destructive",
      });
    }
  };

  const UploadedLine: React.FC<{
    name: string;
    onPreview: () => void;
    onCancel: () => void;
  }> = ({ name, onPreview, onCancel }) => (
    <div className="mt-2 flex items-center justify-center gap-2 text-sm">
      <button
        type="button"
        className="text-gray-600 dark:text-white hover:opacity-80 leading-none"
        onClick={onCancel}
        title="Remove"
        aria-label="Remove file"
      >
        ×
      </button>
      <button
        type="button"
        className="text-green-600 dark:text-green-500 underline hover:opacity-80"
        onClick={onPreview}
        title="Preview"
      >
        {name}
      </button>
    </div>
  );

  const [preview, setPreview] = useState<{ url: string; name: string } | null>(
    null
  );

  return (
    <div className="flex min-h-screen bg-gray-50 dark:bg-black pt-8">
      <button
        className="lg:hidden fixed top-14 left-4 z-50 bg-yellow-500 px-3 py-1 rounded text-black font-semibold"
        onClick={() => setSidebarOpen(true)}
      >
        Menu
      </button>

      <aside
        className={`lg:ml-24 md:ml-24 fixed top-0 left-0 h-full w-64 transform bg-white dark:bg-black border border-gray-200 dark:border-neutral-800 z-50 transition-transform lg:translate-x-0 lg:relative lg:block ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="lg:hidden flex justify-end p-3 border-b border-gray-200 dark:border-neutral-800">
          <button
            className="text-gray-700 dark:text-gray-300 text-xl"
            onClick={() => setSidebarOpen(false)}
          >
            ×
          </button>
        </div>
        <UserMenu isDark={isDark} variant="sidebar" />
      </aside>

      <main className="flex-1 p-6 lg:px-6 lg:py-0 flex flex-col lg:flex-row gap-6">
        <div className="bg-white dark:bg-black rounded shadow p-6 lg:px-6 lg:pt-0 lg:pb-4 w-full max-w-3xl border-gray-200 dark:border-neutral-800">
          <h2 className="bg-white dark:bg-neutral-900 text-lg font-semibold text-gray-800 dark:text-gray-100 border-b border-gray-200 dark:border-neutral-800 px-4 py-2 mb-6 text-left">
            Account Verification
          </h2>

          {items.map((it, idx) => (
            <div key={it.doc._id} className={idx ? "mt-10" : ""}>
              <h3 className="font-semibold mb-2">
                {idx + 1}. {it.doc.name}{" "}
                {it.doc.required && <span className="text-red-500">*</span>}
              </h3>

              <label className="block text-sm font-medium mb-2">
                Document type
              </label>
              <Listbox
                value={it.selectedType}
                onChange={(v) => onSelectType(idx, v)}
                disabled={!it.doc.documentTypes.length}
              >
                <div className="relative mb-4">
                  <Listbox.Button className="w-full border border-gray-300 dark:border-neutral-700 rounded px-3 py-2 bg-white dark:bg-black text-gray-800 dark:text-neutral-200 flex justify-between items-center disabled:opacity-60">
                    {it.doc.documentTypes.length
                      ? it.selectedType || "Choose Your Option"
                      : "No options available"}
                    <ChevronsUpDown className="w-4 h-4 opacity-50" />
                  </Listbox.Button>
                  {!!it.doc.documentTypes.length && (
                    <Listbox.Options className="absolute mt-1 w-full bg-white dark:bg-black border border-gray-200 dark:border-neutral-700 rounded shadow-lg z-10">
                      {it.doc.documentTypes.map((opt) => (
                        <Listbox.Option
                          key={opt}
                          value={opt}
                          className={({ active }) =>
                            `cursor-pointer px-4 py-2 flex justify-between items-center ${
                              active
                                ? "bg-yellow-500 text-black"
                                : "text-gray-700 dark:text-gray-200"
                            }`
                          }
                        >
                          {opt}
                          {it.selectedType === opt && (
                            <Check className="w-4 h-4" />
                          )}
                        </Listbox.Option>
                      ))}
                    </Listbox.Options>
                  )}
                </div>
              </Listbox>

              <div className="border-2 border-dashed border-gray-400 dark:border-neutral-600 rounded-lg p-6 text-center text-gray-700 dark:text-neutral-300">
                <p className="mb-2">Upload Document Front Side</p>
                <label className="bg-yellow-500 hover:bg-yellow-600 text-black px-4 py-2 rounded cursor-pointer">
                  Select File
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    className="hidden"
                    onChange={(e) => onPick(idx, e.target.files?.[0] || null)}
                  />
                </label>

                {it.file?.name && (
                  <UploadedLine
                    name={it.file.name}
                    onPreview={() =>
                      it.url && setPreview({ url: it.url, name: it.file!.name })
                    }
                    onCancel={() => removePicked(idx)}
                  />
                )}
                <p className="text-xs mt-2">
                  Any image format jpg, jpeg, png, etc
                </p>
              </div>
            </div>
          ))}

          {/* Submit */}
          <div className="mt-10">
            <button
              onClick={submitAll}
              className="w-full bg-yellow-500 hover:bg-yellow-600 text-black font-semibold py-2 rounded disabled:opacity-70"
            >
              Submit Documents
            </button>
          </div>
        </div>

        {/* Right guide (unchanged) */}
        <aside className="rounded-lg p-6 max-w-sm w-full self-start shadow-md border border-gray-200 dark:border-neutral-700 bg-white text-gray-900 dark:bg-black dark:text-white">
          <h3 className="font-semibold mb-4">
            How to take a photo of your document
          </h3>
          <div className="flex gap-4 mb-6">
            <div className="flex-1 text-center">
              <div className="border-2 border-green-500 rounded-md p-2 mb-2 flex items-center justify-center h-20 bg-gray-100 dark:bg-gray-800">
                <FileText className="w-10 h-10 text-green-500" />
              </div>
              <p className="text-xs">Do</p>
            </div>
            <div className="flex-1 text-center">
              <div className="border-2 border-red-500 rounded-md p-2 mb-2 flex items-center justify-center h-20 bg-gray-100 dark:bg-gray-800 rotate-6">
                <FileX className="w-10 h-10 text-red-500" />
              </div>
              <p className="text-xs">Don’t</p>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
            <div>
              <h4 className="text-sm font-semibold mb-2">Do:</h4>
              <div className="text-xs space-y-1">
                <p>The photo should be clear and sharp.</p>
                <p>Details should be readable.</p>
                <p>The photo quality should be high or good.</p>
                <p>All four corners of the document should be visible.</p>
              </div>
            </div>
            <div>
              <h4 className="text-sm font-semibold mb-2">Don’t:</h4>
              <div className="text-xs space-y-1">
                <p>Avoid blurry and unfocused photos.</p>
                <p>Avoid unreadable details.</p>
                <p>Avoid poor photo quality, too dark or bright.</p>
                <p>Ensure all corners of the document are visible.</p>
              </div>
            </div>
          </div>
          <p className="text-xs text-gray-600 dark:text-gray-300 border-t border-gray-200 dark:border-neutral-700 pt-3">
            Please ensure that the document includes a clear and sharp photo of
            yourself, your full name, date of birth, and date of issue.
          </p>
        </aside>
      </main>

      {/* Preview modal */}
      {preview && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/60"
            onClick={() => setPreview(null)}
          />
          <div className="relative bg-white dark:bg-neutral-900 rounded-lg shadow-xl max-w-4xl w-[92%] md:w-[80%] max-h-[90vh] overflow-hidden z-[101]">
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 dark:border-neutral-800">
              <h4 className="text-sm font-semibold text-gray-800 dark:text-gray-100 truncate pr-3">
                {preview.name}
              </h4>
              <button
                onClick={() => setPreview(null)}
                className="text-gray-700 dark:text-gray-300 text-xl leading-none px-2"
              >
                ×
              </button>
            </div>
            <div className="w-full max-h-[80vh] overflow-auto flex items-center justify-center bg-neutral-50 dark:bg-neutral-950">
              {preview.name.toLowerCase().endsWith(".pdf") ? (
                <iframe
                  src={preview.url}
                  title={preview.name}
                  className="w-full h-[80vh]"
                />
              ) : (
                <img
                  src={preview.url}
                  alt={preview.name}
                  className="max-w-full h-auto"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VerificationCenterPage;
