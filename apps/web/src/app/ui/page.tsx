import { Chip, DataTable, Panel, SourceBadge, Stat, StatGrid, Timestamp, Unavailable, ValueKind } from "@/components/ui";

/**
 * Living reference for the shared UI primitives. Examples use neutral
 * placeholder text ("Label", "Value"), never made-up football figures.
 * Not linked from navigation and not indexed.
 */
export const metadata = { title: "UI primitives", robots: { index: false } };

const EXAMPLE_TIME = new Date("2026-12-09T17:30:00Z");

function Example({ name, usage, children }: { name: string; usage: string; children: React.ReactNode }) {
  return (
    <Panel id={`ex-${name.toLowerCase()}`} title={name} aside={<code className="label">{usage}</code>} body>
      {children}
    </Panel>
  );
}

export default function UiPage() {
  return (
    <main className="wrap">
      <div className="page-head">
        <div>
          <h1>UI primitives</h1>
          <p>Shared building blocks for every page. Source: <code>src/components/ui</code>. Examples use placeholder text, not data.</p>
        </div>
      </div>

      <Example name="Panel" usage={`<Panel id title aside note body>`}>
        <Panel id="ex-inner" title="Title" aside={<span className="label">Aside</span>} note="Note: sources and caveats go here." body>
          Panel content.
        </Panel>
      </Example>

      <Example name="DataTable" usage={`<DataTable caption>`}>
        <DataTable caption="Example table">
          <thead><tr><th scope="col">Column</th><th scope="col" className="r">Number</th></tr></thead>
          <tbody><tr><th scope="row" style={{ fontWeight: 500 }}>Row label</th><td className="r mono">Value</td></tr></tbody>
        </DataTable>
      </Example>

      <Example name="StatGrid" usage={`<StatGrid><Stat label>value</Stat></StatGrid>`}>
        <StatGrid>
          <Stat label="Label">Value</Stat>
          <Stat label="Label">Value</Stat>
          <Stat label="Label">Value</Stat>
        </StatGrid>
      </Example>

      <Example name="Timestamp" usage={`<Timestamp date kind="updated|kickoff">`}>
        <p>Updated: <Timestamp date={EXAMPLE_TIME} /> · Kickoff: <Timestamp date={EXAMPLE_TIME} kind="kickoff" /> · Missing: <Timestamp date={null} /></p>
      </Example>

      <Example name="SourceBadge" usage={`<SourceBadge source href at>`}>
        <SourceBadge source="Provider name" href="https://example.com" at={EXAMPLE_TIME} />
      </Example>

      <Example name="Chip" usage={`<Chip tone="neutral|ok|warn|accent">`}>
        <p style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <Chip>Neutral</Chip><Chip tone="ok">Final</Chip><Chip tone="warn">Failed</Chip><Chip tone="accent">Linked</Chip>
        </p>
      </Example>

      <Example name="ValueKind" usage={`<ValueKind kind>`}>
        <p style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <ValueKind kind="reported" /><ValueKind kind="published" /><ValueKind kind="model" />
          <ValueKind kind="projected" /><ValueKind kind="estimated" /><ValueKind kind="illustrative" />
        </p>
        <p className="dim small" style={{ marginTop: "0.6rem" }}>Required next to any figure that isn&apos;t a directly reported fact. Hover for the definition.</p>
      </Example>

      <Example name="Unavailable" usage={`<Unavailable title>reason</Unavailable>`}>
        <Unavailable title="This data isn't connected yet.">Say what is missing, why, and what will fix it. Never fill the gap.</Unavailable>
      </Example>
    </main>
  );
}
