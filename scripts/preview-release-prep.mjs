// Applies the mechanical part of a release to charts whose image tag changed without a chart
// version bump, as Renovate PRs do. CI runs it in the runner only, so lint, catalog and tests
// check the chart as it would ship. It never commits: the real bump and a CHANGELOG entry
// written from the release notes are committed when the PR is prepared for release.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, appendFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parse } from 'yaml';

const escape = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const unquote = s => s.trim().replace(/^["']|["']$/g, '');

export function bumpPatch(version) {
  const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(String(version));
  if (!m) throw new Error(`Cannot bump non-release version ${version}`);
  return `${m[1]}.${m[2]}.${Number(m[3]) + 1}`;
}

// Image tag changes in a values.yaml diff (-U0): [{from, to}].
export function tagChanges(diff) {
  const removed = [], added = [];
  for (const line of diff.split('\n')) {
    const m = /^([+-])\s*tag:\s*(\S+)/.exec(line);
    if (m && !line.startsWith('+++') && !line.startsWith('---')) (m[1] === '-' ? removed : added).push(unquote(m[2]));
  }
  return removed.map((from, i) => ({ from, to: added[i] })).filter(c => c.to && c.from !== c.to);
}

// Pure text edits for one chart; returns the new file contents.
export function applyPrep({ chart, chartYaml, schema, chartReadme, rootReadme }, { oldVersion, newVersion, changes }) {
  let appVersion = String(parse(chartYaml).appVersion ?? '');
  chartYaml = chartYaml.replace(new RegExp(`^version: ${escape(oldVersion)}$`, 'm'), `version: ${newVersion}`);
  for (const { from, to } of changes) {
    const plain = t => t.replace(/^v(?=\d)/, '');
    const nextApp = appVersion === from ? to : appVersion === plain(from) ? plain(to) : appVersion;
    if (nextApp !== appVersion) {
      chartYaml = chartYaml.replace(new RegExp(`^appVersion: "?${escape(appVersion)}"?$`, 'm'), `appVersion: "${nextApp}"`);
      appVersion = nextApp;
    }
    chartYaml = chartYaml.replace(new RegExp(`(image: \\S+):${escape(from)}(\\s)`, 'g'), `$1:${to}$2`);
    if (schema) schema = schema.split(`"default": "${from}"`).join(`"default": "${to}"`);
    if (chartReadme) chartReadme = chartReadme.split('`' + from + '`').join('`' + to + '`');
  }
  if (chartReadme) chartReadme = chartReadme.split(`--version ${oldVersion}`).join(`--version ${newVersion}`);
  if (rootReadme) {
    rootReadme = rootReadme.replace(
      new RegExp(`^(\\| \\[\`${escape(chart)}\`\\]\\(charts/${escape(chart)}\\) \\| )\`[^\`]*\` \\| \`[^\`]*\``, 'm'),
      `$1\`${newVersion}\` | \`${appVersion}\``);
  }
  return { chartYaml, schema, chartReadme, rootReadme, appVersion };
}

export function previewReleasePrep(base, head = 'HEAD') {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });
  const changed = new Set(git('diff', '--name-only', base, head, '--', 'charts/').split('\n')
    .filter(Boolean).map(f => f.split('/').slice(0, 2).join('/')));
  const done = [];
  for (const dir of changed) {
    if (!existsSync(join(dir, 'Chart.yaml'))) continue;
    let previous;
    try { previous = parse(git('show', `${base}:${dir}/Chart.yaml`)); } catch { continue; } // new chart
    const current = parse(readFileSync(join(dir, 'Chart.yaml'), 'utf8'));
    if (String(previous.version) !== String(current.version)) continue; // already bumped by hand
    const changes = tagChanges(git('diff', '-U0', base, head, '--', `${dir}/values.yaml`));
    if (!changes.length) continue; // not an image bump: the version check below reports it
    const chart = dir.split('/')[1];
    const read = f => existsSync(f) ? readFileSync(f, 'utf8') : null;
    const files = { chartYaml: `${dir}/Chart.yaml`, schema: `${dir}/values.schema.json`, chartReadme: `${dir}/README.md`, rootReadme: 'README.md' };
    const input = { chart }; for (const [k, f] of Object.entries(files)) input[k] = read(f);
    const newVersion = bumpPatch(current.version);
    const out = applyPrep(input, { oldVersion: String(current.version), newVersion, changes });
    for (const [k, f] of Object.entries(files)) if (out[k] != null && out[k] !== input[k]) writeFileSync(f, out[k]);
    done.push(`${chart} ${current.version} -> ${newVersion} (${changes.map(c => `${c.from} -> ${c.to}`).join(', ')}; appVersion ${out.appVersion})`);
  }
  if (done.length) execFileSync('node', ['scripts/build-catalog.mjs'], { stdio: 'inherit' });
  return done;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const base = process.env.CHART_BASE_SHA;
  if (!base) throw new Error('CHART_BASE_SHA is required');
  const done = previewReleasePrep(base);
  const text = done.length
    ? `Previewed release prep (not committed):\n${done.map(d => `- ${d}`).join('\n')}\n`
    : 'No image-only chart changes to preview.\n';
  process.stdout.write(text);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### Release prep preview\n\n${text}`);
}
