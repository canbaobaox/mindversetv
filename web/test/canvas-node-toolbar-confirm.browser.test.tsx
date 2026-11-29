import { afterAll, beforeAll, expect, test } from "bun:test";
import { chromium, type Browser } from "playwright";
import { productCss } from "./fixtures/product-css";

let browser: Browser;
let server: ReturnType<typeof Bun.serve>;

beforeAll(async () => {
    const bundle = await Bun.build({
        entrypoints: [import.meta.dir + "/fixtures/canvas-node-toolbar-harness.tsx"],
        target: "browser",
        define: {
            "import.meta.env.DEV": "true",
            "import.meta.env.PROD": "false",
            "import.meta.env.MODE": '"development"',
            "import.meta.env.VITE_CANVAS_LOCAL_MODE": '"true"',
            "import.meta.env.VITE_CANVAS_BACKEND_URL": '"/api"',
            "process.env.NODE_ENV": '"development"',
        },
        plugins: [{
            name: "source",
            setup(builder) {
                builder.onResolve({ filter: /^@\// }, (args) => ({ path: Bun.resolveSync("../src/" + args.path.slice(2), import.meta.dir) }));
            },
        }],
    });
    if (!bundle.success) throw new Error(bundle.logs.join("\n"));
    const js = await bundle.outputs.find((output) => output.path.endsWith(".js"))!.text();
    const css = await productCss();
    server = Bun.serve({
        port: 0,
        async fetch(req) {
            const path = new URL(req.url).pathname;
            if (path === "/harness.js") return new Response(js, { headers: { "Content-Type": "application/javascript" } });
            if (path === "/harness.css") return new Response(css, { headers: { "Content-Type": "text/css" } });
            if (path === "/api/ops/generation.estimate") {
                return Response.json({
                    code: 0,
                    data: {
                        operation: "generation.estimate",
                        result: {
                            items: [{ amount: null, label: "0.1183/次", variable: true, basis: "0.1183/次 × 1 张", text: "0.1183/次 × 1 张（梦由心生模型广场）" }],
                            summary: { amount: 0, priced: 1, unknown: 0, text: "预计费用：0.1183/次" },
                        },
                    },
                });
            }
            if (path.startsWith("/api/")) return Response.json({ code: 0, data: {} });
            return new Response('<!doctype html><html><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/harness.css"><body class="app-product-overlays app-user-overlays"><div id="root"></div><script type="module" src="/harness.js"></script></body></html>', { headers: { "Content-Type": "text/html" } });
        },
    });
    browser = await chromium.launch({ headless: true });
}, 60000);

afterAll(async () => { await browser?.close(); server?.stop(true); });

test("image template pick opens a confirm dialog; cancel does not submit, confirm does", async () => {
    const page = await browser.newPage({ viewport: { width: 1024, height: 768 } });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    try {
        await page.goto(`${server.url}`);
        const toolbar = page.getByRole("toolbar", { name: "节点快捷工具" });
        await toolbar.getByRole("button", { name: "生成图片", exact: true }).click();
        const picker = page.getByRole("menu", { name: "生成图片 · 选择视角" });
        await picker.getByRole("menuitem", { name: "自动曝光", exact: true }).click();
        const dialog = page.getByRole("dialog", { name: "确认生成图片" });
        await dialog.waitFor({ state: "visible" });
        expect(await dialog.textContent()).toContain("生成图片 · 自动曝光");
        expect(await dialog.textContent()).toContain("模型：image-a");
        await dialog.getByText("0.1183/次", { exact: true }).waitFor({ state: "visible" });
        await dialog.getByRole("button", { name: /取\s?消/ }).click();
        await dialog.waitFor({ state: "hidden" });
        expect(await page.getByTestId("calls").textContent()).toBe("[]");
        // 取消只关确认框，模板面板保持打开：再点同一模板，确认后提交。
        await picker.getByRole("menuitem", { name: "自动曝光", exact: true }).click();
        await dialog.waitFor({ state: "visible" });
        await dialog.getByRole("button", { name: "确认生成", exact: true }).click();
        await dialog.waitFor({ state: "hidden" });
        expect(JSON.parse((await page.getByTestId("calls").textContent())!)).toEqual([{ kind: "viewpoint", presetId: "auto-exposure" }]);
        expect(errors).toEqual([]);
    } finally { await page.close(); }
}, 30000);
