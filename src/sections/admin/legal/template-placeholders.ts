import type { GeneratedDocKey } from './legal-types';
import type { LegalContext, LegalTemplate, LegalTemplateField } from './legal-templates';

// Legal Document Management (2026-12-04, docs/220-legal.md): the placeholders an uploaded .docx
// template may use, and what the system makes of them.
//
// - System field — a name from SYSTEM_FIELDS (the application's data), e.g. ${application.no}. A
//   dotted name that is NOT in the list is an unknown field (flagged, with the closest match) —
//   a dot alone does not make a system field.
// - Typed field — any other plain name, e.g. ${spouse_name}: the legal officer fills it in when
//   generating. Its label, type, default, required, help and order are set at upload.
// - Automatic form — `_words` of an amount / number / date, `_day` and `_month_year` of a date,
//   `_position` of a signatory (on a typed or a system field), worked out when generating.
// - Image — a typed field of type image; a size may follow: ${title_screenshot:15cm} or
//   ${title_screenshot:15cm:10cm}.

export type TypedFieldType = 'text' | 'number' | 'amount' | 'date' | 'signatory' | 'image';
export type SystemFieldKind = 'text' | 'amount' | 'number' | 'date' | 'list';

export type SystemField = {
  key: string;
  label: string;
  group: string;
  kind: SystemFieldKind;
  description: string;
  /** What it reads like, for the guide. */
  sample: string;
  from: keyof LegalContext;
};

/** Every system field a template may use — the application's data the Legal step knows. */
export const SYSTEM_FIELDS: SystemField[] = [
  { key: 'application.no', label: 'Application No.', group: 'Application', kind: 'text', description: "The application's number", sample: 'LN-2026-004821', from: 'applicationNo' },
  { key: 'date.today', label: "Today's date", group: 'Application', kind: 'date', description: 'The day the document is generated', sample: '2026-12-04', from: 'date' },
  { key: 'borrower.name', label: 'Borrower name', group: 'Borrower', kind: 'text', description: 'First, middle and last name', sample: 'Maria Lopez Santos', from: 'borrower' },
  { key: 'borrower.address', label: 'Borrower address', group: 'Borrower', kind: 'text', description: 'Address, barangay, city, province', sample: '12 Rizal St., Poblacion, Makati City, Metro Manila', from: 'address' },
  { key: 'borrower.mobile', label: 'Mobile number', group: 'Borrower', kind: 'text', description: 'As registered', sample: '9171234567', from: 'mobile' },
  { key: 'borrower.email', label: 'Email', group: 'Borrower', kind: 'text', description: 'As registered', sample: 'maria.santos@email.com', from: 'email' },
  { key: 'borrower.tin', label: 'TIN', group: 'Borrower', kind: 'text', description: 'Tax Identification Number', sample: '123-456-789-000', from: 'tin' },
  { key: 'borrower.spouse', label: 'Spouse name', group: 'Borrower', kind: 'text', description: "The spouse's first and last name", sample: 'Jose Santos', from: 'spouse' },
  { key: 'loan.amount', label: 'Loan amount', group: 'Loan', kind: 'amount', description: "The Credit Approval's recommendation, else the amount applied for", sample: '500,000.00', from: 'amount' },
  { key: 'loan.term', label: 'Term (months)', group: 'Loan', kind: 'number', description: 'In months', sample: '24', from: 'term' },
  { key: 'loan.interest_rate', label: 'Interest rate (% p.a.)', group: 'Loan', kind: 'number', description: "The Credit Approval's recommended rate", sample: '18', from: 'rate' },
  { key: 'collateral.description', label: 'Collateral', group: 'Collateral', kind: 'text', description: 'The first offered collateral — type and location', sample: 'Real Estate — Makati City', from: 'collateral' },
  { key: 'collateral.tct_no', label: 'TCT / Ref. No.', group: 'Collateral', kind: 'text', description: "The first offered collateral's reference number", sample: 'TCT-2024-00981', from: 'tct' },
  { key: 'collateral.list', label: 'All collateral', group: 'Collateral', kind: 'list', description: 'Every offered collateral, one per line', sample: 'Real Estate — TCT-2024-00981 — Makati City', from: 'collateralList' },
];

export const SYSTEM_FIELD_GROUPS = ['Application', 'Borrower', 'Loan', 'Collateral'] as const;

const SYSTEM_BY_KEY = new Map(SYSTEM_FIELDS.map((field) => [field.key, field]));

export const TYPED_FIELD_TYPES: { value: TypedFieldType; label: string }[] = [
  { value: 'text', label: 'Text' },
  { value: 'number', label: 'Number' },
  { value: 'amount', label: 'Amount' },
  { value: 'date', label: 'Date' },
  { value: 'signatory', label: 'Signatory' },
  { value: 'image', label: 'Image' },
];

/** The automatic forms, by the type they need. */
export const AUTOMATIC_SUFFIXES: { suffix: string; on: (TypedFieldType | SystemFieldKind)[]; example: string; reads: string }[] = [
  { suffix: '_words', on: ['amount', 'number', 'date'], example: 'loan.amount_words', reads: 'FIVE HUNDRED THOUSAND AND 00/100 · 30th day of November 2026' },
  { suffix: '_day', on: ['date'], example: 'date.today_day', reads: '30th' },
  { suffix: '_month_year', on: ['date'], example: 'date.today_month_year', reads: 'November 2026' },
  { suffix: '_position', on: ['signatory'], example: 'mortgagee_signatory_position', reads: 'President' },
];

export type PlaceholderCategory = 'system' | 'list' | 'typed' | 'automatic' | 'unknown' | 'invalid';

export type FoundPlaceholder = {
  /** As written in the template. */
  raw: string;
  name: string;
  category: PlaceholderCategory;
  /** An automatic form's field (typed name or system key). */
  base?: string;
  suffix?: string;
  /** An unknown or invalid placeholder: what is wrong, and the closest system field. */
  message?: string;
  suggestion?: string;
  /** An image's size, in cm. */
  width?: string;
  height?: string;
};

const NAME = /^([A-Za-z][\w.]*)(?::(\d+(?:\.\d+)?)cm)?(?::(\d+(?:\.\d+)?)cm)?$/;

function distance(a: string, b: string): number {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    let previous = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const current = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1));
      previous = current;
    }
  }
  return row[b.length];
}

/** The closest system field to a mistyped dotted name (within a few letters). */
export function closestSystemField(name: string): string | undefined {
  let best: { key: string; score: number } | undefined;
  SYSTEM_FIELDS.forEach(({ key }) => {
    const score = distance(name.toLowerCase(), key);
    if (!best || score < best.score) best = { key, score };
  });
  return best && best.score <= Math.max(3, Math.floor(name.length / 4)) ? best.key : undefined;
}

const splitSuffix = (name: string) => {
  const match = AUTOMATIC_SUFFIXES.find(({ suffix }) => name.endsWith(suffix) && name.length > suffix.length);
  return match ? { base: name.slice(0, -match.suffix.length), suffix: match.suffix } : null;
};

/** The type a typed field starts as, from its name (the uploader can change it). */
export function inferFieldType(name: string): TypedFieldType {
  const lower = name.toLowerCase();
  if (lower.endsWith('_signatory') || lower === 'signatory') return 'signatory';
  if (/(image|screenshot|photo|scan)/.test(lower)) return 'image';
  if (/(amount|price|fee|principal|value)/.test(lower)) return 'amount';
  if (/date/.test(lower)) return 'date';
  return 'text';
}

/** "spouse_name" → "Spouse Name". */
export const labelFromName = (name: string) =>
  name
    .split(/[_.]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

/** Every placeholder in the template's text, once each, in the order they first appear. */
export function parsePlaceholders(text: string): FoundPlaceholder[] {
  const found = new Map<string, FoundPlaceholder>();
  const add = (item: FoundPlaceholder) => {
    if (!found.has(item.raw)) found.set(item.raw, item);
  };

  // The old {{name}} format.
  Array.from(text.matchAll(/\{\{\s*([^{}]*?)\s*\}\}/g)).forEach(([raw, inner]) =>
    add({ raw, name: inner, category: 'invalid', message: `Old format — write \${${inner || 'name'}}` })
  );

  // ${…} — what a name may be, then what kind of field it is.
  const plain: { raw: string; name: string; width?: string; height?: string }[] = [];
  Array.from(text.matchAll(/\$\{([^{}\n]*)\}/g)).forEach(([raw, inner]) => {
    const match = NAME.exec(inner.trim());
    if (!match || inner !== inner.trim()) {
      add({
        raw,
        name: inner,
        category: 'invalid',
        message: !inner.trim() ? 'Empty placeholder' : 'Use letters, numbers and _ only (no spaces), e.g. ${spouse_name}',
      });
      return;
    }
    plain.push({ raw, name: match[1], width: match[2], height: match[3] });
  });
  // An opening ${ that never closes.
  Array.from(text.matchAll(/\$\{(?![^{}\n]*\})[^\n]{0,30}/g)).forEach(([raw]) =>
    add({ raw, name: raw.slice(2), category: 'invalid', message: 'Missing the closing }' })
  );

  const typedNames = new Set(plain.filter(({ name }) => !name.includes('.')).map(({ name }) => name));
  plain.forEach(({ raw, name, width, height }) => {
    if (name.includes('.')) {
      const system = SYSTEM_BY_KEY.get(name);
      if (system) {
        add({ raw, name, category: system.kind === 'list' ? 'list' : 'system' });
        return;
      }
      const split = splitSuffix(name);
      const base = split && SYSTEM_BY_KEY.get(split.base);
      if (split && base) {
        const rule = AUTOMATIC_SUFFIXES.find(({ suffix }) => suffix === split.suffix);
        if (rule?.on.includes(base.kind)) {
          add({ raw, name, category: 'automatic', base: split.base, suffix: split.suffix });
          return;
        }
        add({ raw, name, category: 'unknown', message: `${split.suffix} needs ${rule?.on.join(' / ')} — ${base.key} is ${base.kind}` });
        return;
      }
      const suggestion = closestSystemField(name);
      add({ raw, name, category: 'unknown', suggestion, message: 'Not a system field' });
      return;
    }
    // An automatic form of a typed field — written in the template, or (${release_date_words}
    // alone) one whose name says it is of the right type: that field is then asked for too.
    const split = splitSuffix(name);
    const rule = split && AUTOMATIC_SUFFIXES.find(({ suffix }) => suffix === split.suffix);
    if (split && rule && (typedNames.has(split.base) || rule.on.includes(inferFieldType(split.base)))) {
      add({ raw, name, category: 'automatic', base: split.base, suffix: split.suffix });
      return;
    }
    add({ raw, name, category: 'typed', width, height });
  });

  return Array.from(found.values());
}

// ----------------------------------------------------------------------
// The stored template (legal-template-store.ts) and what the generator makes of it.

export type TypedFieldConfig = {
  name: string;
  label: string;
  type: TypedFieldType;
  /** A signatory's name, a date (YYYY-MM-DD) or text. */
  defaultValue: string;
  required: boolean;
  help: string;
  order: number;
};

export type TemplateVersion = {
  version: number;
  /** Draft (2026-12-04): saved, not used by the Legal step until published. At most one, the last.
   * Unpublished: taken out of use from the table — kept as it was (documents generated from it keep
   * it) and can be published again. */
  status: 'draft' | 'published' | 'unpublished';
  publishedAt: string | null;
  fileName: string;
  fileSize: number;
  uploadedAt: string;
  uploadedBy: string;
  /** The .docx as HTML (mammoth), the placeholders kept as written. */
  html: string;
  /** Its plain text — what the placeholders are read from. */
  text: string;
  fields: TypedFieldConfig[];
  remarks: string;
};

export type ManagedTemplate = {
  id: string;
  docKey: GeneratedDocKey;
  title: string;
  /** Deleted templates are archived: what was generated from them still renders. */
  status: 'active' | 'archived';
  createdAt: string;
  updatedAt: string;
  versions: TemplateVersion[];
  /** Made by Fill with Sample Data (sample-legal-templates.ts) — Remove Sample Data takes it out. */
  sample?: boolean;
};

/** The typed fields for a parsed template: the existing set-up kept by name, new ones inferred. */
export function typedFieldsFor(found: FoundPlaceholder[], existing: TypedFieldConfig[] = []): TypedFieldConfig[] {
  const byName = new Map(existing.map((field) => [field.name, field]));
  // In the order they appear; a typed field written only through its automatic form
  // (${release_date_words}) is asked for where that form first appears.
  const typed: { name: string; width?: string }[] = [];
  found.forEach((item) => {
    const name = item.category === 'typed' ? item.name : item.category === 'automatic' && item.base && !item.base.includes('.') ? item.base : null;
    if (name && !typed.some((field) => field.name === name)) typed.push({ name, width: item.category === 'typed' ? item.width : undefined });
  });
  return typed
    .map((item, index) => {
      const kept = byName.get(item.name);
      if (kept) return kept;
      const type = item.width ? 'image' : inferFieldType(item.name);
      return { name: item.name, label: labelFromName(item.name), type, defaultValue: '', required: type !== 'image', help: '', order: index + 1 };
    })
    .sort((a, b) => a.order - b.order);
}

/** What still keeps the template from being saved — empty when it can be. */
export function templateProblems(found: FoundPlaceholder[], fields: TypedFieldConfig[]): string[] {
  const problems: string[] = [];
  const unknown = found.filter((item) => item.category === 'unknown').length;
  const invalid = found.filter((item) => item.category === 'invalid').length;
  if (!found.length) problems.push('The template has no placeholders');
  if (unknown) problems.push(`${unknown} unknown system ${unknown === 1 ? 'field' : 'fields'}`);
  if (invalid) problems.push(`${invalid} ${invalid === 1 ? 'placeholder' : 'placeholders'} written wrong`);
  if (fields.some((field) => !field.label.trim())) problems.push('Every typed field needs a label');
  const types = new Map(fields.map((field) => [field.name, field.type]));
  found
    .filter((item) => item.category === 'automatic' && item.base && types.has(item.base))
    .forEach((item) => {
      const rule = AUTOMATIC_SUFFIXES.find(({ suffix }) => suffix === item.suffix);
      const type = types.get(item.base!)!;
      if (rule && !rule.on.includes(type)) problems.push(`\${${item.name}} needs ${item.base} to be ${rule.on.join(' / ')}`);
    });
  return problems;
}

const KIND: Record<TypedFieldType, LegalTemplateField['kind']> = {
  text: 'text',
  number: 'number',
  amount: 'money',
  date: 'date',
  signatory: 'signatory',
  image: 'image',
};
const SYSTEM_KIND: Record<SystemFieldKind, LegalTemplateField['kind']> = {
  text: 'text',
  amount: 'money',
  number: 'number',
  date: 'date',
  list: 'text',
};

/** Word's runs can split a placeholder (`${<strong>name</strong>}`) — put it back together. */
export function joinSplitPlaceholders(html: string): string {
  return html.replace(/\$(?:<[^>]+>)*\{((?:[^{}<]|<[^>]+>)*)\}/g, (_, inner: string) => `\${${inner.replace(/<[^>]+>/g, '')}}`);
}

/** One version as the generator's template: the system fields it uses (prefilled), then the typed ones. */
export function toLegalTemplate(template: ManagedTemplate, version: TemplateVersion): LegalTemplate {
  const found = parsePlaceholders(version.text);
  const system: LegalTemplateField[] = found
    .filter((item) => item.category === 'system' || item.category === 'list')
    .map((item) => {
      const field = SYSTEM_BY_KEY.get(item.name)!;
      return {
        key: field.key,
        label: field.label,
        kind: SYSTEM_KIND[field.kind],
        from: field.from,
        required: false,
        span: field.kind === 'list' || field.key === 'borrower.address' ? 12 : undefined,
      };
    });
  // A system field used only through an automatic form (${loan.amount_words}) still needs its value.
  found
    .filter((item) => item.category === 'automatic' && item.base?.includes('.') && !system.some((field) => field.key === item.base))
    .forEach((item) => {
      const field = SYSTEM_BY_KEY.get(item.base!)!;
      system.push({ key: field.key, label: field.label, kind: SYSTEM_KIND[field.kind], from: field.from, required: false });
    });
  const typed: LegalTemplateField[] = [...version.fields]
    .sort((a, b) => a.order - b.order)
    .map((field) => ({
      key: field.name,
      label: field.label,
      kind: KIND[field.type],
      required: field.required,
      initial: field.defaultValue || undefined,
      help: field.help || undefined,
      span: field.type === 'image' ? 12 : undefined,
    }));
  return {
    key: template.docKey,
    title: template.title,
    fields: [...system, ...typed],
    body: joinSplitPlaceholders(version.html),
    source: `${template.id}@${version.version}`,
  };
}
