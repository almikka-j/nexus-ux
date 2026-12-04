'use client';

import { useSyncExternalStore } from 'react';

import { setManagedTemplates } from './legal-templates';
import { buildSampleTemplates } from './sample-legal-templates';
import { toLegalTemplate } from './template-placeholders';

import type { GeneratedDocKey } from './legal-types';
import type { LegalTemplate } from './legal-templates';
import type { ManagedTemplate, TemplateVersion } from './template-placeholders';

// The uploaded legal document templates (Legal Document Management, 2026-12-04): kept in
// localStorage like the rest of the prototype's admin state, and handed to the generator
// (setManagedTemplates) whenever they change. One active template per document; Delete archives
// it, so documents already generated from it still render. Save as Draft / Publish (2026-12-04):
// a draft is kept (one per template, its next version) but the Legal step only uses the latest
// published version — a template with only a draft leaves the document on its sample.

const STORAGE_KEY = 'lms-legal-templates-v1';

let templates: ManagedTemplate[] = [];
let loaded = false;
const listeners = new Set<() => void>();

/** Versions saved before drafts existed were all published. */
const statusOf = (version: TemplateVersion) => version.status ?? 'published';
export const publishedVersions = (template: ManagedTemplate) => template.versions.filter((version) => statusOf(version) === 'published');
export const latestPublished = (template: ManagedTemplate) => publishedVersions(template).at(-1) ?? null;
export const draftOf = (template: ManagedTemplate) => {
  const last = template.versions.at(-1);
  return last && statusOf(last) === 'draft' ? last : null;
};

function publish() {
  const active: Partial<Record<GeneratedDocKey, LegalTemplate>> = {};
  const pinned: Record<string, LegalTemplate> = {};
  templates.forEach((template) => {
    // Every version that was ever published stays pinned — generated documents keep theirs.
    template.versions.filter((version) => statusOf(version) !== 'draft').forEach((version) => {
      pinned[`${template.id}@${version.version}`] = toLegalTemplate(template, version);
    });
    const latest = latestPublished(template);
    if (template.status === 'active' && latest) active[template.docKey] = pinned[`${template.id}@${latest.version}`];
  });
  setManagedTemplates(active, pinned);
}

function load() {
  if (loaded || typeof window === 'undefined') return;
  loaded = true;
  try {
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]');
    templates = Array.isArray(stored) ? stored : [];
  } catch {
    templates = [];
  }
  publish();
}

/** Saves the list; false when the browser's storage is full (a large .docx with images). */
function save(next: ManagedTemplate[]): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    return false;
  }
  templates = next;
  publish();
  listeners.forEach((listener) => listener());
  return true;
}

load();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const EMPTY: ManagedTemplate[] = [];

/** Every uploaded template (archived ones too); re-renders when one changes. */
export function useManagedTemplates(): ManagedTemplate[] {
  return useSyncExternalStore(
    subscribe,
    () => {
      load();
      return templates;
    },
    () => EMPTY
  );
}

/** The active uploaded template of a document, if there is one. */
export const activeTemplateOf = (list: ManagedTemplate[], docKey: GeneratedDocKey) =>
  list.find((template) => template.docKey === docKey && template.status === 'active');

/** The version Edit opens: the draft if there is one, else the latest published. */
export const latestVersion = (template: ManagedTemplate) => template.versions[template.versions.length - 1];

export type TemplateContent = Omit<TemplateVersion, 'version' | 'uploadedAt' | 'status' | 'publishedAt'>;

/**
 * Save as Draft / Publish — for a document's template (created on its first save). A draft is
 * updated in place; publishing turns the draft (or the changes) into the next published version.
 */
export function saveTemplate(
  target: { id: string } | { docKey: GeneratedDocKey; title: string },
  content: TemplateContent,
  status: 'draft' | 'published'
): { ok: boolean; version: number } {
  const now = new Date().toISOString();
  const stamp = (version: number): TemplateVersion => ({ ...content, version, uploadedAt: now, status, publishedAt: status === 'published' ? now : null });
  if ('docKey' in target) {
    const template: ManagedTemplate = {
      id: `tpl-${Date.now().toString(36)}`,
      docKey: target.docKey,
      title: target.title,
      status: 'active',
      createdAt: now,
      updatedAt: now,
      versions: [stamp(1)],
    };
    return { ok: save([...templates.filter((item) => !(item.docKey === target.docKey && item.status === 'active')), template]), version: 1 };
  }
  let version = 0;
  const next = templates.map((template) => {
    if (template.id !== target.id) return template;
    const draft = draftOf(template);
    const kept = draft ? template.versions.slice(0, -1) : template.versions;
    version = draft ? draft.version : template.versions.length + 1;
    return { ...template, updatedAt: now, versions: [...kept, stamp(version)] };
  });
  return { ok: save(next), version };
}

/** The table's Publish / Unpublish (2026-12-04): a version's status changes, nothing else — a draft
 * or an unpublished version is published; the published one in use is unpublished (the previous
 * published version, else the sample, is used again). */
export function setVersionStatus(id: string, version: number, status: 'published' | 'unpublished'): boolean {
  const now = new Date().toISOString();
  return save(
    templates.map((template) =>
      template.id === id
        ? {
            ...template,
            updatedAt: now,
            versions: template.versions.map((item) =>
              item.version === version ? { ...item, status, publishedAt: status === 'published' ? now : item.publishedAt } : item
            ),
          }
        : template
    )
  );
}

/** Delete: archived — the document goes back to its sample template. */
export function archiveTemplate(id: string): boolean {
  const now = new Date().toISOString();
  return save(templates.map((template) => (template.id === id ? { ...template, status: 'archived', updatedAt: now } : template)));
}

/** Fill with Sample Data (2026-12-04): a sample template for each document that has no template of
 * the user's own — every status shows (sample-legal-templates.ts). */
export function fillSampleTemplates(): boolean {
  const own = templates.filter((template) => !template.sample);
  const taken = new Set(own.filter((template) => template.status === 'active').map((template) => template.docKey));
  return save([...own, ...buildSampleTemplates().filter((template) => !taken.has(template.docKey))]);
}

/** Remove Sample Data: only the sample templates go. */
export function clearSampleTemplates(): boolean {
  return save(templates.filter((template) => !template.sample));
}
