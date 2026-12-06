import test from 'node:test';
import assert from 'node:assert/strict';
import {render,container,env,workload,serviceContract,rejects} from './helpers/render.mjs';
test('Umami web and startup probes resolve; external PostgreSQL removes local data resources',()=>{
  serviceContract(render('umami'),'umami',3000);
  const docs=render('umami',['database.postgresql.enabled=false','database.external.enabled=true','database.external.existingSecret=db-runtime','umami.secrets.existingSecret=runtime']);
  assert.equal(docs.filter(d=>d.kind==='Deployment').length,1);assert.equal(docs.some(d=>['Secret','PersistentVolumeClaim'].includes(d.kind)),false);
  assert.equal(workload(docs,'umami').spec.template.spec.initContainers,undefined);
  const c=container(docs,'umami');assert.equal(env(c,'DATABASE_URL').valueFrom.secretKeyRef.name,'db-runtime');assert.equal(env(c,'APP_SECRET').valueFrom.secretKeyRef.name,'runtime');
});
test('Umami rejects missing or conflicting PostgreSQL choices',()=>{
  rejects('umami',['database.external.enabled=true'],/Enable only one database/);
  rejects('umami',['database.postgresql.enabled=false'],/requires PostgreSQL/);
});
test('Umami 3.5 always receives a Secret-backed APP_SECRET and passes proxy settings through env',()=>{
  const c=container(render('umami',['umami.env.APP_SECRET=plain','umami.env.TRUSTED_PROXIES=private']),'umami');
  assert.equal(c.env.filter(e=>e.name==='APP_SECRET').length,1);assert.equal(env(c,'APP_SECRET').valueFrom.secretKeyRef.key,'APP_SECRET');
  assert.equal(env(c,'TRUSTED_PROXIES').value,'private');assert.match(c.image,/:3\.5\.1$/);
});
test('Umami CloudNativePG mode reads the operator connection URI and drops bundled resources',()=>{
  const docs=render('umami',['database.postgresql.enabled=false','database.cnpg.enabled=true','umami.secrets.existingSecret=runtime']);
  const cluster=docs.find(d=>d.kind==='Cluster');
  assert.deepEqual(cluster.spec.bootstrap.initdb,{database:'umami',owner:'umami'});assert.equal(cluster.spec.externalClusters,undefined);
  assert.equal(docs.some(d=>['StatefulSet','Secret'].includes(d.kind)),false);
  const c=container(docs,'umami');assert.deepEqual(env(c,'DATABASE_PASSWORD').valueFrom.secretKeyRef,{name:'contract-umami-cnpg-app',key:'password'});
  assert.equal(env(c,'DATABASE_URL').value,'postgresql://umami:$(DATABASE_PASSWORD)@contract-umami-cnpg-rw:5432/umami');
  assert.ok(c.env.findIndex(e=>e.name==='DATABASE_PASSWORD')<c.env.findIndex(e=>e.name==='DATABASE_URL'),'password is defined before it is referenced');
  assert.match(workload(docs,'umami').spec.template.spec.initContainers[0].command.at(-1),/nc -z contract-umami-cnpg-rw 5432/);
});
test('Umami imports the bundled PostgreSQL into CloudNativePG while keeping it running as the source',()=>{
  const docs=render('umami',['database.cnpg.enabled=true','database.cnpg.import.enabled=true','database.postgresql.auth.existingSecret=db-auth']);
  assert.ok(docs.some(d=>d.kind==='StatefulSet'&&d.metadata.name==='contract-umami-db'));
  const cluster=docs.find(d=>d.kind==='Cluster');
  assert.deepEqual(cluster.spec.bootstrap.initdb.import,{type:'microservice',databases:['umami'],source:{externalCluster:'import-source'}});
  assert.deepEqual(cluster.spec.externalClusters[0],{name:'import-source',connectionParameters:{host:'contract-umami-db',port:'5432',user:'umami',dbname:'umami',sslmode:'prefer'},password:{name:'db-auth',key:'db-password'}});
  assert.equal(env(container(docs,'umami'),'DATABASE_PASSWORD').valueFrom.secretKeyRef.name,'contract-umami-cnpg-app');
  rejects('umami',['database.cnpg.enabled=true'],/Enable only one database/);
  rejects('umami',['database.postgresql.enabled=false','database.cnpg.enabled=true','database.cnpg.import.enabled=true','database.cnpg.import.source=external'],/import.host is required/);
});
test('Umami CloudNativePG default image tracks the bundled PostgreSQL major on a current-minor tag',()=>{
  const docs=render('umami',['database.cnpg.enabled=true','database.cnpg.import.enabled=true']);
  const bundled=docs.find(d=>d.kind==='StatefulSet').spec.template.spec.containers[0].image.match(/:(\d+)/)[1];
  assert.equal(docs.find(d=>d.kind==='Cluster').spec.imageName,`ghcr.io/cloudnative-pg/postgresql:${bundled}-standard-trixie`);
});
