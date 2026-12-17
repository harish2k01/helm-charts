import test from 'node:test';
import assert from 'node:assert/strict';
import {render,container,workload,serviceContract,existingClaim,rejects} from './helpers/render.mjs';
test('Firefly upgrades release the existing single-writer upload claim before replacing pods',()=>{
  const docs=render('firefly-iii',['persistence.upload.existingClaim=uploads']);
  const deployment=workload(docs,'firefly-iii');
  assert.deepEqual(deployment.spec.strategy,{type:'Recreate'});
  assert.equal(deployment.spec.template.spec.volumes.find(v=>v.name==='upload').persistentVolumeClaim.claimName,'uploads');
  assert.equal(docs.some(d=>d.kind==='PersistentVolumeClaim'&&d.metadata.name==='contract-firefly-iii-upload'),false);
});
test('Firefly allows an explicit supported rolling-update strategy and rejects an invalid type',()=>{
  const docs=render('firefly-iii',['deployment.strategy.type=RollingUpdate','deployment.strategy.rollingUpdate.maxSurge=0','deployment.strategy.rollingUpdate.maxUnavailable=1']);
  assert.deepEqual(workload(docs,'firefly-iii').spec.strategy,{type:'RollingUpdate',rollingUpdate:{maxSurge:0,maxUnavailable:1}});
  rejects('firefly-iii',['deployment.strategy.type=Invalid'],/Recreate|RollingUpdate/);
});
test('Firefly web Service and startup probes resolve and scheduled cron remains present',()=>{
  const docs=render('firefly-iii');serviceContract(docs,'firefly-iii',8080);
  assert.ok(docs.some(d=>d.kind==='CronJob'));
  assert.ok(container(docs,'firefly-iii').startupProbe);
});
test('Firefly existing upload/database claims and shared Secret are reused without replacement',()=>{
  const docs=render('firefly-iii',['persistence.upload.existingClaim=operator-data','postgres.persistence.existingClaim=db-data','firefly.secrets.existingSecret=runtime']);
  existingClaim(docs,'firefly-iii','/var/www/html/storage/upload');
  assert.ok(container(docs,'firefly-iii').envFrom.some(e=>e.secretRef?.name==='runtime'));
  assert.equal(docs.some(d=>d.kind==='Secret'),false);
  const init=workload(docs,'firefly-iii').spec.template.spec.initContainers[0];
  assert.equal(init.env.find(e=>e.name==='PGPASSWORD').valueFrom.secretKeyRef.name,'runtime');
});
test('Firefly CloudNativePG mode points config, wait container and DB_PASSWORD at the operator Secret',()=>{
  const docs=render('firefly-iii',['postgres.enabled=false','cnpg.enabled=true']);
  assert.equal(docs.some(d=>d.kind==='StatefulSet'),false);
  assert.equal(docs.find(d=>d.kind==='ConfigMap').data.DB_HOST,'contract-firefly-iii-cnpg-rw');
  const pod=workload(docs,'firefly-iii').spec.template.spec;
  assert.deepEqual(pod.initContainers[0].env.find(e=>e.name==='PGPASSWORD').valueFrom.secretKeyRef,{name:'contract-firefly-iii-cnpg-app',key:'password'});
  assert.deepEqual(container(docs,'firefly-iii').env.find(e=>e.name==='DB_PASSWORD').valueFrom.secretKeyRef,{name:'contract-firefly-iii-cnpg-app',key:'password'});
});
test('Firefly imports its bundled database into CloudNativePG and supports an external server',()=>{
  const docs=render('firefly-iii',['cnpg.enabled=true','cnpg.import.enabled=true']);
  assert.ok(docs.some(d=>d.kind==='StatefulSet'));
  assert.deepEqual(docs.find(d=>d.kind==='Cluster').spec.externalClusters[0].password,{name:'contract-firefly-iii',key:'DB_PASSWORD'});
  const ext=render('firefly-iii',['postgres.enabled=false','externalDatabase.enabled=true','externalDatabase.host=pg.db','firefly.secrets.existingSecret=runtime']);
  assert.equal(ext.find(d=>d.kind==='ConfigMap').data.DB_HOST,'pg.db');
  assert.equal(container(ext,'firefly-iii').env,undefined,'DB_PASSWORD stays in firefly.secrets');
  rejects('firefly-iii',['postgres.enabled=false'],/requires PostgreSQL/);
  rejects('firefly-iii',['externalDatabase.enabled=true','externalDatabase.host=pg'],/Enable only one database/);
});
test('Firefly CloudNativePG default image tracks the bundled PostgreSQL major on a current-minor tag',()=>{
  const docs=render('firefly-iii',['cnpg.enabled=true','cnpg.import.enabled=true']);
  const bundled=docs.find(d=>d.kind==='StatefulSet').spec.template.spec.containers[0].image.match(/:(\d+)/)[1];
  assert.equal(docs.find(d=>d.kind==='Cluster').spec.imageName,`ghcr.io/cloudnative-pg/postgresql:${bundled}-standard-trixie`);
});
test('Firefly 6.7 defaults drop settings the application no longer reads but keep user-supplied ones',()=>{
  const docs=render('firefly-iii');
  const cm=docs.find(d=>d.kind==='ConfigMap').data;
  assert.equal('FIREFLY_III_LAYOUT' in cm,false);
  assert.equal(cm.CACHE_DRIVER,'file');
  assert.equal('IPINFO_TOKEN' in docs.find(d=>d.kind==='Secret').data,false);
  assert.match(container(docs,'firefly-iii').image,/^fireflyiii\/core:version-6\.7\.\d+$/);
  const custom=render('firefly-iii',['firefly.env.CACHE_STORE=redis','firefly.env.PHP_MEMORY_LIMIT=768M']).find(d=>d.kind==='ConfigMap').data;
  assert.equal(custom.CACHE_STORE,'redis');
  assert.equal(custom.PHP_MEMORY_LIMIT,'768M');
});
test('Firefly cron job calls the static-token endpoint that still runs jobs for every user',()=>{
  const cron=render('firefly-iii').find(d=>d.kind==='CronJob');
  const c=cron.spec.jobTemplate.spec.template.spec.containers[0];
  assert.match(JSON.stringify([c.command,c.args]),/\/api\/v1\/cron\//);
  assert.ok(JSON.stringify(c.env).includes('STATIC_CRON_TOKEN'));
});
test('Firefly III cron pod meets the restricted Pod Security profile by default',()=>{
  const cj=render('firefly-iii').find(d=>d.kind==='CronJob');const pod=cj.spec.jobTemplate.spec.template.spec;const c=pod.containers[0];
  assert.deepEqual(pod.securityContext,{runAsNonRoot:true,runAsUser:100,runAsGroup:101,seccompProfile:{type:'RuntimeDefault'}});
  assert.equal(pod.automountServiceAccountToken,false);
  assert.deepEqual(c.securityContext,{allowPrivilegeEscalation:false,readOnlyRootFilesystem:true,capabilities:{drop:['ALL']}});
});
