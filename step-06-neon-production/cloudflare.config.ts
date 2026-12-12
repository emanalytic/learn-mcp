import { existsSync, readFileSync } from "node:fs";
import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

// `cf dev` gives the Worker the values in `.dev.vars`, but it evaluates this file
// before that, so `process.env` sees only the shell. Read the local values here
// too, so `npm run dev` works from any new terminal without exporting them.
function readDevVars(): Record<string, string> {
	const path = new URL(".dev.vars", import.meta.url);
	if (!existsSync(path)) {
		return {};
	}
	const values: Record<string, string> = {};
	for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
		const match = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);
		if (match) {
			values[match[1]] = match[2].replace(/^(['"])(.*)\1$/, "$2");
		}
	}
	return values;
}

const localVariables = readDevVars();
const setting = (name: string) => process.env[name] ?? localVariables[name];

export default defineConfig(({ mode }) => {
	const hyperdriveId = setting("HYPERDRIVE_ID");
	const localConnectionString = setting("HYPERDRIVE_LOCAL_CONNECTION_STRING");

	if (mode === "development" && !hyperdriveId) {
		console.warn(
			"[config] HYPERDRIVE_ID is missing from .dev.vars (or the environment), so the HYPERDRIVE binding is not declared and the sales tools will fail.",
		);
	}

	return {
		worker: {
			name: "learn-mcp-step-06",
			compatibilityDate: "2026-12-12",
			entrypoint,
			env: {
				AUTH_DB: bindings.d1({ name: "learn-mcp-step-06-auth" }),
				BETTER_AUTH_SECRET: bindings.secret(),
				BETTER_AUTH_URL: bindings.text("http://localhost:5173"),
				MCP_RESOURCE_URL: bindings.text("http://localhost:5173/mcp"),
				...(hyperdriveId
					? {
							HYPERDRIVE: bindings.hyperdrive({
								id: hyperdriveId,
								dev:
									mode === "development" && localConnectionString
										? { connectionString: localConnectionString }
										: undefined,
							}),
						}
					: {}),
			},
		},
	};
});
