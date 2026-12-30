// Loads backend/.env. Import this first: other modules read process.env as they
// load. Variables already set in the shell win over the file.

import { existsSync } from "node:fs";
import { resolve } from "node:path";

const envFile = resolve(__dirname, "..", ".env");
if (existsSync(envFile)) process.loadEnvFile(envFile);
