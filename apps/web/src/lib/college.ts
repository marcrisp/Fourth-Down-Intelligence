/** College football is gated on a CollegeFootballData key (issue #2). */
export const collegeConfigured = () => Boolean(process.env.CFBD_API_KEY);
export const COLLEGE_ISSUE_URL = "https://github.com/marcrisp/Fourth-Down-Intelligence/issues/2";
