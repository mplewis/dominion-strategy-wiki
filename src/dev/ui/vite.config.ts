import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

/** Vite configuration for development and production builds */
export default defineConfig(({ command, mode }) => {
	const isDev = command === "serve" || mode === "development";

	return {
		plugins: [react({ jsxImportSource: undefined, jsxRuntime: "automatic" })],
		define: {
			"process.env.NODE_ENV": JSON.stringify(isDev ? "development" : "production"),
			__DEV__: isDev,
		},
		build: {
			minify: isDev ? false : "esbuild",
			sourcemap: isDev ? "inline" : false,
			rollupOptions: isDev
				? {
						output: {
							manualChunks: undefined,
						},
					}
				: undefined,
		},
		server: {
			port: 3000,
			proxy: {
				"/api": {
					target: "http://localhost:3001",
					changeOrigin: true,
				},
			},
		},
		optimizeDeps: {
			include: ["react", "react-dom"],
		},
	};
});
