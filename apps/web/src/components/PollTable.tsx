import Link from "next/link";
import type { PollRelease } from "@/data/college";
import { formatRecord, type TeamRecord } from "@/lib/records";
import { DataTable, Timestamp } from "@/components/ui";

export function PollTable({ release, records, limit }: { release: PollRelease; records: Map<number, TeamRecord>; limit?: number }) {
  const rows = limit ? release.entries.slice(0, limit) : release.entries;
  // The committee ranks without votes; CFBD reports 0 points, which would read as a real tally.
  const voted = release.poll !== "Playoff Committee Rankings";
  return (
    <>
      <DataTable caption={<>{release.poll}, {release.season} week {release.week}</>}>
          <thead>
            <tr><th scope="col" className="r">#</th><th scope="col">Team</th><th scope="col" className="r">Record</th>{voted && <><th scope="col" className="r">Points</th><th scope="col" className="r">1st</th></>}</tr>
          </thead>
          <tbody>
            {rows.map((e) => (
              <tr key={e.teamId}>
                <td className="r mono">{e.rank ?? ""}</td>
                <th scope="row" style={{ fontWeight: 500 }}>
                  <span className="team-dot" style={{ ["--c" as string]: e.color ?? undefined, marginRight: "0.5rem" }} aria-hidden="true" />
                  <Link href={`/college/teams/${e.teamAbbr.replace(/^cfbd-/, "")}`}>{e.school}</Link>
                </th>
                <td className="r mono">{formatRecord(records.get(e.teamId))}</td>
                {voted && <><td className="r mono">{e.points ?? "n/a"}</td><td className="r mono dim">{e.firstPlaceVotes || ""}</td></>}
              </tr>
            ))}
          </tbody>
      </DataTable>
      <p className="table-note">
        {release.poll}, {release.seasonType === "postseason" ? "postseason" : `week ${release.week}`}. Recorded <Timestamp date={release.capturedAt} /> from CollegeFootballData.
        {voted ? "" : " The committee ranks teams without votes, so there are no points."}
      </p>
    </>
  );
}
