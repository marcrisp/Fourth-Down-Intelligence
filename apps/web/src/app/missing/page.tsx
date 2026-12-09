import NotFound from "../not-found";

/** Target of Proxy's 404 rewrite for unknown team, player and game ids. */
export const metadata = { title: "Not found", robots: { index: false } };

export default function Missing() {
  return <NotFound />;
}
