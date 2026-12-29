"use client";

import { useState } from "react";
import {
  Sparkles,
  Send,
  Loader2,
  Bot,
  User,
  FileWarning,
  Mail,
  HelpCircle,
  Wand2,
  MessageSquare,
} from "lucide-react";
import type { HomeDb, UserRole } from "@/lib/types";
import { MarkdownView } from "./MarkdownView";

interface AiStudioTabProps {
  db: HomeDb;
  role: UserRole;
  onDbChange: (db: HomeDb) => void;
}

interface ChatMessage {
  role: "user" | "assistant";
  text: string;
  modelUsed?: string;
  isUpdate?: boolean;
}

const QUICK_PROMPTS = [
  {
    icon: FileWarning,
    label: "Audit ₹195.52 Deduction",
    prompt:
      "Audit the ₹195.52 deduction between 03 Oct 2026 and 27 Dec 2026 against actual SCM consumption and HCG's 4 SCM bi-monthly minimum billing rule.",
  },
  {
    icon: Mail,
    label: "Draft HCG Support Email",
    prompt:
      "Draft a polite, clear email to info@hcgonline.co.in requesting an itemized prepaid deduction statement for BP 1300180184 / Meter Q1324374 showing why ₹195.52 was deducted despite only 0.025 SCM usage.",
  },
  {
    icon: HelpCircle,
    label: "Simple Family Summary for Dad",
    prompt:
      "Explain our current HCG gas balance, how to press 077 to check balance and A2A to sync online recharges on Liberty Gas 12, and when we should recharge next in simple bullet points for family.",
  },
];

export function AiStudioTab({ db, role, onDbChange }: AiStudioTabProps) {
  const isAdmin = role === "admin";
  const [studioMode, setStudioMode] = useState<"ask" | "update">("ask");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      text: `Hi! I'm your **Tower O-104 Home Assistant**. I have full context on your HCG PNG Gas connection (BP \`${db.gasAccount.bpNumber}\`, Meter \`${db.gasAccount.meterNumber}\`) and all **${db.gasEvents.length} logged events**.\n\n${
        isAdmin
          ? "You are in **Admin Mode** — you can ask questions OR switch to **Update History (Natural Language)** to add recharges, update balances, or edit logs just by typing!"
          : "Ask me anything about balances, UTRN codes, or billing history!"
      }`,
    },
  ]);

  async function handleSubmitText(textToSend: string, forcedMode?: "ask" | "update") {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;
    const mode = forcedMode || (isAdmin ? studioMode : "ask");

    setMessages((prev) => [
      ...prev,
      { role: "user", text: trimmed, isUpdate: mode === "update" },
    ]);
    setInput("");
    setLoading(true);

    try {
      if (mode === "update" && isAdmin) {
        const res = await fetch("/api/ai/command", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ instruction: trimmed }),
        });
        const data = (await res.json()) as {
          explanation?: string;
          db?: HomeDb;
          modelUsed?: string;
          error?: string;
        };
        if (res.ok && data.db) {
          onDbChange(data.db);
          setMessages((prev) => [
            ...prev,
            {
              role: "assistant",
              text: `**Database Updated:** ${data.explanation || "Changes saved successfully."}`,
              modelUsed: data.modelUsed,
              isUpdate: true,
            },
          ]);
        } else {
          setMessages((prev) => [
            ...prev,
            {
              role: "assistant",
              text: data.error || "Failed to apply natural-language update.",
            },
          ]);
        }
      } else {
        const res = await fetch("/api/ai/ask", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ question: trimmed }),
        });
        const data = (await res.json()) as {
          answer?: string;
          modelUsed?: string;
          error?: string;
        };
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            text: data.answer || data.error || "Sorry, I couldn't answer that.",
            modelUsed: data.modelUsed,
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          text: "Could not reach the Gemini API route.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center">
              <Sparkles className="h-5 w-5 text-indigo-600" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Gemini AI Studio
              </h2>
              <p className="text-xs text-slate-500">
                {isAdmin
                  ? "Admin Mode: Ask questions OR update history & balances in plain English"
                  : "Family Mode: Ask any question about your home logs"}
              </p>
            </div>
          </div>

          {isAdmin && (
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
              <button
                onClick={() => setStudioMode("ask")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  studioMode === "ask"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <MessageSquare className="h-3.5 w-3.5" />
                Ask Question
              </button>
              <button
                onClick={() => setStudioMode("update")}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  studioMode === "update"
                    ? "bg-indigo-600 text-white shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Wand2 className="h-3.5 w-3.5" />
                Update History (Admin)
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 mt-4">
          {QUICK_PROMPTS.map((qp) => {
            const Icon = qp.icon;
            return (
              <button
                key={qp.label}
                onClick={() => handleSubmitText(qp.prompt, "ask")}
                disabled={loading}
                className="flex items-center gap-2.5 text-left rounded-xl border border-slate-200 bg-slate-50 hover:border-indigo-300 hover:bg-indigo-50/50 p-3 text-xs text-slate-700 transition cursor-pointer"
              >
                <Icon className="h-4 w-4 text-indigo-600 shrink-0" />
                <span className="font-semibold">{qp.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Chat Transcript */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm flex flex-col h-[calc(100dvh-280px)] min-h-[380px] sm:h-[520px]">
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`flex gap-3 ${m.role === "user" ? "justify-end" : "justify-start"}`}
            >
              {m.role === "assistant" && (
                <div className="h-8 w-8 rounded-lg bg-indigo-50 border border-indigo-200 flex items-center justify-center shrink-0">
                  <Bot className="h-4 w-4 text-indigo-600" />
                </div>
              )}
              <div
                className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm ${
                  m.role === "user"
                    ? m.isUpdate
                      ? "bg-indigo-600 text-white font-medium"
                      : "bg-emerald-600 text-white font-medium"
                    : m.isUpdate
                      ? "bg-emerald-50 border border-emerald-200 text-slate-800"
                      : "bg-slate-50 border border-slate-200 text-slate-800"
                }`}
              >
                {m.role === "assistant" ? (
                  <MarkdownView content={m.text} />
                ) : (
                  <span className="whitespace-pre-line">{m.text}</span>
                )}
                {m.modelUsed && (
                  <div className="mt-2 text-[10px] text-slate-400 font-mono">
                    Powered by {m.modelUsed}
                  </div>
                )}
              </div>
              {m.role === "user" && (
                <div className="h-8 w-8 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
                  <User className="h-4 w-4 text-emerald-700" />
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div className="flex items-center gap-2 text-xs text-indigo-600 font-medium">
              <Loader2 className="h-4 w-4 animate-spin" />
              {studioMode === "update"
                ? "Applying your natural-language update with Gemini..."
                : "Gemini is analyzing your home logs..."}
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmitText(input);
          }}
          className="p-3.5 border-t border-slate-200 flex items-center gap-2.5 bg-slate-50 rounded-b-2xl"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              isAdmin && studioMode === "update"
                ? 'Admin Update: e.g. "Add ₹300 recharge today, UTRN 11111..., pressed A2A, physical balance is ₹404.48"'
                : "Ask about recharges, UTRN codes, minimum billing, or draft an email..."
            }
            className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className={`inline-flex items-center gap-1.5 rounded-xl disabled:opacity-50 px-4 py-2.5 text-sm font-semibold text-white cursor-pointer ${
              isAdmin && studioMode === "update"
                ? "bg-indigo-600 hover:bg-indigo-700"
                : "bg-emerald-600 hover:bg-emerald-700"
            }`}
          >
            {isAdmin && studioMode === "update" ? (
              <>
                <Wand2 className="h-4 w-4" />
                Update
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                Ask
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
