"use client";

import { useEffect, useRef, useState, type DragEvent, type ChangeEvent } from "react";
import { Check, FileText, Trash2, Upload, X } from "lucide-react";
import { uploadResume, listResumes } from "@/lib/mission-store";

interface ResumeUploadProps {
  resumeName: string | null;
  resumeId: string | null;
  onChange: (resume: { name: string | null; id: string | null }) => void;
  sampleResumeUrl?: string;
}

export function ResumeUpload({ resumeName, resumeId, onChange, sampleResumeUrl }: ResumeUploadProps) {
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const autoLoaded = useRef(false);
  const retryCount = useRef(0);

  const handleFile = async (file: File | null | undefined) => {
    if (!file) return;
    setError(null);
    retryCount.current = 0;
    if (file.size > 6 * 1024 * 1024) {
      setError("File too large. Max 6 MB.");
      return;
    }
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setError("Only PDF files are supported.");
      return;
    }
    setUploading(true);
    try {
      const row = await uploadResume(file);
      if (row) {
        onChange({ name: row.filename, id: row.id });
        retryCount.current = 0;
      } else {
        throw new Error("Upload failed. Try again.");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed. Try again.");
    }
    setUploading(false);
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    setError(null);
    handleFile(e.dataTransfer.files?.[0]);
  };

  const onInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    setError(null);
    handleFile(e.target.files?.[0]);
    e.target.value = "";
  };

  const clear = () => {
    onChange({ name: null, id: null });
    setError(null);
  };

  // Auto-load the sample resume once on first mount so the user always has a
  // default resume ready for testing. They can still replace it with a drag/drop.
  useEffect(() => {
    if (autoLoaded.current) return;
    autoLoaded.current = true;
    if (!resumeName && !resumeId && sampleResumeUrl) {
      useSample().catch(() => {
        // Surface a helpful error but leave manual upload open
        setError("Could not auto-load the sample resume. Try the retry button or drop your own file.");
      });
    }
  }, [resumeName, resumeId, sampleResumeUrl]);

  const useSample = async () => {
    if (!sampleResumeUrl) return;
    setError(null);
    setUploading(true);
    try {
      const res = await fetch(sampleResumeUrl);
      if (!res.ok) throw new Error(`failed to load sample (status ${res.status})`);
      const blob = await res.blob();
      const file = new File([blob], "Biplob-S-Resume.pdf", { type: "application/pdf" });
      const row = await uploadResume(file);
      if (row) {
        onChange({ name: row.filename, id: row.id });
        retryCount.current = 0;
      } else {
        throw new Error("server rejected the upload. Check that the resume API is healthy.");
      }
    } catch (e) {
      retryCount.current += 1;
      const msg = e instanceof Error ? e.message : "Sample upload failed.";
      setError(`${msg} (retry ${retryCount.current}/3)`);
      if (retryCount.current >= 3) {
        setError("Sample upload keeps failing. You can still run the mission without a resume, or try dropping your own PDF.");
      }
    }
    setUploading(false);
  };

  return (
    <div className="space-y-2">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        onClick={() => fileRef.current?.click()}
        className={`relative flex cursor-pointer flex-col items-center justify-center gap-2 rounded-card border border-dashed px-5 py-8 text-center transition-all sm:py-10 ${
          dragOver
            ? "scale-[1.01] border-line-strong bg-surface-2"
            : resumeName
              ? "border-line bg-surface-1 hover:bg-surface-2"
              : "border-line-strong bg-surface-1 hover:border-ink-3/40"
        } ${uploading ? "pointer-events-none opacity-70" : ""}`}
      >
        {uploading ? (
          <span className="size-5 rounded-full border-2 border-ink-1 border-t-transparent animate-spin-slow" />
        ) : resumeName ? (
          <FileText className="size-5 text-ink-1" />
        ) : (
          <Upload className="size-5 text-ink-3" />
        )}

        {resumeName ? (
          <div className="flex flex-col items-center gap-1">
            <span className="flex items-center gap-1.5 text-[13px] font-semibold text-ink-1">
              {resumeName}
              <Check className="size-3.5 text-ink-1" strokeWidth={3} />
            </span>
            <span className="font-mono text-[10px] text-ink-3">click or drop to replace</span>
          </div>
        ) : (
          <>
            <span className="text-[13px] font-medium text-ink-1">
              {uploading ? "Uploading..." : "Drop your resume here"}
            </span>
            <span className="font-mono text-[10px] text-ink-3">PDF · max 6 MB</span>
          </>
        )}

        <input
          ref={fileRef}
          type="file"
          accept="application/pdf"
          className="hidden"
          onChange={onInputChange}
        />
      </div>

      {error && (
        <div className="flex items-start gap-1.5 rounded-input bg-danger/10 px-3 py-2 font-mono text-[11px] text-danger">
          <X className="mt-0.5 size-3 shrink-0" />
          <span className="flex-1">{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="shrink-0 text-ink-3 hover:text-ink-1"
            aria-label="Dismiss error"
          >
            <X className="size-3" />
          </button>
        </div>
      )}
      {error && sampleResumeUrl && (
        <button
          type="button"
          onClick={() => { setError(null); useSample(); }}
          disabled={uploading || retryCount.current >= 3}
          className="press inline-flex items-center gap-1.5 rounded-btn border border-line bg-surface-1 px-3 py-1.5 font-mono text-[10px] text-ink-2 transition-colors hover:bg-surface-2 disabled:opacity-50"
        >
          <Upload className="size-3" />
          retry sample upload
        </button>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {resumeName && (
          <button
            type="button"
            onClick={clear}
            className="press inline-flex items-center gap-1.5 rounded-btn border border-line px-3 py-1.5 font-mono text-[10px] text-ink-3 transition-colors hover:bg-surface-2 hover:text-ink-1"
          >
            <Trash2 className="size-3" />
            remove
          </button>
        )}
        {sampleResumeUrl && !resumeName && (
          <button
            type="button"
            onClick={useSample}
            disabled={uploading}
            className="press inline-flex items-center gap-1.5 rounded-btn border border-line bg-surface-1 px-3 py-1.5 font-mono text-[10px] text-ink-2 transition-colors hover:bg-surface-2 disabled:opacity-50"
          >
            <FileText className="size-3" />
            use sample resume
          </button>
        )}
      </div>
    </div>
  );
}

export function useResumes() {
  const [resumes, setResumes] = useState<Array<{ id: string; filename: string; size: number; createdAt: number }> | null>(null);
  useEffect(() => {
    listResumes().then((r) => setResumes(r));
  }, []);
  return resumes;
}
