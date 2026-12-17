import test from 'node:test';
import assert from 'node:assert/strict';
import { bumpPatch, tagChanges, applyPrep } from '../scripts/preview-release-prep.mjs';

test('release prep preview bumps the patch version only', () => {
  assert.equal(bumpPatch('0.4.1'), '0.4.2');
  assert.throws(() => bumpPatch('1.0.0-rc.1'));
});

test('release prep preview reads image tag changes from a values diff', () => {
  const diff = ['--- a/values.yaml', '+++ b/values.yaml', '@@ -16 +16 @@', '-  tag: "version-6.7.20"', '+  tag: "version-6.7.21"'].join('\n');
  assert.deepEqual(tagChanges(diff), [{ from: 'version-6.7.20', to: 'version-6.7.21' }]);
  assert.deepEqual(tagChanges('-  replicas: 1\n+  replicas: 2'), []);
});

test('release prep preview updates Chart.yaml, schema, chart README and the root README row', () => {
  const out = applyPrep({
    chart: 'scrutiny',
    chartYaml: 'name: scrutiny\nversion: 0.3.2\nappVersion: "v0.10.0-web"\nannotations:\n  artifacthub.io/images: |\n    - name: scrutiny\n      image: ghcr.io/analogj/scrutiny:v0.10.0-web\n',
    schema: '{"default": "v0.10.0-web"}',
    chartReadme: '| `image.tag` | string | `v0.10.0-web` | tag |\nhelm install s oci://x --version 0.3.2\n',
    rootReadme: '| [`scrutiny`](charts/scrutiny) | `0.3.2` | `v0.10.0-web` | Monitoring | Scrutiny |\n| [`other`](charts/other) | `0.3.2` | `v0.10.0-web` | x | y |\n',
  }, { oldVersion: '0.3.2', newVersion: '0.3.3', changes: [{ from: 'v0.10.0-web', to: 'v0.11.0-web' }] });
  assert.match(out.chartYaml, /^version: 0\.3\.3$/m);
  assert.match(out.chartYaml, /^appVersion: "v0\.11\.0-web"$/m);
  assert.match(out.chartYaml, /image: ghcr\.io\/analogj\/scrutiny:v0\.11\.0-web\n/);
  assert.equal(out.schema, '{"default": "v0.11.0-web"}');
  assert.match(out.chartReadme, /`v0\.11\.0-web`/);
  assert.match(out.chartReadme, /--version 0\.3\.3/);
  assert.match(out.rootReadme, /^\| \[`scrutiny`\]\(charts\/scrutiny\) \| `0\.3\.3` \| `v0\.11\.0-web` \|/m);
  assert.match(out.rootReadme, /^\| \[`other`\]\(charts\/other\) \| `0\.3\.2` \| `v0\.10\.0-web` \|/m);
});

test('release prep preview follows an appVersion that drops the v prefix', () => {
  const out = applyPrep({ chart: 'x', chartYaml: 'version: 1.0.0\nappVersion: "2.1.0"\n' },
    { oldVersion: '1.0.0', newVersion: '1.0.1', changes: [{ from: 'v2.1.0', to: 'v2.2.0' }] });
  assert.match(out.chartYaml, /^appVersion: "2\.2\.0"$/m);
});
