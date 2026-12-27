/* Lets these scripts use the app's own TypeScript files, so a check tests the code that ships. */
import { existsSync, readFileSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";

registerHooks({
  resolve(name, context, next) {
    if (name.startsWith(".") && context.parentURL && !/\.\w+$/.test(name)) {
      const url = new URL(name + ".ts", context.parentURL);
      if (existsSync(fileURLToPath(url))) return next(url.href, context);
    }
    return next(name, context);
  },
});
if (existsSync(".env.local")) for (const line of readFileSync(".env.local", "utf8").split("\n")) {
  const [, name, value] = line.match(/^(\w+)="?(.*?)"?$/) ?? [];
  if (name && process.env[name] === undefined && value) process.env[name] = value;
}
