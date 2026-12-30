import { describe, expect, test } from "bun:test";

// What the installed app depends on: where it looks for its screen, and that a new build installs
// over an older one.
const read = (path: string) => Bun.file(`${import.meta.dir}/../../${path}`).text();

describe("the published app", () => {
  test("takes its screen from the release branch", async () => {
    const page = await read("android/app/src/main/java/io/github/repturret/lyrics/web/AppPage.kt");
    expect(page).toContain(
      "https://raw.githubusercontent.com/Repturret/lyrics-furigana-android/release/web/app.html"
    );
  });

  test("numbers its builds above those already installed", async () => {
    const gradle = await read("android/app/build.gradle.kts");
    const base = Number(/versionCode = (\d+) \+/.exec(gradle)?.[1]);
    // The highest number installed from before the builds were counted from one again.
    expect(base).toBeGreaterThanOrEqual(19);
  });

  test("goes by the extension's name", async () => {
    const manifest = await read("android/app/src/main/AndroidManifest.xml");
    expect(manifest).toContain('android:label="Lyrics Furigana"');
    for (const path of ["web/build.ts", "web/src/app.ts", "android/app/src/main/java/io/github/repturret/lyrics/web/Bridge.kt"]) {
      expect([path, (await read(path)).includes("후리가나 가사")]).toEqual([path, false]);
    }
  });

  test("has a launcher icon of its own, themed ones included", async () => {
    const res = "android/app/src/main/res";
    const manifest = await read("android/app/src/main/AndroidManifest.xml");
    expect(manifest).toContain('android:icon="@mipmap/ic_launcher"');
    const icon = await read(`${res}/mipmap-anydpi-v26/ic_launcher.xml`);
    for (const layer of ["background", "foreground", "monochrome"]) expect(icon).toContain(`<${layer} `);
    for (const [, name] of icon.matchAll(/@drawable\/(\w+)/g)) {
      expect(await read(`${res}/drawable/${name}.xml`)).toContain('android:viewportWidth="108"');
    }
  });

  test("is only released from the release branch", async () => {
    const workflow = await read(".github/workflows/android.yml");
    expect(workflow).toContain("github.ref == 'refs/heads/release'");
    expect(workflow).toContain("branches: [main, release]");
  });
});
