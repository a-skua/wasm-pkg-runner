import { assertEquals, assertThrows } from "@std/assert";
import {
  type Config,
  globalConfigPath,
  resolvePackage,
  type WasmPackageName,
} from "./config.ts";
import type { WasmFilePathName, WasmReferenceName } from "./pull.ts";
import { none, some } from "@askua/core/option";
import { ok } from "@askua/core/result";
import type { Env } from "./env.ts";
import type { Path } from "./types.ts";

Deno.test("globalConfigPath: WASM_PKG_RUNNER_CONFIG が設定されている場合、そのパスを返す", () => {
  const result = globalConfigPath({
    home: none(),
    configPath: some(
      "/custom/config.toml" as Env<
        "WASM_PKG_RUNNER_CONFIG",
        Path<"globalConfig">
      >,
    ),
  });
  assertEquals(result, ok("/custom/config.toml" as Path<"globalConfig">));
});

Deno.test("globalConfigPath: HOME からデフォルトパスを解決する", () => {
  const result = globalConfigPath({
    home: some("/home/user" as Env<"HOME", Path<"home">>),
    configPath: none(),
  });
  assertEquals(
    result,
    ok(
      "/home/user/.config/wasm-pkg-runner/config.toml" as Path<"globalConfig">,
    ),
  );
});

Deno.test("globalConfigPath: WASM_PKG_RUNNER_CONFIG が HOME より優先される", () => {
  const result = globalConfigPath({
    home: some("/home/user" as Env<"HOME", Path<"home">>),
    configPath: some(
      "/override/path.toml" as Env<
        "WASM_PKG_RUNNER_CONFIG",
        Path<"globalConfig">
      >,
    ),
  });
  assertEquals(result, ok("/override/path.toml" as Path<"globalConfig">));
});

Deno.test("globalConfigPath: どちらも未設定の場合エラーを返す", () => {
  const result = globalConfigPath({
    home: none(),
    configPath: none(),
  });
  assertThrows(() => result.unwrap());
});

Deno.test("resolvePackage: config にない OCI reference はそのまま reference として扱う", () => {
  const pkg = resolvePackage(
    { packages: {} },
    "ghcr.io/a-skua/example-cli:2026.3.14" as WasmReferenceName,
  );
  assertEquals(pkg, {
    reference: "ghcr.io/a-skua/example-cli:2026.3.14" as WasmReferenceName,
  });
});

Deno.test("resolvePackage: config にない .wasm ファイルは path として扱う", () => {
  const pkg = resolvePackage(
    { packages: {} },
    "./target/app.wasm" as WasmFilePathName,
  );
  assertEquals(pkg, { path: "./target/app.wasm" as WasmFilePathName });
});

Deno.test("resolvePackage: config にない短い名前は空の設定を返す", () => {
  const pkg = resolvePackage(
    { packages: {} },
    "example:0.1.0" as WasmPackageName,
  );
  assertEquals(pkg, {});
});

Deno.test("resolvePackage: config に一致する reference があればその設定を使う", () => {
  const ref = "ghcr.io/a-skua/example-cli:2026.3.14" as WasmReferenceName;
  const config = {
    packages: { example: { reference: ref, run: { args: [] } } },
  } as unknown as Config;
  assertEquals(
    resolvePackage(config, ref),
    config.packages["example" as never],
  );
});
