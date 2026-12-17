import test from 'node:test';
import assert from 'node:assert/strict';
import {render,container,env,workload,serviceContract,existingClaim,rejects} from './helpers/render.mjs';
test('Vaultwarden routes to its HTTP listener and recreates the persistent writer',()=>{
  const docs=render('vaultwarden');serviceContract(docs,'vaultwarden',80);
  assert.equal(workload(docs,'vaultwarden').spec.strategy.type,'Recreate');
});
test('Vaultwarden references an existing admin-token Secret and preserves existing vault data',()=>{
  const docs=render('vaultwarden',['persistence.config.existingClaim=operator-data','secretEnv.existingSecret.name=runtime','secretEnv.existingSecret.keys[0].envName=ADMIN_TOKEN','secretEnv.existingSecret.keys[0].secretKey=admin-token']);
  existingClaim(docs,'vaultwarden','/data');assert.equal(docs.some(d=>d.kind==='Secret'),false);
  assert.deepEqual(env(container(docs,'vaultwarden'),'ADMIN_TOKEN').valueFrom.secretKeyRef,{name:'runtime',key:'admin-token',optional:false});
});
test('Vaultwarden keeps SQLite in /data by default, with no database resources or DATABASE_URL',()=>{
  const docs=render('vaultwarden');
  assert.equal(docs.some(d=>['StatefulSet','Cluster','Secret'].includes(d.kind)),false);
  assert.equal(workload(docs,'vaultwarden').spec.template.spec.initContainers,undefined);
  const c=container(docs,'vaultwarden');assert.equal(env(c,'DATABASE_URL'),undefined);
  assert.ok(c.volumeMounts.some(m=>m.mountPath==='/data'));
});
test('Vaultwarden CloudNativePG mode builds DATABASE_URL from the operator password and waits for the primary',()=>{
  const docs=render('vaultwarden',['database.cnpg.enabled=true','database.cnpg.instances=2']);
  const cluster=docs.find(d=>d.kind==='Cluster');
  assert.equal(cluster.metadata.name,'contract-vaultwarden-cnpg');assert.equal(cluster.spec.instances,2);
  assert.deepEqual(cluster.spec.bootstrap.initdb,{database:'vaultwarden',owner:'vaultwarden'});
  assert.equal(docs.some(d=>['StatefulSet','Secret'].includes(d.kind)),false);
  const c=container(docs,'vaultwarden');
  assert.deepEqual(env(c,'DATABASE_PASSWORD').valueFrom.secretKeyRef,{name:'contract-vaultwarden-cnpg-app',key:'password'});
  assert.equal(env(c,'DATABASE_URL').value,'postgresql://vaultwarden:$(DATABASE_PASSWORD)@contract-vaultwarden-cnpg-rw:5432/vaultwarden');
  assert.ok(c.env.findIndex(e=>e.name==='DATABASE_PASSWORD')<c.env.findIndex(e=>e.name==='DATABASE_URL'),'password is defined before it is referenced');
  assert.match(workload(docs,'vaultwarden').spec.template.spec.initContainers[0].command.at(-1),/nc -z contract-vaultwarden-cnpg-rw 5432/);
  assert.ok(c.volumeMounts.some(m=>m.mountPath==='/data'),'data volume stays mounted');
});
test('Vaultwarden bundled PostgreSQL pods are never selected by the application Deployment or Service',()=>{
  const docs=render('vaultwarden',['database.postgresql.enabled=true','database.postgresql.auth.existingSecret=db-auth']);
  const db=docs.find(d=>d.kind==='StatefulSet'&&d.metadata.name==='contract-vaultwarden-db');assert.ok(db);
  const podLabels=db.spec.template.metadata.labels;
  const matches=selector=>Object.entries(selector).every(([k,v])=>podLabels[k]===v);
  assert.equal(matches(workload(docs,'vaultwarden').spec.selector.matchLabels),false);
  assert.equal(matches(docs.find(d=>d.kind==='Service'&&d.metadata.name==='contract-vaultwarden').spec.selector),false);
  assert.ok(matches(docs.find(d=>d.kind==='Service'&&d.metadata.name==='contract-vaultwarden-db').spec.selector));
  assert.equal(docs.some(d=>d.kind==='Secret'),false);
  const c=container(docs,'vaultwarden');
  assert.deepEqual(env(c,'DATABASE_PASSWORD').valueFrom.secretKeyRef,{name:'db-auth',key:'db-password'});
  assert.equal(env(c,'DATABASE_URL').value,'postgresql://vaultwarden:$(DATABASE_PASSWORD)@contract-vaultwarden-db:5432/vaultwarden');
  assert.equal(db.spec.volumeClaimTemplates[0].metadata.labels['helm.sh/chart'],undefined,'claim template has no version labels');
});
test('Vaultwarden external PostgreSQL reads DATABASE_URL from a Secret without local database resources',()=>{
  const docs=render('vaultwarden',['database.external.enabled=true','database.external.existingSecret=db-url']);
  assert.equal(docs.some(d=>['StatefulSet','Cluster','Secret'].includes(d.kind)),false);
  assert.equal(workload(docs,'vaultwarden').spec.template.spec.initContainers,undefined);
  assert.deepEqual(env(container(docs,'vaultwarden'),'DATABASE_URL').valueFrom.secretKeyRef,{name:'db-url',key:'DATABASE_URL'});
});
test('Vaultwarden imports the bundled PostgreSQL into CloudNativePG while keeping it running as the source',()=>{
  const docs=render('vaultwarden',['database.cnpg.enabled=true','database.cnpg.import.enabled=true','database.postgresql.enabled=true','database.postgresql.auth.existingSecret=db-auth']);
  assert.ok(docs.some(d=>d.kind==='StatefulSet'));
  const cluster=docs.find(d=>d.kind==='Cluster');
  assert.deepEqual(cluster.spec.externalClusters[0],{name:'import-source',connectionParameters:{host:'contract-vaultwarden-db',port:'5432',user:'vaultwarden',dbname:'vaultwarden',sslmode:'prefer'},password:{name:'db-auth',key:'db-password'}});
  assert.equal(env(container(docs,'vaultwarden'),'DATABASE_PASSWORD').valueFrom.secretKeyRef.name,'contract-vaultwarden-cnpg-app');
});
test('Vaultwarden rejects conflicting or incomplete database settings',()=>{
  rejects('vaultwarden',['database.cnpg.enabled=true','database.external.enabled=true','database.external.url=postgresql://x'],/Enable only one database/);
  rejects('vaultwarden',['database.postgresql.enabled=true'],/auth.password or database.postgresql.auth.existingSecret is required/);
  rejects('vaultwarden',['database.external.enabled=true'],/external.url or database.external.existingSecret is required/);
  rejects('vaultwarden',['database.cnpg.enabled=true','env.DATABASE_URL=postgresql://x'],/DATABASE_URL is set by the database section/);
  rejects('vaultwarden',['database.cnpg.enabled=true','secretEnv.existingSecret.name=s','secretEnv.existingSecret.keys[0].envName=DATABASE_URL','secretEnv.existingSecret.keys[0].secretKey=u'],/DATABASE_URL is set by the database section/);
  rejects('vaultwarden',['database.cnpg.enabled=true','database.cnpg.instances=0'],/minimum/);
});
