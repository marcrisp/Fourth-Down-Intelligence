import { Unavailable } from "@/components/Unavailable";
import { COLLEGE_ISSUE_URL } from "@/lib/college";

export const metadata = { title: "College football" };

export default function CollegePage() {
  return (
    <main className="wrap">
      <div className="page-head"><h1>College football</h1></div>
      <Unavailable title="College football data isn't connected yet.">
        Teams, rankings, schedules and rosters will come from the CollegeFootballData API, which needs an API key. Progress is tracked
        in <a href={COLLEGE_ISSUE_URL}>issue #2</a>. Nothing is shown here until real data is available.
      </Unavailable>
    </main>
  );
}
