import test from 'node:test';
import assert from 'node:assert/strict';
import {render,container,env,serviceContract,existingClaim,rejects} from './helpers/render.mjs';
test('Speedtest Tracker defaults to SQLite with persistent configuration and startup probes',()=>{
  const docs=render('speedtest-tracker');serviceContract(docs,'speedtest-tracker',80);
  assert.equal(docs.filter(d=>d.kind==='Deployment').length,1);
  assert.equal(env(container(docs,'speedtest-tracker'),'DB_CONNECTION').value,'sqlite');
  assert.ok(container(docs,'speedtest-tracker').startupProbe);
});
test('Speedtest Tracker external DB credentials and application key remain Secret-backed',()=>{
  const docs=render('speedtest-tracker',['database.external.enabled=true','database.external.type=pgsql','database.external.host=db.example','database.external.existingSecret=db-runtime','speedtestTracker.secrets.existingSecret=runtime','speedtestTracker.persistence.existingClaim=operator-data']);
  existingClaim(docs,'speedtest-tracker','/config');
  const c=container(docs,'speedtest-tracker');assert.equal(env(c,'DB_CONNECTION').value,'pgsql');assert.equal(env(c,'DB_PASSWORD').valueFrom.secretKeyRef.name,'db-runtime');assert.deepEqual(c.envFrom,[{secretRef:{name:'runtime'}}]);
  assert.equal(docs.some(d=>d.kind==='Secret'),false);
});
test('Speedtest Tracker rejects simultaneous managed database backends',()=>rejects('speedtest-tracker',['database.mysql.enabled=true','database.postgresql.enabled=true'],/Enable only one database/));
test('Speedtest Tracker CloudNativePG mode uses pgsql with operator-generated credentials',()=>{
  const docs=render('speedtest-tracker',['database.cnpg.enabled=true','speedtestTracker.secrets.existingSecret=runtime']);
  const cluster=docs.find(d=>d.kind==='Cluster');assert.match(cluster.spec.imageName,/postgresql:18-standard-trixie$/);
  const c=container(docs,'speedtest-tracker');
  assert.equal(env(c,'DB_CONNECTION').value,'pgsql');assert.equal(env(c,'DB_HOST').value,'contract-speedtest-tracker-cnpg-rw');
  assert.deepEqual(env(c,'DB_PASSWORD').valueFrom.secretKeyRef,{name:'contract-speedtest-tracker-cnpg-app',key:'password'});
  assert.equal(docs.some(d=>d.kind==='StatefulSet'),false);
});
test('Speedtest Tracker imports bundled PostgreSQL only; other engines stay exclusive with CloudNativePG',()=>{
  const docs=render('speedtest-tracker',['database.postgresql.enabled=true','database.postgresql.auth.password=pw','database.cnpg.enabled=true','database.cnpg.import.enabled=true','speedtestTracker.secrets.existingSecret=runtime']);
  assert.ok(docs.some(d=>d.kind==='StatefulSet'));
  assert.equal(docs.find(d=>d.kind==='Cluster').spec.externalClusters[0].connectionParameters.host,'contract-speedtest-tracker-db');
  assert.equal(env(container(docs,'speedtest-tracker'),'DB_HOST').value,'contract-speedtest-tracker-cnpg-rw');
  rejects('speedtest-tracker',['database.mysql.enabled=true','database.cnpg.enabled=true','database.cnpg.import.enabled=true'],/Enable only one database/);
});
test('Speedtest Tracker recreates its single-writer pod by default and honours an explicit strategy',()=>{
  const deployment=docs=>docs.find(d=>d.kind==='Deployment');
  assert.deepEqual(deployment(render('speedtest-tracker')).spec.strategy,{type:'Recreate',rollingUpdate:null});
  assert.deepEqual(deployment(render('speedtest-tracker',['speedtestTracker.persistence.existingClaim=operator-data'])).spec.strategy,{type:'Recreate',rollingUpdate:null});
  const rolling=deployment(render('speedtest-tracker',['strategy.type=RollingUpdate','strategy.rollingUpdate.maxSurge=0'])).spec.strategy;
  assert.deepEqual(rolling,{type:'RollingUpdate',rollingUpdate:{maxSurge:0}});
  rejects('speedtest-tracker',['strategy.type=Invalid'],/Recreate|RollingUpdate/);
});
