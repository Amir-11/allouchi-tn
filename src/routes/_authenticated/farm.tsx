import { createFileRoute, redirect } from "@tanstack/react-router";

// The farm is now the home screen; old links to /farm land there.
export const Route = createFileRoute("/_authenticated/farm")({
  beforeLoad: () => {
    throw redirect({ to: "/" });
  },
});
