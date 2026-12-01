import { connection } from "next/server";

/**
 * Red bar at the top on test systems. Set APP_ENVIRONMENT=test in the
 * environment of the test stack only; production leaves it unset.
 */
export async function EnvironmentBanner() {
  await connection();
  if (process.env.APP_ENVIRONMENT !== "test") return null;

  return (
    <div
      role="status"
      className="bg-red-600 px-4 py-1 text-center text-sm font-semibold text-white"
    >
      Testsystem – keine echten Daten
    </div>
  );
}
