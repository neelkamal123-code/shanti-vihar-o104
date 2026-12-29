"use client";

import { useState } from "react";
import {
  Home,
  Car,
  Bike,
  Wifi,
  IndianRupee,
  ExternalLink,
  Copy,
  Check,
  Users,
  Building2,
  Maximize2,
  Search,
  Dumbbell,
  Image as ImageIcon,
  ArrowRight,
} from "lucide-react";
import type { HomeDb, UserRole } from "@/lib/types";
import { SectionAdminPanel } from "./SectionAdminPanel";

interface HouseSummaryTabProps {
  db: HomeDb;
  role: UserRole;
  onDbChange: (db: HomeDb) => void;
  onOpenLightbox: (url: string) => void;
  onOpenO104Images: () => void;
}

export function HouseSummaryTab({
  db,
  role,
  onDbChange,
  onOpenLightbox,
  onOpenO104Images,
}: HouseSummaryTabProps) {
  const { houseSummary, homeInfo } = db;
  const { gym } = houseSummary;
  const [copiedWifi, setCopiedWifi] = useState(false);
  const [neighbourQuery, setNeighbourQuery] = useState("");

  function copyWifi() {
    navigator.clipboard.writeText(houseSummary.viharaClubWifi);
    setCopiedWifi(true);
    setTimeout(() => setCopiedWifi(false), 1800);
  }

  const filteredNeighbours = houseSummary.neighbours.filter((n) => {
    const q = neighbourQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      n.flat.toLowerCase().includes(q) ||
      n.name.toLowerCase().includes(q) ||
      (n.notes || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="h-12 w-12 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
            <Home className="h-6 w-6 text-amber-600" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-slate-900">
                O-104 {homeInfo.society} — House Summary
              </h2>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                {homeInfo.sector}, {homeInfo.city} • {homeInfo.pinCode}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Flat area specs, parking slots, Vihara Fitness Centre gym pass,
              club Wi-Fi, maintenance, bills portal &amp; known neighbours
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={onOpenO104Images}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white transition cursor-pointer shadow-sm"
          >
            <ImageIcon className="h-3.5 w-3.5" />
            O-104 Flat Photos
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          <a
            href={houseSummary.billsSiteUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 px-3.5 py-2 text-xs font-semibold text-emerald-800 transition shrink-0"
          >
            Society Bills (Liberty Online)
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {/* Flat Area Grid */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <Maximize2 className="h-4 w-4 text-emerald-600" />
          <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
            Flat Area &amp; Layout
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5">
            <div className="text-[11px] font-semibold text-emerald-800">
              Total Area
            </div>
            <div className="text-lg font-bold text-slate-900 mt-1">
              {houseSummary.totalArea}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="text-[11px] font-semibold text-slate-600">
              Carpet Area (with Balcony)
            </div>
            <div className="text-lg font-bold text-slate-900 mt-1">
              {houseSummary.carpetWithBalcony}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="text-[11px] font-semibold text-slate-600">
              Carpet Area (without Balcony)
            </div>
            <div className="text-lg font-bold text-slate-900 mt-1">
              {houseSummary.carpetWithoutBalcony}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <div className="text-[11px] font-semibold text-slate-600">
              Common Area
            </div>
            <div className="text-base font-bold text-slate-900 mt-1">
              {houseSummary.commonArea}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
          <span className="text-slate-500 font-medium">Room 01 Size:</span>
          <span className="rounded-lg bg-indigo-50 border border-indigo-200 px-2.5 py-1 font-semibold text-indigo-800">
            {houseSummary.room01Size}
          </span>
          {houseSummary.extraDimensions.map((dim) => (
            <span
              key={dim}
              className="rounded-lg bg-slate-100 border border-slate-200 px-2.5 py-1 font-mono text-slate-700"
            >
              {dim}
            </span>
          ))}
        </div>
      </div>

      {/* Parking, Maintenance & Club Wi-Fi */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Car className="h-4 w-4 text-sky-600" />
            Car Parking
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1.5 font-mono">
            {houseSummary.carParking}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <Bike className="h-4 w-4 text-emerald-600" />
            Two-Wheeler Parking
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1.5 font-mono">
            {houseSummary.twoWheelerParking}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
            <IndianRupee className="h-4 w-4 text-amber-600" />
            Monthly Maintenance
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-1.5">
            {houseSummary.maintenanceMonthly}
          </div>
        </div>

        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-xs font-semibold text-indigo-800">
              <Wifi className="h-4 w-4 text-indigo-600" />
              Vihara Club Wi-Fi
            </span>
            <button
              onClick={copyWifi}
              className="p-1 rounded-md hover:bg-indigo-100 text-indigo-700 cursor-pointer"
              title="Copy Wi-Fi password"
            >
              {copiedWifi ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
          <div className="text-lg font-bold text-slate-900 mt-1.5 font-mono">
            {houseSummary.viharaClubWifi}
          </div>
        </div>
      </div>

      {/* Vihara Fitness Centre (Gym) Details Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center">
              <Dumbbell className="h-4 w-4 text-rose-600" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {gym.centreName} — Gym Membership &amp; Fee Structure
              </h3>
              <p className="text-xs text-slate-500">{gym.location}</p>
            </div>
          </div>
          <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 w-fit">
            Pass ID: {gym.passId} • {gym.category}
          </span>
        </div>

        {/* Member Pass Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
            <div className="text-slate-500">Member</div>
            <div className="font-bold text-slate-900 mt-0.5">
              {gym.memberName} (Age {gym.age})
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
            <div className="text-slate-500">Flat No.</div>
            <div className="font-bold text-slate-900 mt-0.5">{gym.flatNo}</div>
          </div>
          <div className="rounded-xl bg-emerald-50/60 border border-emerald-200 p-3">
            <div className="text-emerald-800">Valid From</div>
            <div className="font-bold text-slate-900 mt-0.5 font-mono">
              {gym.validFrom}
            </div>
          </div>
          <div className="rounded-xl bg-amber-50/60 border border-amber-200 p-3">
            <div className="text-amber-800">Valid To</div>
            <div className="font-bold text-slate-900 mt-0.5 font-mono">
              {gym.validTo}
            </div>
          </div>
        </div>

        {/* Fee Structure Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-3.5 py-2.5 font-bold">Member</th>
                <th className="px-3.5 py-2.5 font-bold">Monthly</th>
                <th className="px-3.5 py-2.5 font-bold">Quarterly</th>
                <th className="px-3.5 py-2.5 font-bold">Half-Yearly</th>
                <th className="px-3.5 py-2.5 font-bold">Yearly</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-slate-800">
              {gym.fees.map((row) => (
                <tr key={row.memberType} className="hover:bg-slate-50/60">
                  <td className="px-3.5 py-2.5 font-bold">{row.memberType}</td>
                  <td className="px-3.5 py-2.5">{row.monthly}</td>
                  <td className="px-3.5 py-2.5">{row.quarterly}</td>
                  <td className="px-3.5 py-2.5">{row.halfYearly}</td>
                  <td className="px-3.5 py-2.5">{row.yearly}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <p className="text-[11px] text-slate-500">
            <strong>{gym.offerHeading}:</strong> {gym.offerNote}
          </p>
          <div className="flex gap-2 shrink-0">
            {gym.images.map((imgUrl, idx) => (
              <button
                key={imgUrl}
                onClick={() => onOpenLightbox(imgUrl)}
                className="group relative h-14 w-20 rounded-lg overflow-hidden border border-slate-300 hover:border-rose-400 bg-white cursor-pointer"
                title="View gym photo"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imgUrl}
                  alt={`Gym photo ${idx + 1}`}
                  className="h-full w-full object-cover group-hover:scale-105 transition"
                />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Universal Admin Upload / Note / PDF / AI Parse Panel for House O-104 */}
      <SectionAdminPanel
        section="house104"
        sectionLabel="House O-104 (Construction, Society & General Notes)"
        db={db}
        role={role}
        onDbChange={onDbChange}
        onOpenLightbox={onOpenLightbox}
      />

      {/* Known Neighbours & Society Projects */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-emerald-600" />
              <h3 className="text-base font-bold text-slate-900">
                Known Neighbours ({houseSummary.neighbours.length})
              </h3>
            </div>
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={neighbourQuery}
                onChange={(e) => setNeighbourQuery(e.target.value)}
                placeholder="Search flat, name, note..."
                className="rounded-xl border border-slate-300 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-900 focus:bg-white focus:border-emerald-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {filteredNeighbours.map((nb) => (
              <div
                key={nb.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 flex items-start justify-between gap-2"
              >
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    {nb.name}
                  </div>
                  {nb.notes && (
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {nb.notes}
                    </div>
                  )}
                </div>
                <span className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md bg-white border border-slate-200 text-emerald-800 shrink-0">
                  {nb.flat}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Society Flat Projects */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4 h-fit">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-indigo-600" />
            <h3 className="text-base font-bold text-slate-900">
              Society Flat Projects
            </h3>
          </div>
          <div className="space-y-2.5">
            {houseSummary.flatProjects.map((proj) => (
              <div
                key={proj.code}
                className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 flex items-center justify-between"
              >
                <span className="font-mono text-sm font-bold text-indigo-700">
                  {proj.code}
                </span>
                <span className="text-xs font-semibold text-slate-700">
                  {proj.description}
                </span>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed pt-1">
            Shanti Vihar spans Towers {homeInfo.towersRange} in{" "}
            {homeInfo.sector}, {homeInfo.city} ({homeInfo.pinCode}).
          </p>
        </div>
      </div>
    </div>
  );
}
