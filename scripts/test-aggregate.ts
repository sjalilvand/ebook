// تست مستقیم aggregateFile
import { readFileSync, writeFileSync } from "node:fs";
import { aggregateFile } from "../src/lib/pyar/aggregate";

async function main() {
  const buf = readFileSync("/home/z/my-project/public/samples/کارتکس مراکز نیکوکاری.csv");
  const file = new File([buf], "کارتکس مراکز نیکوکاری.csv");
  const stat = await aggregateFile(file, "کارتکس مراکز نیکوکاری.csv");
  console.log("defId:", stat.defId, "rows:", stat.rows, "detectedBy:", stat.detectedBy);
  console.log("headers:", stat.cols.slice(0, 10).map((c) => c.name));
  console.log("vazeiat:", JSON.stringify(stat.metrics.vazeiat));
  console.log("ostan:", JSON.stringify((stat.metrics.ostan?.values || []).slice(0, 3)));
}
main();
