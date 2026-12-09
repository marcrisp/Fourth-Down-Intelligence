/**
 * Says what kind of number the reader is looking at. Required next to any
 * figure that isn't a directly reported fact (ADR 0003, spec §4 and §5).
 */
export type ValueKindName = "reported" | "published" | "model" | "projected" | "estimated" | "illustrative";

const KINDS: Record<ValueKindName, { label: string; title: string }> = {
  reported: { label: "Reported", title: "As reported by the source, unchanged." },
  published: { label: "Published", title: "As published by the source at the time recorded; may have changed since." },
  model: { label: "Model", title: "Output of our model, not a source's figure. Inputs and assumptions are shown with it." },
  projected: { label: "Projected", title: "A forecast of a future result. It can be wrong." },
  estimated: { label: "Estimated", title: "Derived from incomplete data; see the explanation for how." },
  illustrative: { label: "Illustrative", title: "Sample figure for demonstration only. Not real data." },
};

export function ValueKind({ kind }: { kind: ValueKindName }) {
  const k = KINDS[kind];
  return (
    <span className={`value-kind value-kind--${kind}`} title={k.title}>
      {k.label}
    </span>
  );
}
