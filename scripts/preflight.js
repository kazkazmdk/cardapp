import { checkProduction } from "../server/production.js";
try {
  checkProduction(process.env);
  console.log(
    "Configuration locale valide. Les connexions aux prestataires restent à vérifier.",
  );
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
}
