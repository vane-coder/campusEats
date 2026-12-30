// Sets a vendor's login password in the database named by DATABASE_URL.
//   npm run vendor:password -- tech-junction
// The password is read from the prompt so it stays out of the shell history.

import "../env"; // must stay first
import { createInterface } from "node:readline/promises";
import { hashPassword } from "../auth";
import { getStore, hasDatabase } from "../data/store";

async function main() {
  const vendorId = process.argv[2];
  if (!vendorId) throw new Error("Usage: npm run vendor:password -- <vendor-id>");
  if (!hasDatabase()) throw new Error("Set DATABASE_URL first: the mock data is not saved anywhere.");

  const store = await getStore();
  const vendor = await store.getVendor(vendorId);
  if (!vendor) throw new Error(`No vendor with id "${vendorId}"`);

  const prompt = createInterface({ input: process.stdin, output: process.stdout });
  const password = (await prompt.question(`New password for ${vendor.name}: `)).trim();
  prompt.close();
  if (password.length < 8) throw new Error("Use at least 8 characters");

  await store.setVendorPasswordHash(vendorId, hashPassword(password));
  console.log(`Password saved for ${vendor.name}.`);
}

main().then(
  () => process.exit(0),
  (e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  }
);
