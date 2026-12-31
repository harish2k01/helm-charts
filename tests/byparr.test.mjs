import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { parseAllDocuments } from 'yaml';

const render = (...args) => parseAllDocuments(
  execFileSync('helm', ['template', 'byparr', 'charts/byparr', ...args], { encoding: 'utf8', stdio: 'pipe' }),
).map(d => d.toJSON()).filter(Boolean);
const podSpec = docs => docs.find(d => d.kind === 'Deployment').spec.template.spec;

test('defaults deploy an internal, non-root service without storage or routes', () => {
  const docs = render();
  assert.deepEqual(docs.map(d => d.kind).sort(), ['Deployment', 'Service']);
  const service = docs.find(d => d.kind === 'Service');
  assert.equal(service.spec.type, 'ClusterIP');
  assert.equal(service.spec.ports[0].port, 8191);
  const pod = podSpec(docs);
  assert.equal(pod.securityContext.runAsNonRoot, true);
  assert.equal(pod.automountServiceAccountToken, false);
  assert.deepEqual(pod.containers[0].securityContext.capabilities.drop, ['ALL']);
});

test('probes check the port and never call /health, which starts a browser', () => {
  const [c] = podSpec(render()).containers;
  for (const probe of ['startupProbe', 'livenessProbe', 'readinessProbe']) {
    assert.deepEqual(c[probe].tcpSocket, { port: 'http' });
    assert.equal(c[probe].httpGet, undefined);
  }
  assert.ok(c.startupProbe.periodSeconds * c.startupProbe.failureThreshold >= 600);
});

test('the listen port follows service.targetPort and is set only once', () => {
  const docs = render('--set', 'service.targetPort=9000', '--set-string', 'env.PORT=1234');
  const [c] = podSpec(docs).containers;
  assert.deepEqual(c.env.filter(e => e.name === 'PORT'), [{ name: 'PORT', value: '9000' }]);
  assert.equal(c.ports[0].containerPort, 9000);
  assert.equal(docs.find(d => d.kind === 'Service').spec.ports[0].targetPort, c.ports[0].name);
});

test('proxy credentials come from a Secret reference', () => {
  const [c] = podSpec(render('--set', 'env.PROXY_SERVER=http://proxy:8080', '--set', 'envFrom[0].secretRef.name=byparr-credentials')).containers;
  assert.equal(c.env.find(e => e.name === 'PROXY_SERVER').value, 'http://proxy:8080');
  assert.deepEqual(c.envFrom, [{ secretRef: { name: 'byparr-credentials' } }]);
  assert.ok(!c.env.some(e => ['PROXY_USERNAME', 'PROXY_PASSWORD'].includes(e.name)));
});

test('scratch space is in RAM by default, never hides /cache, and can be turned off', () => {
  const pod = podSpec(render());
  assert.deepEqual(pod.containers[0].volumeMounts.map(m => m.mountPath), ['/tmp', '/dev/shm']);
  assert.ok(pod.volumes.every(v => v.emptyDir.medium === 'Memory' && v.emptyDir.sizeLimit === '1Gi'));
  const off = podSpec(render('--set', 'tmp.enabled=false', '--set', 'shm.enabled=false'));
  assert.equal(off.volumes, undefined);
  assert.equal(off.containers[0].volumeMounts, undefined);
  const extra = podSpec(render('--set', 'tmp.enabled=false', '--set', 'shm.enabled=false',
    '--set', 'extraVolumes[0].name=ca', '--set', 'extraVolumes[0].configMap.name=ca',
    '--set', 'extraVolumeMounts[0].name=ca', '--set', 'extraVolumeMounts[0].mountPath=/ca'));
  assert.deepEqual(extra.volumes.map(v => v.name), ['ca']);
  assert.deepEqual(extra.containers[0].volumeMounts.map(m => m.name), ['ca']);
});

test('the schema rejects values that cannot work', () => {
  for (const bad of ['replicaCount=two', 'service.targetPort=http', 'tmp.medium=Disk', 'service.type=Public']) {
    assert.throws(() => render('--set', bad), bad);
  }
});
