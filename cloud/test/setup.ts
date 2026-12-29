// Runs before every test file (bunfig.toml): a separate database and a stand-in for the box.
process.env.DATABASE_URL = "postgres://postgres@127.0.0.1:54329/reelbird_cloud_test";
process.env.DEV = "1";
// Stands in for the box's Cash Register: `open` holds what each account has bought, `asked` what we sent.
export const box = {
  open: new Map<string, object[]>(),
  asked: [] as { path: string; body: Record<string, any> }[],
  down: false,
};
const server = Bun.serve({
  port: 0,
  hostname: "127.0.0.1",
  async fetch(request) {
    const path = new URL(request.url).pathname.split("/").at(-1)!;
    const body = (await request.json()) as Record<string, any>;
    box.asked.push({ path, body });
    if (box.down) return Response.json({ error: "down" }, { status: 503 });
    if (path === "access") return Response.json({ open: box.open.get(String(body.for)) ?? [] });
    return Response.json({ url: `https://checkout.stripe.com/c/${path}/test`, state: path });
  },
});
server.unref();
process.env.TIFFIN_PAYMENTS_URL = `http://127.0.0.1:${server.port}/_tiffin/pay`;
process.env.TIFFIN_PAYMENTS_KEY = "test-key";
// Sign in the way production does: an emailed link, kept in memory instead of sent.
process.env.DEV_INSTANT_LOGIN = "0";
process.env.MAIL_CAPTURE = "1";
