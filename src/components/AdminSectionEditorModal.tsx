"use client";

import { useState } from "react";
import { X, Save, Loader2, Code2, SlidersHorizontal, Plus, Trash2, AlertCircle } from "lucide-react";
import type {
  GasAccountInfo,
  HomeDb,
  House102SummaryInfo,
  HouseSummaryInfo,
  MeasurementEntry,
  NeighbourEntry,
  WagonRSummaryInfo,
} from "@/lib/types";

export type EditableSection =
  | "house104"
  | "house102"
  | "gas"
  | "appliances"
  | "wagonr";

interface AdminSectionEditorModalProps {
  section: EditableSection;
  db: HomeDb;
  onClose: () => void;
  onSaved: (updatedDb: HomeDb) => void;
}

const SECTION_TITLES: Record<EditableSection, string> = {
  house104: "Edit House O-104 Summary",
  house102: "Edit House O-102 Summary",
  gas: "Edit Gas Connection (HCG) Details",
  appliances: "Edit Measurements & Appliances",
  wagonr: "Edit Car — WagonR Details",
};

export function AdminSectionEditorModal({
  section,
  db,
  onClose,
  onSaved,
}: AdminSectionEditorModalProps) {
  const [jsonMode, setJsonMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Section drafts
  const [house104, setHouse104] = useState<HouseSummaryInfo>(
    structuredClone(db.houseSummary),
  );
  const [house102, setHouse102] = useState<House102SummaryInfo>(
    structuredClone(db.house102Summary),
  );
  const [gasAccount, setGasAccount] = useState<GasAccountInfo>(
    structuredClone(db.gasAccount),
  );
  const [measurements, setMeasurements] = useState<MeasurementEntry[]>(
    structuredClone(db.measurements),
  );
  const [wagonR, setWagonR] = useState<WagonRSummaryInfo>(
    structuredClone(db.wagonR),
  );

  // Quick-add states
  const [newNbFlat, setNewNbFlat] = useState("");
  const [newNbName, setNewNbName] = useState("");
  const [newNbNotes, setNewNbNotes] = useState("");

  const [newMeasGroup, setNewMeasGroup] =
    useState<MeasurementEntry["group"]>("appliances");
  const [newMeasLabel, setNewMeasLabel] = useState("");
  const [newMeasDims, setNewMeasDims] = useState("");
  const [newMeasNotes, setNewMeasNotes] = useState("");

  function getCurrentPayload(): Partial<HomeDb> {
    if (section === "house104") return { houseSummary: house104 };
    if (section === "house102") return { house102Summary: house102 };
    if (section === "gas") return { gasAccount };
    if (section === "appliances")
      return { measurements, appliancePurchases: db.appliancePurchases };
    return { wagonR };
  }

  const [rawJson, setRawJson] = useState(() =>
    JSON.stringify(getCurrentPayload(), null, 2),
  );

  function toggleJsonMode() {
    setError("");
    if (!jsonMode) {
      setRawJson(JSON.stringify(getCurrentPayload(), null, 2));
      setJsonMode(true);
    } else {
      try {
        const parsed = JSON.parse(rawJson) as Partial<HomeDb>;
        if (section === "house104" && parsed.houseSummary)
          setHouse104(parsed.houseSummary);
        if (section === "house102" && parsed.house102Summary)
          setHouse102(parsed.house102Summary);
        if (section === "gas" && parsed.gasAccount)
          setGasAccount(parsed.gasAccount);
        if (section === "appliances" && parsed.measurements)
          setMeasurements(parsed.measurements);
        if (section === "wagonr" && parsed.wagonR) setWagonR(parsed.wagonR);
        setJsonMode(false);
      } catch {
        setError("Invalid JSON syntax — fix before switching back to Form view.");
      }
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      let payload: Partial<HomeDb>;
      if (jsonMode) {
        try {
          payload = JSON.parse(rawJson) as Partial<HomeDb>;
        } catch {
          setError("Invalid JSON syntax. Please check commas and quotes.");
          setSaving(false);
          return;
        }
      } else {
        payload = getCurrentPayload();
      }

      const res = await fetch("/api/home", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as HomeDb & { error?: string };
      if (!res.ok) {
        setError(data.error || "Failed to save changes.");
        return;
      }
      onSaved(data);
      onClose();
    } catch {
      setError("Network error while saving.");
    } finally {
      setSaving(false);
    }
  }

  function addNeighbour() {
    if (!newNbFlat.trim() || !newNbName.trim()) return;
    const entry: NeighbourEntry = {
      id: `nb-${Date.now()}`,
      flat: newNbFlat.trim(),
      name: newNbName.trim(),
      notes: newNbNotes.trim() || undefined,
    };
    setHouse104((prev) => ({
      ...prev,
      neighbours: [...prev.neighbours, entry],
    }));
    setNewNbFlat("");
    setNewNbName("");
    setNewNbNotes("");
  }

  function addMeasurement() {
    if (!newMeasLabel.trim() || !newMeasDims.trim()) return;
    const entry: MeasurementEntry = {
      id: `m-${Date.now()}`,
      group: newMeasGroup,
      label: newMeasLabel.trim(),
      dimensions: newMeasDims.trim(),
      notes: newMeasNotes.trim() || undefined,
    };
    setMeasurements((prev) => [...prev, entry]);
    setNewMeasLabel("");
    setNewMeasDims("");
    setNewMeasNotes("");
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl my-6 overflow-hidden flex flex-col max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-5 py-4 border-b border-slate-200 bg-slate-50">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {SECTION_TITLES[section]}
            </h2>
            <p className="text-xs text-slate-500">
              Admin Editor — update any detail directly
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleJsonMode}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
              title="Switch between Form and Full JSON editor"
            >
              {jsonMode ? (
                <>
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Form
                </>
              ) : (
                <>
                  <Code2 className="h-3.5 w-3.5" />
                  Full JSON
                </>
              )}
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <form onSubmit={handleSave} className="flex flex-col flex-1 min-h-0">
          <div className="p-5 overflow-y-auto space-y-4 flex-1">
            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {jsonMode ? (
              <textarea
                rows={18}
                value={rawJson}
                onChange={(e) => setRawJson(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3.5 text-xs font-mono text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-none"
              />
            ) : section === "house104" ? (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Total Area
                    </label>
                    <input
                      value={house104.totalArea}
                      onChange={(e) =>
                        setHouse104({ ...house104, totalArea: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Room 01 Size
                    </label>
                    <input
                      value={house104.room01Size}
                      onChange={(e) =>
                        setHouse104({ ...house104, room01Size: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Car Parking
                    </label>
                    <input
                      value={house104.carParking}
                      onChange={(e) =>
                        setHouse104({ ...house104, carParking: e.target.value })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Two-Wheeler Parking
                    </label>
                    <input
                      value={house104.twoWheelerParking}
                      onChange={(e) =>
                        setHouse104({
                          ...house104,
                          twoWheelerParking: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Monthly Maintenance
                    </label>
                    <input
                      value={house104.maintenanceMonthly}
                      onChange={(e) =>
                        setHouse104({
                          ...house104,
                          maintenanceMonthly: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Vihara Club Wi-Fi
                    </label>
                    <input
                      value={house104.viharaClubWifi}
                      onChange={(e) =>
                        setHouse104({
                          ...house104,
                          viharaClubWifi: e.target.value,
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Gym Pass Valid From
                    </label>
                    <input
                      value={house104.gym.validFrom}
                      onChange={(e) =>
                        setHouse104({
                          ...house104,
                          gym: { ...house104.gym, validFrom: e.target.value },
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-600 mb-1">
                      Gym Pass Valid To
                    </label>
                    <input
                      value={house104.gym.validTo}
                      onChange={(e) =>
                        setHouse104({
                          ...house104,
                          gym: { ...house104.gym, validTo: e.target.value },
                        })
                      }
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                    />
                  </div>
                </div>

                {/* Neighbours Manager */}
                <div className="pt-2 border-t border-slate-200 space-y-2">
                  <div className="font-bold text-slate-800">
                    Known Neighbours ({house104.neighbours.length})
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      value={newNbFlat}
                      onChange={(e) => setNewNbFlat(e.target.value)}
                      placeholder="Flat (e.g. O-304)"
                      className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                    <input
                      value={newNbName}
                      onChange={(e) => setNewNbName(e.target.value)}
                      placeholder="Name"
                      className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                    />
                    <div className="flex gap-1">
                      <input
                        value={newNbNotes}
                        onChange={(e) => setNewNbNotes(e.target.value)}
                        placeholder="Note"
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={addNeighbour}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white cursor-pointer shrink-0"
                        title="Add neighbour"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="max-h-40 overflow-y-auto space-y-1.5">
                    {house104.neighbours.map((nb) => (
                      <div
                        key={nb.id}
                        className="flex items-center justify-between rounded-lg bg-slate-50 border border-slate-200 px-3 py-1.5"
                      >
                        <span>
                          <strong className="font-mono text-emerald-800">
                            {nb.flat}
                          </strong>{" "}
                          — {nb.name}
                          {nb.notes ? ` (${nb.notes})` : ""}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setHouse104({
                              ...house104,
                              neighbours: house104.neighbours.filter(
                                (x) => x.id !== nb.id,
                              ),
                            })
                          }
                          className="text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : section === "house102" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    Shifted Date
                  </label>
                  <input
                    value={house102.shiftedDate}
                    onChange={(e) =>
                      setHouse102({ ...house102, shiftedDate: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    Monthly Rent
                  </label>
                  <input
                    value={house102.monthlyRent}
                    onChange={(e) =>
                      setHouse102({ ...house102, monthlyRent: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    Pay Rent To
                  </label>
                  <input
                    value={house102.payTo}
                    onChange={(e) =>
                      setHouse102({ ...house102, payTo: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    Payment Window
                  </label>
                  <input
                    value={house102.paymentWindow}
                    onChange={(e) =>
                      setHouse102({
                        ...house102,
                        paymentWindow: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-600 mb-1">
                    Status
                  </label>
                  <input
                    value={house102.status}
                    onChange={(e) =>
                      setHouse102({ ...house102, status: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-600 mb-1">
                    Stay &amp; Rent Notes
                  </label>
                  <textarea
                    rows={3}
                    value={house102.notes}
                    onChange={(e) =>
                      setHouse102({ ...house102, notes: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
              </div>
            ) : section === "gas" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    Physical Meter Balance (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={gasAccount.physicalMeterBalance}
                    onChange={(e) =>
                      setGasAccount({
                        ...gasAccount,
                        physicalMeterBalance: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    HCG App Balance (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={gasAccount.appBalance}
                    onChange={(e) =>
                      setGasAccount({
                        ...gasAccount,
                        appBalance: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    Tariff (₹/SCM)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={gasAccount.tariffPerScm}
                    onChange={(e) =>
                      setGasAccount({
                        ...gasAccount,
                        tariffPerScm: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    Support Phone
                  </label>
                  <input
                    value={gasAccount.supportPhone}
                    onChange={(e) =>
                      setGasAccount({
                        ...gasAccount,
                        supportPhone: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-600 mb-1">
                    HCG Local Office Address
                  </label>
                  <input
                    value={gasAccount.officeAddress}
                    onChange={(e) =>
                      setGasAccount({
                        ...gasAccount,
                        officeAddress: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-600 mb-1">
                    Office Timings
                  </label>
                  <input
                    value={gasAccount.officeTimings}
                    onChange={(e) =>
                      setGasAccount({
                        ...gasAccount,
                        officeTimings: e.target.value,
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
              </div>
            ) : section === "appliances" ? (
              <div className="space-y-3 text-xs">
                <div className="font-bold text-slate-800">
                  Add New Measurement
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <select
                    value={newMeasGroup}
                    onChange={(e) =>
                      setNewMeasGroup(
                        e.target.value as MeasurementEntry["group"],
                      )
                    }
                    className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs bg-white"
                  >
                    <option value="appliances">Appliances</option>
                    <option value="furniture">Furniture</option>
                    <option value="vents">AC Vents</option>
                  </select>
                  <input
                    value={newMeasLabel}
                    onChange={(e) => setNewMeasLabel(e.target.value)}
                    placeholder="Item name"
                    className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                  />
                  <input
                    value={newMeasDims}
                    onChange={(e) => setNewMeasDims(e.target.value)}
                    placeholder='Dimensions e.g. 36" × 24"'
                    className="rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                  />
                  <div className="flex gap-1">
                    <input
                      value={newMeasNotes}
                      onChange={(e) => setNewMeasNotes(e.target.value)}
                      placeholder="Note"
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
                    />
                    <button
                      type="button"
                      onClick={addMeasurement}
                      className="px-2.5 py-2 rounded-lg bg-emerald-600 text-white cursor-pointer shrink-0"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5 max-h-60 overflow-y-auto pt-1">
                  {measurements.map((m, idx) => (
                    <div
                      key={m.id}
                      className="grid grid-cols-12 gap-1.5 items-center rounded-lg bg-slate-50 border border-slate-200 p-2"
                    >
                      <input
                        value={m.label}
                        onChange={(e) => {
                          const copy = [...measurements];
                          copy[idx] = { ...m, label: e.target.value };
                          setMeasurements(copy);
                        }}
                        className="col-span-5 rounded border border-slate-300 bg-white px-2 py-1 text-xs"
                      />
                      <input
                        value={m.dimensions}
                        onChange={(e) => {
                          const copy = [...measurements];
                          copy[idx] = { ...m, dimensions: e.target.value };
                          setMeasurements(copy);
                        }}
                        className="col-span-5 rounded border border-slate-300 bg-white px-2 py-1 text-xs font-mono"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setMeasurements(
                            measurements.filter((x) => x.id !== m.id),
                          )
                        }
                        className="col-span-2 flex justify-center text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-slate-500">
                  Tip: Switch to <strong>Full JSON</strong> above to also edit
                  Daikin AC purchase/installation rows.
                </p>
              </div>
            ) : (
              /* WagonR Form */
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    RC Valid Upto
                  </label>
                  <input
                    value={wagonR.rcValidUpto}
                    onChange={(e) =>
                      setWagonR({ ...wagonR, rcValidUpto: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    Bosch Membership Valid Upto
                  </label>
                  <input
                    value={wagonR.boschValidUpto}
                    onChange={(e) =>
                      setWagonR({ ...wagonR, boschValidUpto: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    PUC Certificate No.
                  </label>
                  <input
                    value={wagonR.puc.certificateNo}
                    onChange={(e) =>
                      setWagonR({
                        ...wagonR,
                        puc: { ...wagonR.puc, certificateNo: e.target.value },
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    PUC Valid Upto
                  </label>
                  <input
                    value={wagonR.puc.validUpto}
                    onChange={(e) =>
                      setWagonR({
                        ...wagonR,
                        puc: { ...wagonR.puc, validUpto: e.target.value },
                      })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-slate-600 mb-1">
                    Battery Summary
                  </label>
                  <input
                    value={wagonR.batterySummary}
                    onChange={(e) =>
                      setWagonR({ ...wagonR, batterySummary: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <p className="sm:col-span-2 text-[11px] text-slate-500">
                  Tip: Switch to <strong>Full JSON</strong> above to edit
                  individual insurance rows, timeline entries, or warranty notes
                  directly — or use <strong>Parse with AI</strong> below.
                </p>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-xs font-semibold text-white cursor-pointer"
            >
              {saving ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5" />
                  Save Changes
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
