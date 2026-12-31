"use client";

import { useEffect, useState } from "react";
import {
  KeyRound,
  Eye,
  EyeOff,
  Copy,
  Check,
  Plus,
  Trash2,
  ExternalLink,
  ShieldAlert,
  Pencil,
} from "lucide-react";
import type { UserRole, VaultItem } from "@/lib/types";

interface VaultTabProps {
  role: UserRole;
}

export function VaultTab({ role }: VaultTabProps) {
  const isAdmin = role === "admin";
  const [items, setItems] = useState<VaultItem[]>([]);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [label, setLabel] = useState("");
  const [category, setCategory] = useState<VaultItem["category"]>("gas");
  const [url, setUrl] = useState("");
  const [username, setUsername] = useState("");
  const [secret, setSecret] = useState("");
  const [notes, setNotes] = useState("");

  async function loadVault() {
    const res = await fetch("/api/vault");
    if (res.ok) {
      const data = (await res.json()) as { items: VaultItem[] };
      setItems(data.items);
    }
  }

  useEffect(() => {
    loadVault();
  }, [role]);

  function copyVal(key: string, val: string) {
    navigator.clipboard.writeText(val);
    setCopiedId(key);
    setTimeout(() => setCopiedId(null), 1600);
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/vault", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: editingId || undefined,
        label,
        category,
        url,
        username,
        secret,
        notes,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { items: VaultItem[] };
      setItems(data.items);
      setEditingId(null);
      setLabel("");
      setUrl("");
      setUsername("");
      setSecret("");
      setNotes("");
      setShowForm(false);
    }
  }

  function startEdit(item: VaultItem) {
    setEditingId(item.id);
    setLabel(item.label);
    setCategory(item.category);
    setUrl(item.url || "");
    setUsername(item.username);
    setSecret(item.secret);
    setNotes(item.notes || "");
    setShowForm(true);
  }

  async function handleDelete(id: string) {
    if (!confirm("Remove this credential from the encrypted vault?")) return;
    const res = await fetch(`/api/vault?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const data = (await res.json()) as { items: VaultItem[] };
      setItems(data.items);
    }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center">
            <KeyRound className="h-5 w-5 text-amber-600" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Encrypted Credential Vault
            </h2>
            <p className="text-xs text-slate-500">
              Stored with AES-256-GCM encryption (never exposed in Git)
            </p>
          </div>
        </div>
        {isAdmin && (
          <button
            onClick={() => {
              setEditingId(null);
              setLabel("");
              setCategory("gas");
              setUrl("");
              setUsername("");
              setSecret("");
              setNotes("");
              setShowForm(!showForm);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Credential
          </button>
        )}
      </div>

      {!isAdmin && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 flex items-center gap-2.5 text-xs text-amber-900">
          <ShieldAlert className="h-4 w-4 text-amber-600 shrink-0" />
          <span>
            You are in <strong>Family Mode</strong>. Passwords are hidden —
            switch to <strong>Admin Mode</strong> in the top bar to reveal, add,
            or edit credentials.
          </span>
        </div>
      )}

      {showForm && isAdmin && (
        <form
          onSubmit={handleAdd}
          className="rounded-2xl border border-amber-200 bg-white p-5 shadow-sm grid grid-cols-1 sm:grid-cols-2 gap-3"
        >
          <input
            required
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Label (e.g. HCG Portal, Wi-Fi, Electricity App)"
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          />
          <select
            value={category}
            onChange={(e) =>
              setCategory(e.target.value as VaultItem["category"])
            }
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          >
            <option value="gas">Gas</option>
            <option value="electricity">Electricity</option>
            <option value="internet">Wi-Fi / Internet</option>
            <option value="society">Society / MyGate</option>
            <option value="other">Other</option>
          </select>
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Portal URL (optional)"
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          />
          <input
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Username / BP No / Phone"
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          />
          <input
            required
            value={secret}
            onChange={(e) => setSecret(e.target.value)}
            placeholder="Password / PIN"
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          />
          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Notes (optional)"
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
          />
          <div className="sm:col-span-2 flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
            >
              Encrypt &amp; Save
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {items.map((item) => (
          <div
            key={item.id}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  {item.category}
                </span>
                <h3 className="text-sm font-bold text-slate-900 mt-1.5">
                  {item.label}
                </h3>
              </div>
              <div className="flex items-center gap-1">
                {item.url && (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noreferrer"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-slate-100"
                    title="Open Portal"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
                {isAdmin && (
                  <>
                    <button
                      onClick={() => startEdit(item)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 cursor-pointer"
                      title="Edit credential"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                      title="Delete credential"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-200 px-3 py-2">
                <div>
                  <div className="text-[10px] text-slate-500">Username / ID</div>
                  <div className="font-mono font-semibold text-slate-900">
                    {item.username}
                  </div>
                </div>
                <button
                  onClick={() => copyVal(`${item.id}-u`, item.username)}
                  className="p-1.5 text-slate-400 hover:text-slate-800 cursor-pointer"
                >
                  {copiedId === `${item.id}-u` ? (
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-slate-50 border border-slate-200 px-3 py-2">
                <div>
                  <div className="text-[10px] text-slate-500">
                    Password / Secret
                  </div>
                  <div className="font-mono font-semibold text-slate-900">
                    {isAdmin && revealed[item.id] ? item.secret : "••••••••••••"}
                  </div>
                </div>
                {isAdmin && (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() =>
                        setRevealed((r) => ({ ...r, [item.id]: !r[item.id] }))
                      }
                      className="p-1.5 text-slate-400 hover:text-slate-800 cursor-pointer"
                    >
                      {revealed[item.id] ? (
                        <EyeOff className="h-3.5 w-3.5" />
                      ) : (
                        <Eye className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      onClick={() => copyVal(`${item.id}-s`, item.secret)}
                      className="p-1.5 text-slate-400 hover:text-slate-800 cursor-pointer"
                    >
                      {copiedId === `${item.id}-s` ? (
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {item.notes && (
              <p className="text-[11px] text-slate-500">{item.notes}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
