import {readFile,writeFile} from "node:fs/promises";
const source=await readFile(new URL("../prisma/schema.prisma",import.meta.url),"utf8");
if(!source.includes('provider = "sqlite"')) throw new Error("Expected SQLite source schema");
await writeFile(new URL("../prisma/postgresql.prisma",import.meta.url),source.replace('provider = "sqlite"','provider = "postgresql"'));
console.log("PostgreSQL schema generated from the canonical models.");
