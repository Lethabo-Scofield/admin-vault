import type { Metadata } from "next";
import { headers } from "next/headers";
import {
  BadgeCheck,
  Ban,
  Briefcase,
  Building2,
  CalendarDays,
  Download,
  FileText,
  Quote,
  SearchX,
  Sparkles,
} from "lucide-react";
import { getPublicCredentialByToken } from "@/lib/intern-queries";
import { getOpsPublicAvatar } from "@/lib/ops-queries";
import CopyLinkButton from "@/components/CopyLinkButton";
import { PUBLIC_VERIFY_BASE } from "@/lib/verification";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Credential Verification — Olyxee (Pty) Ltd",
  robots: { index: false },
};

/**
 * Extract the secure token from the public code. The code is
 * OLX-CERT-YYYY-NNNN-<token>, and base64url tokens may themselves contain
 * hyphens — so strip the fixed prefix rather than splitting on "-".
 */
function tokenFromCode(code: string): string {
  const s = String(code ?? "");
  const m = s.match(/^OLX-CERT-\d{4}-\d{4}-(.+)$/);
  if (m) return m[1];
  const parts = s.split("-");
  return parts.length > 1 ? parts[parts.length - 1] : "";
}

function fmtLong(d: string | null | undefined): string {
  if (!d) return "—";
  const date = new Date(`${String(d).slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return String(d).slice(0, 10);
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** Split free-text skills into clean chips (commas, newlines, bullets). */
function skillChips(raw: string | undefined): string[] {
  return String(raw ?? "")
    .split(/[,\n;•·]+/)
    .map((s) => s.trim().replace(/^[-–—*]\s*/, ""))
    .filter(Boolean)
    .slice(0, 24);
}

/** Turn free-text project/responsibility notes into readable bullet items. */
function bulletItems(raw: string | undefined): string[] {
  return String(raw ?? "")
    .split(/[\n,;•·]+/)
    .map((s) => s.trim().replace(/^[-–—*]\s*/, ""))
    .filter(Boolean)
    .slice(0, 32);
}

function Card({
  title,
  icon,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-[24px] border border-gray-200/70 bg-white p-6 shadow-[0_8px_28px_rgba(0,0,0,0.04)]">
      <div className="mb-3 flex items-center gap-2">
        <span className="text-gray-400">{icon}</span>
        <h2 className="text-[13px] font-semibold uppercase tracking-wide text-gray-500">
          {title}
        </h2>
      </div>
      {children}
    </section>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-[#f5f5f7] px-4 py-6 sm:py-10">
      <div className="mx-auto max-w-3xl">
        <div className="mb-6 flex items-center justify-between px-1"><div className="flex items-center gap-2.5"><div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gray-900 text-[11px] font-bold text-white">O</div><span className="text-[14px] font-semibold tracking-tight text-gray-900">Olyxee Credentials</span></div><span className="text-[11px] font-medium uppercase tracking-[0.12em] text-gray-400">Public verification</span></div>
        {children}
        <p className="mt-8 text-center text-[12px] text-gray-400">
          Official credential record · Olyxee (Pty) Ltd · Johannesburg, South
          Africa
        </p>
      </div>
    </main>
  );
}

export default async function VerifyPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  // Ensure this page is never cached: it must always reflect live status.
  await headers();
  const { code } = await params;
  const token = tokenFromCode(decodeURIComponent(code));

  let cred: Awaited<ReturnType<typeof getPublicCredentialByToken>>;
  try {
    cred = await getPublicCredentialByToken(token);
  } catch {
    return (
      <Shell>
        <div className="rounded-ios bg-white p-8 shadow-ios">
          <p className="text-[15px] text-gray-700">
            Verification is temporarily unavailable. Please try again shortly.
          </p>
        </div>
      </Shell>
    );
  }

  if (!cred) {
    return (
      <Shell>
        <div className="rounded-ios bg-white p-8 shadow-ios">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gray-100 text-gray-500">
              <SearchX size={24} />
            </div>
            <p className="text-[16px] font-semibold text-gray-900">
              Credential not found
            </p>
          </div>
          <p className="text-[14px] text-gray-600">
            No credential matches this verification code. Check the URL or
            contact Olyxee.
          </p>
        </div>
      </Shell>
    );
  }

  if (cred.status !== "PUBLISHED") {
    return (
      <Shell>
        <div className="rounded-ios bg-white p-8 shadow-ios">
          <div className="mb-4 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <Ban size={24} />
            </div>
            <p className="text-[16px] font-semibold text-gray-900">
              Credential revoked
            </p>
          </div>
          <p className="text-[14px] text-gray-600">
            This credential has been revoked and is no longer valid.
          </p>
          <p className="mt-3 font-mono text-[13px] text-gray-500">
            {cred.credentialNumber}
          </p>
        </div>
      </Shell>
    );
  }

  const verifyUrl = `${PUBLIC_VERIFY_BASE}/${cred.credentialNumber}-${token}`;
  const docBase = `/api/public/credentials/${encodeURIComponent(token)}`;
  const avatarUrl = await getOpsPublicAvatar(cred.email ?? "", cred.fullName ?? "");
  const skills = skillChips(cred.skillsDemonstrated);
  const projectItems = bulletItems(cred.projectsCompleted);
  const responsibilityItems = bulletItems(cred.responsibilities);
  const btn =
    "tap inline-flex items-center gap-2 rounded-full bg-gray-100 px-4 py-2 text-[13px] font-medium text-gray-800 hover:bg-gray-200";

  return (
    <Shell>
      {/* Hero: verified badge + who */}
      <div className="rounded-[30px] border border-gray-200/70 bg-white p-6 shadow-[0_16px_50px_rgba(0,0,0,0.07)] sm:p-9">
        <div className="flex flex-col items-center text-center">
          {avatarUrl ? (
            <div className="mb-2 h-20 w-20 overflow-hidden rounded-full bg-gray-100 ring-4 ring-gray-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={avatarUrl} alt={`${cred.fullName} profile`} className="h-full w-full object-cover" />
            </div>
          ) : null}
          <div className="flex h-14 w-14 items-center justify-center rounded-[20px] bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/60">
            <BadgeCheck size={26} />
          </div>
          <p className="mt-4 inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-[12px] font-semibold text-emerald-700">
            Verified credential
          </p>
          <h1 className="mt-3 text-[28px] font-bold tracking-tight text-gray-950 sm:text-[32px]">
            {cred.fullName}
          </h1>
          <p className="mt-1 text-[15px] text-gray-500">{cred.programmeTitle}</p>
          <p className="mt-1 font-mono text-[12.5px] text-gray-400">
            {cred.credentialNumber}
          </p>
        </div>

        {/* Certificate preview */}
        {cred.hasCertificatePreview && (
          <a
            href={docBase + "/certificate?download=1"}
            className="tap mt-6 block overflow-hidden rounded-xl border border-gray-200 shadow-sm transition hover:shadow-md"
            title="Download the certificate PDF"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={docBase + "/certificate-preview"}
              alt={`Internship certificate for ${cred.fullName}`}
            className="w-full bg-gray-50"
            />
          </a>
        )}

        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {cred.hasCertificatePdf && (
            <a href={docBase + "/certificate?download=1"} className={btn}>
              <Download size={15} /> Certificate PDF
            </a>
          )}
          {cred.hasLetterPdf && (
            <>
              <a href={docBase + "/letter?download=1"} className={btn}>
                <Download size={15} /> Letter PDF
              </a>
            </>
          )}
          <CopyLinkButton url={verifyUrl} className={btn} />
        </div>
      </div>

      {/* Key facts */}
      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card title="Internship Dates" icon={<CalendarDays size={16} />}>
          <p className="text-[15px] font-medium text-gray-900">
            {fmtLong(cred.startDate)}
          </p>
          <p className="text-[13px] text-gray-500">to</p>
          <p className="text-[15px] font-medium text-gray-900">
            {fmtLong(cred.completionDate)}
          </p>
        </Card>
        <Card title="Position" icon={<Briefcase size={16} />}>
          <p className="text-[15px] font-medium text-gray-900">
            {cred.position || "—"}
          </p>
          {cred.department && (
            <p className="mt-0.5 text-[13.5px] text-gray-600">
              {cred.department}
            </p>
          )}
        </Card>
        <Card title="Issued" icon={<Building2 size={16} />}>
          <p className="text-[15px] font-medium text-gray-900">
            {fmtLong(cred.issueDate)}
          </p>
          <p className="mt-0.5 text-[13.5px] text-gray-600">
            Olyxee (Pty) Ltd
          </p>
        </Card>
      </div>

      {/* Skills */}
      {skills.length > 0 && (
        <div className="mt-4">
          <Card title="Skills Demonstrated" icon={<Sparkles size={16} />}>
            <div className="flex flex-wrap gap-2">
              {skills.map((s) => (
                <span
                  key={s}
                  className="rounded-full bg-gray-100 px-3 py-1 text-[13px] font-medium text-gray-700"
                >
                  {s}
                </span>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* Projects & responsibilities */}
      {(projectItems.length > 0 || responsibilityItems.length > 0) && (
        <div className="mt-4">
          <Card
            title="Projects & Responsibilities"
            icon={<FileText size={16} />}
          >
            <div className="space-y-4 text-[14.5px] leading-relaxed text-gray-800">
              {projectItems.length > 0 && (
                <div>
                  <p className="mb-1.5 text-[12px] font-semibold uppercase tracking-wide text-gray-400">Projects</p>
                  <ul className="list-disc space-y-1.5 pl-5">
                    {projectItems.map((item) => <li key={`project-${item}`}>{item}</li>)}
                  </ul>
                </div>
              )}
              {responsibilityItems.length > 0 && (
                <div>
                  <p className="mb-1.5 text-[12px] font-semibold uppercase tracking-wide text-gray-400">Responsibilities</p>
                  <ul className="list-disc space-y-1.5 pl-5">
                    {responsibilityItems.map((item) => <li key={`responsibility-${item}`}>{item}</li>)}
                  </ul>
                </div>
              )}
            </div>
          </Card>
        </div>
      )}

      {/* Recommendations */}
      {(cred.founderRecommendation || cred.managerRecommendation) && (
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {cred.founderRecommendation && (
            <Card title="Founder Recommendation" icon={<Quote size={16} />}>
              <p className="whitespace-pre-wrap text-[14px] leading-relaxed text-gray-800">
                {cred.founderRecommendation}
              </p>
              <p className="mt-3 text-[13px] font-medium text-gray-500">
                {[cred.founderName, cred.founderTitle]
                  .filter(Boolean)
                  .join(" · ") || "Olyxee (Pty) Ltd"}
              </p>
            </Card>
          )}
          {cred.managerRecommendation && (
            <Card title="Manager Recommendation" icon={<Quote size={16} />}>
              <p className="whitespace-pre-wrap text-[14px] leading-relaxed text-gray-800">
                {cred.managerRecommendation}
              </p>
              <p className="mt-3 text-[13px] font-medium text-gray-500">
                {[cred.managerName, cred.managerTitle]
                  .filter(Boolean)
                  .join(" · ") || "Olyxee (Pty) Ltd"}
              </p>
            </Card>
          )}
        </div>
      )}
    </Shell>
  );
}
