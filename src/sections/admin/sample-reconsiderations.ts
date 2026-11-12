'use client';

import { useState, useEffect } from 'react';

import { SAMPLE_APPLICATIONS } from './sample-applications';

import type { SampleApplicationEntry } from './sample-applications';
import type { DecisionHistoryEntry } from 'src/auth/admin-context';

// ----------------------------------------------------------------------
// Sample applications have no review state, but a Failed sample can still
// be reconsidered so the flow can be tried end to end: the reconsideration
// (remarks + supporting files) is kept in localStorage per sample email and
// merged in — the sample then moves to the Call Report on the listing and
// shows the entry in its report / profile.
// ----------------------------------------------------------------------

const STORAGE_KEY = 'hhc-lms-sample-reconsiderations';

type Stored = Record<string, DecisionHistoryEntry[]>;

function readStored(): Stored {
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}') as Stored;
  } catch {
    return {};
  }
}

export function saveSampleReconsideration(email: string, entry: DecisionHistoryEntry) {
  const stored = readStored();
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...stored, [email]: [...(stored[email] ?? []), entry] }));
}

export function mergeSampleReconsiderations(samples: SampleApplicationEntry[], stored: Stored): SampleApplicationEntry[] {
  return samples.map((sample) => {
    const extra = stored[sample.registration.signUpData?.email ?? ''];
    if (!extra?.length) return sample;
    const history = [...(sample.history ?? []), ...extra];
    // Rejected stays at Initial Credit Checking; reconsidered moves on.
    return extra[extra.length - 1].kind === 'rejected'
      ? { ...sample, statusOverride: { label: 'Rejected on Reconsideration', tone: 'error' }, history }
      : { ...sample, step: 'callReport', statusOverride: undefined, history };
  });
}

/** SAMPLE_APPLICATIONS with any saved sample reconsiderations applied (after mount). */
export function useSampleApplications() {
  const [samples, setSamples] = useState(SAMPLE_APPLICATIONS);
  useEffect(() => {
    setSamples(mergeSampleReconsiderations(SAMPLE_APPLICATIONS, readStored()));
  }, []);
  return samples;
}

/** A sample counts as Failed Initial Credit Checking while its last recorded decision is a Sales Reject. */
export function isFailedSample(sample: SampleApplicationEntry) {
  const history = sample.history ?? [];
  return history.length > 0 && history[history.length - 1].kind === 'sales-reject' && sample.step === 'creditChecking';
}
