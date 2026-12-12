import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

const hyperdriveId = process.env.HYPERDRIVE_ID;
const localConnectionString = process.env.HYPERDRIVE_LOCAL_CONNECTION_STRING;

export default defineConfig({
	worker: {
		name: "learn-mcp-step-06",
		compatibilityDate: "2026-12-12",
		entrypoint,
		env: {
			AUTH_DB: bindings.d1({ name: "learn-mcp-step-06-auth" }),
			...(hyperdriveId
				? {
						HYPERDRIVE: bindings.hyperdrive({
							id: hyperdriveId,
							dev: localConnectionString ? { connectionString: localConnectionString } : undefined,
						}),
					}
				: {}),
		},
	},
});
