import { withTransaction } from "./index";
import { seedData } from "./seed";

withTransaction(seedData).catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
