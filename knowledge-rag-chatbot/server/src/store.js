import fs from "node:fs/promises";
import path from "node:path";

const dataDir = path.resolve(process.env.DATA_DIR || "./data");
const storeFile = path.join(dataDir, "vectors.json");

export async function readStore() {
  await fs.mkdir(dataDir, { recursive: true });
  try {
    return JSON.parse(await fs.readFile(storeFile, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") return { documents: [], chunks: [] };
    throw error;
  }
}

export async function writeStore(store) {
  await fs.mkdir(dataDir, { recursive: true });
  const temp = `${storeFile}.tmp`;
  await fs.writeFile(temp, JSON.stringify(store), "utf8");
  await fs.rename(temp, storeFile);
}
