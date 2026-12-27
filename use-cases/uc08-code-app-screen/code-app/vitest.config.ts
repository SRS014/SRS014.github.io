// Unit tests run without the Power Apps Vite plugin: the pricing code doesn't need the host.
import { defineConfig } from "vitest/config";
export default defineConfig({ test: { include: ["src/**/*.test.ts"] } });
