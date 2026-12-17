import test from 'node:test';
import assert from 'node:assert/strict';
import {render,workload,container,env,rejects,serviceContract,existingClaim} from './helpers/render.mjs';
test('Pocket ID listener and probes resolve with persistent data by default',()=>{
  const docs=render('pocket-id');serviceContract(docs,'pocket-id',1411);
  assert.ok(container(docs,'pocket-id').volumeMounts.some(m=>m.mountPath==='/app/data'));
});
test('Pocket ID keeps the encryption key external and reuses existing data',()=>{
  const docs=render('pocket-id',['persistence.data.existingClaim=operator-data','secretEnv.existingSecret.name=runtime','secretEnv.existingSecret.keys[0].envName=ENCRYPTION_KEY','secretEnv.existingSecret.keys[0].secretKey=encryption-key']);
  existingClaim(docs,'pocket-id','/app/data');
  assert.equal(docs.some(d=>d.kind==='Secret'),false);
  assert.deepEqual(env(container(docs,'pocket-id'),'ENCRYPTION_KEY').valueFrom.secretKeyRef,{name:'runtime',key:'encryption-key',optional:false});
});
test('Pocket ID single-replica RWO data uses Recreate so rollouts cannot deadlock on the volume',()=>{
  const deploy=render('pocket-id').find(d=>d.kind==='Deployment');
  assert.equal(deploy.spec.strategy.type,'Recreate');
});
test('Pocket ID v3 runs as 65532 with fsGroup so v2 data stays writable, and no PUID/PGID',()=>{
  const docs=render('pocket-id');const pod=workload(docs,'pocket-id').spec.template.spec;const c=container(docs,'pocket-id');
  assert.equal(c.image,'ghcr.io/pocket-id/pocket-id:v3.2.0');
  assert.deepEqual([pod.securityContext.runAsUser,pod.securityContext.runAsGroup,pod.securityContext.fsGroup],[65532,65532,65532]);
  assert.equal(pod.securityContext.fsGroupChangePolicy,'OnRootMismatch');
  assert.equal(c.securityContext.readOnlyRootFilesystem,true);
  assert.equal(env(c,'PUID'),undefined);assert.equal(env(c,'PGID'),undefined);
});
test('Pocket ID mounts an executable cache emptyDir and /tmp for the read-only root filesystem',()=>{
  const docs=render('pocket-id');const pod=workload(docs,'pocket-id').spec.template.spec;const c=container(docs,'pocket-id');
  for (const [name,path] of [['cache','/app/cache'],['tmp','/tmp']]) {
    assert.ok(c.volumeMounts.some(m=>m.name===name&&m.mountPath===path),name+' mount');
    assert.deepEqual(pod.volumes.find(v=>v.name===name).emptyDir,{},name+' emptyDir');
  }
  const kept=workload(render('pocket-id',['persistence.cache.existingClaim=pid-cache','persistence.tmp.sizeLimit=256Mi']),'pocket-id').spec.template.spec.volumes;
  assert.equal(kept.find(v=>v.name==='cache').persistentVolumeClaim.claimName,'pid-cache');
  assert.equal(kept.find(v=>v.name==='tmp').emptyDir.sizeLimit,'256Mi');
  const off=container(render('pocket-id',['persistence.cache.enabled=false','persistence.tmp.enabled=false']),'pocket-id');
  assert.ok(!off.volumeMounts.some(m=>m.name==='cache'||m.name==='tmp'));
});
test('Pocket ID probes use /livez for startup and liveness so migrations are not interrupted, /healthz for readiness',()=>{
  const c=container(render('pocket-id'),'pocket-id');
  assert.deepEqual([c.startupProbe.httpGet.path,c.livenessProbe.httpGet.path,c.readinessProbe.httpGet.path],['/livez','/livez','/healthz']);
  assert.equal(c.readinessProbe.httpGet.port,'http');
});
test('Pocket ID schema rejects a non-boolean cache toggle',()=>{
  rejects('pocket-id',['persistence.cache.enabled=yes'],/\/persistence\/cache\/enabled.*want boolean/);
});
