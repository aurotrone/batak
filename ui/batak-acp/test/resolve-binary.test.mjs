import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import test from "node:test";
import { isAbsolute, join, relative, resolve } from "node:path";

import * as publicApi from "../dist/index.js";
import { resolveBatakBinaryForRuntime } from "../dist/resolve-binary.js";

const supportedPlatforms = [
  ["darwin", "arm64", "@aaif/batak-binary-darwin-arm64", "batak"],
  ["darwin", "x64", "@aaif/batak-binary-darwin-x64", "batak"],
  ["linux", "arm64", "@aaif/batak-binary-linux-arm64", "batak"],
  ["linux", "x64", "@aaif/batak-binary-linux-x64", "batak"],
  ["win32", "x64", "@aaif/batak-binary-win32-x64", "batak.exe"],
];

function setBatakBinary(t, value) {
  const original = process.env.BATAK_BINARY;
  process.env.BATAK_BINARY = value;
  t.after(() => {
    if (original === undefined) {
      delete process.env.BATAK_BINARY;
    } else {
      process.env.BATAK_BINARY = original;
    }
  });
}

for (const [
  platform,
  arch,
  packageName,
  executableName,
] of supportedPlatforms) {
  test(`resolves ${platform}-${arch}`, () => {
    let resolvedSpecifier;
    let checkedPath;
    const fixturePackageRoot = join("/fixtures", packageName);

    const result = resolveBatakBinaryForRuntime(platform, arch, {
      resolvePackageJson(specifier) {
        resolvedSpecifier = specifier;
        return join(fixturePackageRoot, "package.json");
      },
      isFile(path) {
        checkedPath = path;
        return true;
      },
    });

    assert.equal(resolvedSpecifier, `${packageName}/package.json`);
    assert.equal(result, resolve(fixturePackageRoot, "bin", executableName));
    assert.equal(checkedPath, result);
    assert.equal(isAbsolute(result), true);
  });
}

test("exports only the public resolver from the package root", () => {
  assert.deepEqual(Object.keys(publicApi), ["resolveBatakBinary"]);
});

test("uses BATAK_BINARY as an explicit override", (t) => {
  const directory = mkdtempSync(join(tmpdir(), "batak-acp-override-"));
  const binaryPath = join(directory, "batak");
  writeFileSync(binaryPath, "");
  setBatakBinary(t, relative(process.cwd(), binaryPath));

  t.after(() => {
    rmSync(directory, { recursive: true, force: true });
  });

  assert.equal(publicApi.resolveBatakBinary(), binaryPath);
});

test("rejects an invalid BATAK_BINARY override", (t) => {
  setBatakBinary(t, "missing-batak-binary");

  assert.throws(
    () => publicApi.resolveBatakBinary(),
    /BATAK_BINARY does not point to a file/,
  );
});

test("reports unsupported platform and architecture combinations", () => {
  assert.throws(
    () =>
      resolveBatakBinaryForRuntime("freebsd", "x64", {
        resolvePackageJson() {
          throw new Error("should not resolve a package");
        },
        isFile() {
          return false;
        },
      }),
    /No Batak npm binary is available for freebsd-x64/,
  );
});

test("reports a missing optional platform package", () => {
  assert.throws(
    () =>
      resolveBatakBinaryForRuntime("linux", "x64", {
        resolvePackageJson() {
          throw new Error("module not found");
        },
        isFile() {
          return false;
        },
      }),
    /Batak binary package @aaif\/batak-binary-linux-x64 is not installed/,
  );
});

test("reports a missing executable in an installed platform package", () => {
  assert.throws(
    () =>
      resolveBatakBinaryForRuntime("darwin", "arm64", {
        resolvePackageJson() {
          return join(
            "/fixtures",
            "@aaif/batak-binary-darwin-arm64/package.json",
          );
        },
        isFile() {
          return false;
        },
      }),
    /Batak executable from @aaif\/batak-binary-darwin-arm64 was not found/,
  );
});
