import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {render, container, env, workload, rejects} from './helpers/render.mjs';

// Media automation charts share one PostgreSQL contract: SQLite by default,
// or exactly one of bundled PostgreSQL, CloudNativePG or an external server.
const apps = [
  {chart: 'sonarr', style: 'servarr', prefix: 'SONARR', main: 'sonarr-main', log: 'sonarr-log'},
  {chart: 'radarr', style: 'servarr', prefix: 'RADARR', main: 'radarr-main', log: 'radarr-log'},
  {chart: 'prowlarr', style: 'servarr', prefix: 'PROWLARR', main: 'prowlarr-main', log: 'prowlarr-log'},
  {chart: 'bazarr', style: 'bazarr', main: 'bazarr'},
  {chart: 'seerr', style: 'seerr', main: 'seerr'},
];
const keys = {
  servarr: a => ({host: `${a.prefix}__POSTGRES__HOST`, port: `${a.prefix}__POSTGRES__PORT`, user: `${a.prefix}__POSTGRES__USER`, password: `${a.prefix}__POSTGRES__PASSWORD`, db: `${a.prefix}__POSTGRES__MAINDB`}),
  bazarr: () => ({host: 'POSTGRES_HOST', port: 'POSTGRES_PORT', user: 'POSTGRES_USERNAME', password: 'POSTGRES_PASSWORD', db: 'POSTGRES_DATABASE'}),
  seerr: () => ({host: 'DB_HOST', port: 'DB_PORT', user: 'DB_USER', password: 'DB_PASS', db: 'DB_NAME'}),
};
const dbKinds = ['StatefulSet', 'Cluster', 'Database', 'ConfigMap'];

for (const app of apps) {
  const k = keys[app.style](app);
  const fullname = `contract-${app.chart}`;

  test(`${app.chart} keeps SQLite and renders no database resources by default`, () => {
    const docs = render(app.chart);
    assert.equal(docs.some(d => dbKinds.includes(d.kind)), false);
    const c = container(docs, app.chart);
    assert.equal(env(c, k.host), undefined);
    assert.equal(workload(docs, app.chart).spec.template.spec.initContainers, undefined);
  });

  test(`${app.chart} bundled PostgreSQL wires the app to the chart Secret and Service`, () => {
    const docs = render(app.chart, ['database.postgresql.enabled=true', 'database.postgresql.auth.password=pw']);
    const sts = docs.find(d => d.kind === 'StatefulSet');
    assert.equal(sts.metadata.name, `${fullname}-db`);
    const svc = docs.find(d => d.kind === 'Service' && d.metadata.name === `${fullname}-db`);
    assert.equal(svc.spec.selector['app.kubernetes.io/component'], 'database');
    const c = container(docs, app.chart);
    assert.equal(env(c, k.host).value, `${fullname}-db`);
    assert.equal(env(c, k.port).value, '5432');
    assert.equal(env(c, k.db).value, app.main);
    assert.deepEqual(env(c, k.password).valueFrom.secretKeyRef, {name: `${fullname}-db`, key: 'db-password'});
    assert.match(workload(docs, app.chart).spec.template.spec.initContainers[0].command.at(-1), new RegExp(`nc -z ${fullname}-db 5432`));
    const wait = workload(docs, app.chart).spec.template.spec.initContainers[0];
    const waitImage = JSON.parse(readFileSync(`charts/${app.chart}/values.schema.json`, 'utf8')).properties.database.properties.waitForDatabase.properties.image.properties;
    assert.equal(wait.image, `${waitImage.repository.default}:${waitImage.tag.default}`);
    assert.equal(wait.image, 'busybox:1.38');
    assert.deepEqual(wait.command.slice(0, 2), ['sh', '-c']);
    const init = docs.find(d => d.kind === 'ConfigMap' && d.metadata.name === `${fullname}-db-init`);
    if (app.log) {
      assert.match(Object.values(init.data)[0], new RegExp(`CREATE DATABASE "${app.log}" OWNER "${app.chart}"`));
      assert.equal(env(c, `${app.prefix}__POSTGRES__LOGDB`).value, app.log);
    } else {
      assert.equal(init, undefined);
    }
  });

  test(`${app.chart} bundled PostgreSQL reuses an existing Secret and requires a password otherwise`, () => {
    const docs = render(app.chart, ['database.postgresql.enabled=true', 'database.postgresql.auth.existingSecret=pg-auth']);
    assert.equal(docs.some(d => d.kind === 'Secret'), false);
    assert.equal(env(container(docs, app.chart), k.password).valueFrom.secretKeyRef.name, 'pg-auth');
    rejects(app.chart, ['database.postgresql.enabled=true'], /database.postgresql.auth.password or database.postgresql.auth.existingSecret/);
  });

  test(`${app.chart} CloudNativePG mode creates a Cluster and uses the operator Secret`, () => {
    const docs = render(app.chart, ['database.cnpg.enabled=true', 'database.cnpg.instances=2', 'database.cnpg.storage.storageClass=fast']);
    const cluster = docs.find(d => d.kind === 'Cluster');
    assert.equal(cluster.apiVersion, 'postgresql.cnpg.io/v1');
    assert.equal(cluster.metadata.name, `${fullname}-cnpg`);
    assert.equal(cluster.spec.instances, 2);
    assert.deepEqual(cluster.spec.storage, {size: cluster.spec.storage.size, storageClass: 'fast'});
    assert.deepEqual(cluster.spec.bootstrap.initdb, {database: app.main, owner: app.chart});
    assert.match(cluster.spec.imageName, /postgresql:16$/);
    assert.equal(docs.some(d => d.kind === 'StatefulSet' || d.kind === 'Secret'), false);
    const c = container(docs, app.chart);
    assert.equal(env(c, k.host).value, `${fullname}-cnpg-rw`);
    assert.equal(env(c, k.user).value, app.chart);
    assert.deepEqual(env(c, k.password).valueFrom.secretKeyRef, {name: `${fullname}-cnpg-app`, key: 'password'});
    const logDb = docs.find(d => d.kind === 'Database');
    if (app.log) {
      assert.deepEqual(logDb.spec, {name: app.log, owner: app.chart, cluster: {name: `${fullname}-cnpg`}, databaseReclaimPolicy: 'retain'});
    } else {
      assert.equal(logDb, undefined);
    }
  });

  test(`${app.chart} CloudNativePG spec overrides merge without dropping generated fields`, () => {
    const docs = render(app.chart, ['database.cnpg.enabled=true', 'database.cnpg.clusterName=media-db', 'database.cnpg.spec.enableSuperuserAccess=true', 'database.cnpg.postgresql.parameters.max_connections=200']);
    const cluster = docs.find(d => d.kind === 'Cluster');
    assert.equal(cluster.metadata.name, 'media-db');
    assert.equal(cluster.spec.enableSuperuserAccess, true);
    assert.equal(cluster.spec.postgresql.parameters.max_connections, 200);
    assert.ok(cluster.spec.bootstrap.initdb);
    assert.equal(env(container(docs, app.chart), k.host).value, 'media-db-rw');
  });

  test(`${app.chart} external PostgreSQL uses supplied credentials and skips the wait container`, () => {
    const docs = render(app.chart, ['database.external.enabled=true', 'database.external.host=pg.db.svc', 'database.external.port=6432', 'database.external.username=media', 'database.external.existingSecret=pg-auth', 'database.external.passwordKey=pass']);
    assert.equal(docs.some(d => dbKinds.includes(d.kind) || d.kind === 'Secret'), false);
    const c = container(docs, app.chart);
    assert.equal(env(c, k.host).value, 'pg.db.svc');
    assert.equal(env(c, k.port).value, '6432');
    assert.equal(env(c, k.user).value, 'media');
    assert.deepEqual(env(c, k.password).valueFrom.secretKeyRef, {name: 'pg-auth', key: 'pass'});
    assert.equal(workload(docs, app.chart).spec.template.spec.initContainers, undefined);
    rejects(app.chart, ['database.external.enabled=true', 'database.external.username=u', 'database.external.password=p'], /database.external.host is required/);
  });

  test(`${app.chart} chart-managed database env replaces conflicting user env only when PostgreSQL is enabled`, () => {
    const kept = container(render(app.chart, [`env.${k.host}=manual`]), app.chart);
    assert.equal(env(kept, k.host).value, 'manual');
    const managed = container(render(app.chart, [`env.${k.host}=manual`, 'database.cnpg.enabled=true']), app.chart);
    assert.equal(managed.env.filter(e => e.name === k.host).length, 1);
    assert.equal(env(managed, k.host).value, `${fullname}-cnpg-rw`);
  });

  test(`${app.chart} rejects more than one database backend`, () => {
    rejects(app.chart, ['database.cnpg.enabled=true', 'database.external.enabled=true'], /Enable only one database section/);
    rejects(app.chart, ['database.cnpg.enabled=true', 'database.postgresql.enabled=true', 'database.postgresql.auth.password=x'], /Enable only one database section/);
    rejects(app.chart, ['database.cnpg.enabled=true', 'database.cnpg.instances=0'], /instances/);
  });
}

test('bazarr and seerr switch their engine selector to PostgreSQL', () => {
  assert.equal(env(container(render('bazarr', ['database.cnpg.enabled=true']), 'bazarr'), 'POSTGRES_ENABLED').value, 'true');
  assert.equal(env(container(render('seerr', ['database.cnpg.enabled=true']), 'seerr'), 'DB_TYPE').value, 'postgres');
});
