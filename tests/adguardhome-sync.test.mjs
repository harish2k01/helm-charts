import test from 'node:test';
import assert from 'node:assert/strict';
import {render,container,env,serviceContract,rejects} from './helpers/render.mjs';

const configured = ['sync.origin.url=http://adguard-home:3000', 'sync.replicas[0].url=http://192.168.1.3'];
const value = (c, name) => env(c, name)?.value;

test('AdGuard Home Sync deploys nothing until an origin and a replica are set', () => {
  assert.deepEqual(render('adguardhome-sync'), []);
  assert.deepEqual(render('adguardhome-sync', ['sync.origin.url=http://adguard-home:3000']), []);
});

test('AdGuard Home Sync maps origin, replicas and logins to upstream environment variables', () => {
  const docs = render('adguardhome-sync', [...configured, 'sync.replicas[1].url=http://192.168.1.4', 'credentials.secretName=logins']);
  const c = container(docs, 'adguardhome-sync');
  assert.equal(c.image, 'ghcr.io/bakito/adguardhome-sync:v0.10.2');
  assert.deepEqual(c.args, ['run']);
  assert.equal(value(c, 'ORIGIN_URL'), 'http://adguard-home:3000');
  assert.equal(value(c, 'REPLICA1_URL'), 'http://192.168.1.3');
  assert.equal(value(c, 'REPLICA2_URL'), 'http://192.168.1.4');
  assert.equal(value(c, 'CRON'), '*/10 * * * *');
  assert.equal(value(c, 'RUN_ON_START'), 'true');
  assert.deepEqual(env(c, 'ORIGIN_PASSWORD').valueFrom.secretKeyRef, {name: 'logins', key: 'origin-password'});
  assert.deepEqual(env(c, 'REPLICA2_USERNAME').valueFrom.secretKeyRef, {name: 'logins', key: 'replica2-username'});
  assert.equal(env(c, 'API_PASSWORD').valueFrom.secretKeyRef.optional, true);
  assert.equal(docs.some(d => ['Secret', 'SealedSecret', 'ServiceMonitor'].includes(d.kind)), false);
});

test('AdGuard Home Sync feature toggles reach the matching FEATURES variables', () => {
  const c = container(render('adguardhome-sync', [...configured, 'sync.features.dhcp.serverConfig=false', 'sync.features.tlsConfig=false']), 'adguardhome-sync');
  assert.equal(value(c, 'FEATURES_DHCP_SERVER_CONFIG'), 'false');
  assert.equal(value(c, 'FEATURES_TLS_CONFIG'), 'false');
  assert.equal(value(c, 'FEATURES_DNS_REWRITES'), 'true');
  assert.equal(value(c, 'FEATURES_FILTERS_USER_RULES'), 'true');
});

test('AdGuard Home Sync Service, probes and metrics stay connected', () => {
  const docs = render('adguardhome-sync', [...configured, 'api.metrics.enabled=true', 'serviceMonitor.enabled=true', 'serviceMonitor.labels.release=prometheus']);
  serviceContract(docs, 'adguardhome-sync', 8080);
  const c = container(docs, 'adguardhome-sync');
  assert.equal(c.livenessProbe.httpGet.path, '/livez');
  assert.equal(c.readinessProbe.httpGet.path, '/readyz');
  assert.equal(c.readinessProbe.timeoutSeconds, 10);
  assert.equal(value(c, 'API_METRICS_ENABLED'), 'true');
  assert.equal(value(c, 'API_METRICS_SCRAPE_INTERVAL'), '30s');
  const seconds = container(render('adguardhome-sync', [...configured, 'api.metrics.enabled=true', 'api.metrics.scrapeInterval=45']), 'adguardhome-sync');
  assert.equal(value(seconds, 'API_METRICS_SCRAPE_INTERVAL'), '45s');
  const minutes = container(render('adguardhome-sync', [...configured, 'api.metrics.enabled=true', 'api.metrics.scrapeInterval=2m']), 'adguardhome-sync');
  assert.equal(value(minutes, 'API_METRICS_SCRAPE_INTERVAL'), '2m');
  const monitor = docs.find(d => d.kind === 'ServiceMonitor');
  assert.equal(monitor.metadata.labels.release, 'prometheus');
  assert.equal(monitor.spec.endpoints[0].port, 'http');
});

test('AdGuard Home Sync runs without root or a writable root filesystem', () => {
  const docs = render('adguardhome-sync', configured);
  const pod = docs.find(d => d.kind === 'Deployment').spec.template.spec;
  const c = container(docs, 'adguardhome-sync');
  assert.equal(pod.securityContext.runAsNonRoot, true);
  assert.equal(pod.securityContext.runAsUser, 1001);
  assert.equal(c.securityContext.readOnlyRootFilesystem, true);
  assert.deepEqual(c.securityContext.capabilities.drop, ['ALL']);
  assert.ok(c.volumeMounts.some(m => m.mountPath === '/tmp'));
});

test('AdGuard Home Sync can create a Secret or a SealedSecret for the logins', () => {
  const secret = render('adguardhome-sync', [...configured, 'credentials.create=true', 'credentials.originUsername=admin', 'credentials.originPassword=o', 'credentials.replicas[0].username=admin', 'credentials.replicas[0].password=r'])
    .find(d => d.kind === 'Secret');
  assert.deepEqual(Object.keys(secret.stringData).sort(), ['origin-password', 'origin-username', 'replica1-password', 'replica1-username']);
  const sealed = render('adguardhome-sync', [...configured, 'credentials.sealedSecret.enabled=true', 'credentials.sealedSecret.encryptedData.origin-password=AgB'])
    .find(d => d.kind === 'SealedSecret');
  assert.equal(sealed.spec.encryptedData['origin-password'], 'AgB');
});

test('AdGuard Home Sync rejects incomplete configuration', () => {
  rejects('adguardhome-sync', [...configured, 'sync.replicas[1].webURL=http://x'], /url/);
  rejects('adguardhome-sync', [...configured, 'credentials.create=true'], /originUsername is required/);
  rejects('adguardhome-sync', [...configured, 'serviceMonitor.enabled=true'], /api.metrics.enabled/);
  rejects('adguardhome-sync', [...configured, 'replicaCount=2'], /replicaCount/);
  rejects('adguardhome-sync', [...configured, 'api.metrics.scrapeInterval=thirty'], /scrapeInterval/);
});

test('AdGuard Home Sync named HTTPRoutes reach the web UI Service', () => {
  const docs = render('adguardhome-sync', [...configured, 'httpRoutes.main.enabled=true', 'httpRoutes.main.parentRefs[0].name=gw', 'httpRoutes.main.parentRefs[0].sectionName=websecure', 'httpRoutes.main.hostnames[0]=sync.example.com', 'httpRoutes.main.annotations.team=dns']);
  const route = docs.find(d => d.kind === 'HTTPRoute');
  assert.equal(route.metadata.name, 'contract-adguardhome-sync-main');
  assert.equal(route.metadata.annotations.team, 'dns');
  assert.deepEqual(route.spec.parentRefs, [{name: 'gw', sectionName: 'websecure'}]);
  assert.deepEqual(route.spec.hostnames, ['sync.example.com']);
  assert.deepEqual(route.spec.rules[0].backendRefs, [{name: 'contract-adguardhome-sync', port: 8080, weight: 1}]);
  assert.equal(route.spec.rules[0].matches[0].path.value, '/');
  assert.equal(render('adguardhome-sync', ['httpRoutes.main.enabled=true', 'httpRoutes.main.parentRefs[0].name=gw', 'httpRoutes.main.hostnames[0]=x']).length, 0);
  rejects('adguardhome-sync', [...configured, 'httpRoutes.main.enabled=true'], /parentRefs|hostnames/);
  rejects('adguardhome-sync', [...configured, 'service.enabled=false', 'httpRoutes.main.enabled=true', 'httpRoutes.main.parentRefs[0].name=gw', 'httpRoutes.main.hostnames[0]=x'], /service.enabled/);
});
