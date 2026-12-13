import { requireIdentity, type PersonIdentity } from "../../cursor/identity";

export type Viewer = {
  ownerKey: string;
  name: string;
  simulated: boolean;
};

export async function requireViewer(
  request: Request,
): Promise<Viewer | Response> {
  const identity = await requireIdentity(request);
  if (identity instanceof Response) return identity;
  if (identity.kind !== "person") {
    return Response.json(
      { error: "API keys cannot manage personal tasks" },
      { status: 403, headers: { "cache-control": "private, no-store" } },
    );
  }
  return toViewer(identity);
}

function toViewer(identity: PersonIdentity): Viewer {
  return {
    ownerKey: `${identity.sub}:${identity.stage}`,
    name: identity.name || "You",
    simulated: identity.simulated,
  };
}

export const privateHeaders = {
  "cache-control": "private, no-store",
} as const;
