import { createFileRoute, redirect } from "@tanstack/react-router";

// The app no longer asks for sign-in; old links to /auth land on the farm.
export const Route = createFileRoute("/auth")({
  beforeLoad: () => {
    throw redirect({ to: "/" });
  },
});
