#!/usr/bin/env node
import { randomBytes } from "crypto";

console.log("# Secrets für .env.local — kopieren und einfügen\n");
console.log(`AUTH_SECRET=${randomBytes(32).toString("base64")}`);
console.log(`ENCRYPTION_KEY=${randomBytes(32).toString("base64")}`);
console.log(`CRON_SECRET=${randomBytes(32).toString("hex")}`);
