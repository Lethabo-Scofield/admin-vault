"use client";

import { useState, useTransition } from "react";
import { User, Briefcase, FileText } from "lucide-react";
import { createIntern, updateIntern } from "@/lib/intern-actions";
import { defaultPlannedEnd } from "@/lib/intern-progress";
import type { Intern } from "@/lib/types";
import ColoredListInput from "@/components/ColoredListInput";

function Field({
  label,
  children,
  full,
}: {
  label: string;
  children: React.ReactNode;
  full?: boolean;
}) {
  return (
    <label className={`block ${full ? "sm:col-span-2" : ""}`}>
      <span className="mb-1.5 block text-[13px] font-medium text-gray-700">
        {label}
      </span>
      {children}
    </label>
  );
}

function toDateInput(v: string | null | undefined): string {
  if (!v) return "";
  return String(v).slice(0, 10);
}

const TABS = [
  { id: "personal", label: "Personal", icon: User },
  { id: "internship", label: "Internship", icon: Briefcase },
  { id: "writeups", label: "Write-ups & Notes", icon: FileText },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function InternForm({
  intern,
  supervisors,
  onSaved,
}: {
  intern?: Intern;
  supervisors: { email: string; label: string }[];
  onSaved?: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [tab, setTab] = useState<TabId>("personal");
  const initialStartDate = toDateInput(intern?.startDate);
  const [plannedEndDate, setPlannedEndDate] = useState(
    toDateInput(intern?.plannedEndDate) ||
      defaultPlannedEnd(initialStartDate) ||
      ""
  );
  const isEdit = Boolean(intern);

  function action(formData: FormData) {
    startTransition(async () => {
      if (isEdit) {
        await updateIntern(formData);
        onSaved?.();
      } else {
        await createIntern(formData);
      }
    });
  }

  // All tab panels stay mounted (just hidden) so one Save submits everything.
  return (
    <form action={action} className="rounded-ios bg-white shadow-ios">
      {intern && <input type="hidden" name="internId" value={intern.id} />}

      <div className="flex gap-1 overflow-x-auto border-b border-gray-100 px-3 pt-3">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`tap inline-flex items-center gap-2 whitespace-nowrap rounded-t-xl px-4 py-2.5 text-[13.5px] font-medium transition ${
              tab === id
                ? "border-b-2 border-gray-900 text-gray-900"
                : "text-gray-500 hover:text-gray-800"
            }`}
          >
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>

      <div className="p-6">
        <div
          className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${tab === "personal" ? "" : "hidden"}`}
        >
          <Field label="Full Name">
            <input
              name="fullName"
              required
              defaultValue={intern?.fullName ?? ""}
              placeholder="Jane Doe"
              className="vault-input"
            />
          </Field>
          <Field label="Email Address">
            <input
              name="email"
              type="email"
              defaultValue={intern?.email ?? ""}
              placeholder="jane@example.com"
              className="vault-input"
            />
          </Field>
          <Field label="Pronouns (never inferred from the name)">
            <select
              name="pronouns"
              defaultValue={intern?.pronouns ?? ""}
              className="vault-input"
            >
              <option value="">Not specified</option>
              <option value="SHE_HER">She / Her</option>
              <option value="HE_HIM">He / Him</option>
              <option value="THEY_THEM">They / Them</option>
            </select>
          </Field>
        </div>

        <div
          className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${tab === "internship" ? "" : "hidden"}`}
        >
          <Field label="Internship Position">
            <input
              name="position"
              defaultValue={intern?.position ?? ""}
              placeholder="Software Engineering Intern"
              className="vault-input"
            />
          </Field>
          <Field label="Department / Programme">
            <input
              name="department"
              defaultValue={intern?.department ?? ""}
              placeholder="Engineering"
              className="vault-input"
            />
          </Field>
          <Field label="Employment Status">
            <select
              name="employmentStatus"
              defaultValue={intern?.employmentStatus ?? "Active"}
              className="vault-input"
            >
              <option>Active</option>
              <option>Completed</option>
              <option>Withdrawn</option>
              <option>Promoted</option>
            </select>
          </Field>
          <Field label="Supervisor">
            <select
              name="supervisorEmail"
              defaultValue={intern?.supervisorEmail ?? ""}
              className="vault-input"
            >
              <option value="">Not assigned</option>
              {supervisors.map((supervisor) => (
                <option key={supervisor.email} value={supervisor.email}>
                  {supervisor.label} · {supervisor.email}
                </option>
              ))}
              {intern?.supervisorEmail &&
                !supervisors.some((s) => s.email === intern.supervisorEmail) && (
                  <option value={intern.supervisorEmail}>
                    {intern.supervisorName || intern.supervisorEmail} · inactive
                  </option>
                )}
            </select>
          </Field>
          <Field label="Start Date">
            <input
              name="startDate"
              type="date"
              defaultValue={initialStartDate}
              onChange={(event) => {
                setPlannedEndDate(defaultPlannedEnd(event.target.value) ?? "");
              }}
              className="vault-input"
            />
          </Field>
          <Field label="Planned End Date (automatically set to 3 months)">
            <input
              name="plannedEndDate"
              type="date"
              value={plannedEndDate}
              readOnly
              aria-readonly="true"
              className="vault-input cursor-not-allowed text-gray-500"
            />
          </Field>
          <Field label="Project Goal (programme standard: 3)">
            <input
              name="projectGoal"
              type="number"
              min={1}
              max={20}
              defaultValue={intern?.projectGoal ?? 3}
              className="vault-input"
            />
          </Field>
          {!isEdit && (
            <Field label="Completed Projects" full>
              <ColoredListInput
                name="initialProjects"
                placeholder="Paste or type the projects already completed…"
              />
            </Field>
          )}
          <Field label="Actual Completion Date (leave empty while active)">
            <input
              name="completionDate"
              type="date"
              defaultValue={toDateInput(intern?.completionDate)}
              className="vault-input"
            />
          </Field>
        </div>

        <div
          className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${tab === "writeups" ? "" : "hidden"}`}
        >
          <Field label="Responsibilities (one per line)" full>
            <ColoredListInput
              name="responsibilities"
              defaultValue={intern?.responsibilities ?? ""}
              placeholder="Paste or type responsibilities…"
            />
          </Field>
          <Field label="Skills Demonstrated" full>
            <ColoredListInput
              name="skillsDemonstrated"
              defaultValue={intern?.skillsDemonstrated ?? ""}
              placeholder="Paste or type skills…"
            />
          </Field>
          <Field label="Supervisor Recommendation" full>
            <textarea
              name="supervisorRecommendation"
              rows={3}
              defaultValue={intern?.supervisorRecommendation ?? ""}
              className="vault-input resize-none"
            />
          </Field>
          <Field label="Internal Notes (never public)" full>
            <textarea
              name="internalNotes"
              rows={3}
              defaultValue={intern?.internalNotes ?? ""}
              className="vault-input resize-none"
            />
          </Field>
        </div>

        <div className="mt-6 flex items-center justify-between gap-3">
          <p className="text-[12.5px] text-gray-400">
            One save applies changes from every tab.
          </p>
          <button
            type="submit"
            disabled={pending}
            className="tap rounded-full bg-gray-900 px-5 py-2.5 text-[14px] font-medium text-white shadow-ios hover:bg-gray-800 disabled:opacity-60"
          >
            {pending ? "Saving…" : isEdit ? "Save Changes" : "Create Intern"}
          </button>
        </div>
      </div>
    </form>
  );
}
