"use client";

import { useState, useEffect, useCallback } from "react";

const KEY = "codeflow_job_v1";

const DEFAULT_JOB = {
  brand: "",
  product: "",
  focus: "ventas",
  vibe: "",
  channel: "Instagram",
  referenceMode: null,
  referenceAnalysis: null,
  helmetModel: null,
  baseImage: null,
  keepLevel: "medio",
  prompt: "",
  designUrls: [],
  selectedDesign: null,
  finalImage: null,
  feedback: [],
  selectedScene: null,
  startedAt: null,
};

export function useJob() {
  const [job, setJob] = useState(DEFAULT_JOB);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setJob({ ...DEFAULT_JOB, ...JSON.parse(raw) });
    } catch (e) {}
    setReady(true);
  }, []);

  const update = useCallback((patch) => {
    setJob((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch (e) {}
      return next;
    });
  }, []);

  const reset = useCallback(() => {
    try {
      localStorage.removeItem(KEY);
    } catch (e) {}
    setJob(DEFAULT_JOB);
  }, []);

  return { job, update, reset, ready };
}
