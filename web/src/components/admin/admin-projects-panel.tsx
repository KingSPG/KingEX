"use client";

import { useState } from "react";

import { CheckCircle2, FolderKanban, Plus, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { FastApiAdminProject } from "@/lib/fastapi-types";

interface AdminProjectsPanelProps {
  projects: FastApiAdminProject[];
  adminToken: string | null;
  onRefresh: () => void;
}

const BAR_GRADIENTS = [
  "from-emerald-400 to-teal-300",
  "from-sky-400 to-cyan-300",
  "from-amber-400 to-yellow-300",
  "from-orange-400 to-amber-300",
  "from-blue-500 to-sky-400",
] as const;

export function AdminProjectsPanel({ projects, adminToken, onRefresh }: AdminProjectsPanelProps) {
  const [name, setName] = useState("");
  const [tasks, setTasks] = useState("24");
  const [busy, setBusy] = useState(false);

  const authHeaders = adminToken
    ? { "content-type": "application/json", authorization: `Bearer ${adminToken}` }
    : undefined;

  const createProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminToken) return;
    if (name.trim().length < 2) {
      toast.error("Enter a project name.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/fast/admin/projects", {
        method: "POST",
        headers: authHeaders,
        body: JSON.stringify({ name: name.trim(), tasks: Number(tasks) || 12 }),
      });
      const data = (await res.json()) as { detail?: string };
      if (!res.ok) {
        toast.error(data.detail ?? "Could not create project.");
        return;
      }
      setName("");
      setTasks("24");
      toast.success("Project added and persisted.");
      onRefresh();
    } catch {
      toast.error("Network error creating project.");
    } finally {
      setBusy(false);
    }
  };

  const toggleStatus = async (id: string) => {
    if (!adminToken) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/fast/admin/projects/${encodeURIComponent(id)}/toggle`, {
        method: "POST",
        headers: authHeaders,
      });
      if (!res.ok) throw new Error();
      toast.success("Project status updated.");
      onRefresh();
    } catch {
      toast.error("Failed to update project status.");
    } finally {
      setBusy(false);
    }
  };

  const deleteProject = async (id: string, projectName: string) => {
    if (!adminToken) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/fast/admin/projects/${encodeURIComponent(id)}`, {
        method: "DELETE",
        headers: { authorization: `Bearer ${adminToken}` },
      });
      if (!res.ok) throw new Error();
      toast.success(`Removed "${projectName}".`);
      onRefresh();
    } catch {
      toast.error("Failed to remove project.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <form
        onSubmit={createProject}
        className="flex flex-col gap-3 rounded-2xl border border-[#14478F]/80 bg-[#030E22]/90 p-4 sm:flex-row sm:items-end"
      >
        <label className="flex-1 space-y-1 text-xs text-slate-300">
          <span className="flex items-center gap-1.5 font-semibold text-white">
            <FolderKanban className="size-3.5 text-[#38BDF8]" />
            New Security Project
          </span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Zero-Trust Cloud Penetration Test"
            className="h-9 w-full rounded-xl border border-[#1B4A8E] bg-[#020A19] px-3 text-xs text-white placeholder:text-slate-500 outline-none focus:border-[#0EA5FF]"
          />
        </label>
        <label className="w-full space-y-1 text-xs text-slate-300 sm:w-28">
          <span>Tasks</span>
          <input
            type="number"
            min={1}
            value={tasks}
            onChange={(e) => setTasks(e.target.value)}
            className="h-9 w-full rounded-xl border border-[#1B4A8E] bg-[#020A19] px-3 font-mono text-xs text-white outline-none focus:border-[#0EA5FF]"
          />
        </label>
        <Button
          type="submit"
          disabled={busy}
          className="h-9 bg-gradient-to-r from-[#006CFF] to-[#00A3FF] text-xs font-semibold text-white"
        >
          <Plus className="mr-1.5 size-3.5" />
          Add Project
        </Button>
      </form>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map((p, idx) => (
          <div
            key={p.id}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-[#14478F]/80 bg-[#030E22]/90 p-5"
          >
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-bold text-white">{p.name}</h3>
                <Badge
                  className={
                    p.status === "completed"
                      ? "bg-emerald-500/20 text-emerald-300 capitalize"
                      : "bg-sky-500/20 text-sky-300 capitalize"
                  }
                >
                  {p.status}
                </Badge>
              </div>
              <p className="text-xs text-slate-400">{p.tasks} automated tasks configured</p>
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-300">Coverage</span>
                  <span className="font-mono text-white">{p.progress}%</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[#0C2147]">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${BAR_GRADIENTS[idx % BAR_GRADIENTS.length]}`}
                    style={{ width: `${p.progress}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 border-t border-[#12356B] pt-3">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => void toggleStatus(p.id)}
                className="h-8 flex-1 border-[#1A4B8F] text-xs"
              >
                {p.status === "completed" ? (
                  <>
                    <RotateCcw className="mr-1.5 size-3" /> Reopen
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="mr-1.5 size-3" /> Complete
                  </>
                )}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => void deleteProject(p.id, p.name)}
                aria-label={`Delete ${p.name}`}
                className="h-8 border-rose-500/35 text-rose-300 hover:bg-rose-500/15"
              >
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
