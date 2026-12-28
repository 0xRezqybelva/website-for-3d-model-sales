import { env } from "./env";
import { isAdmin } from "./auth";

export class HttpError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export const redirectTo = (path: string) =>
  new Response(null, { status: 303, headers: { Location: new URL(path, env.appUrl).toString() } });

export function assertSameOrigin(req: Request) {
  if (req.headers.get("origin") !== env.appUrl.origin) {
    throw new HttpError(403, `Open the site at ${env.appUrl.origin} and try again.`);
  }
}

type Handler<C> = (req: Request, ctx: C) => Promise<Response>;

export const route = <C>(handler: Handler<C>): Handler<C> => async (req, ctx) => {
  try {
    return await handler(req, ctx);
  } catch (e) {
    if (e instanceof HttpError) return new Response(e.message, { status: e.status });
    console.error(e);
    return new Response("Something went wrong.", { status: 500 });
  }
};

export const adminRoute = <C>(handler: Handler<C>) => route<C>(async (req, ctx) => {
  if (!(await isAdmin())) throw new HttpError(401, "Admin login required.");
  assertSameOrigin(req);
  return handler(req, ctx);
});
