import test from 'node:test';
import assert from 'node:assert/strict';
import {render,workload,container,env,rejects,serviceContract,existingClaim} from './helpers/render.mjs';
test('ntfy serves on an unprivileged port and keeps topics private by default',()=>{
  const docs=render('ntfy');serviceContract(docs,'ntfy',8080);
  const c=container(docs,'ntfy');
  assert.equal(c.image,'binwiederhier/ntfy:v2.39.0');
  assert.deepEqual(c.args,['serve']);
  assert.equal(env(c,'NTFY_LISTEN_HTTP').value,':8080');
  assert.equal(env(c,'NTFY_AUTH_DEFAULT_ACCESS').value,'deny-all');
  assert.equal(env(c,'NTFY_BASE_URL'),undefined,'empty values are not passed');
});
test('ntfy keeps its databases on the data volume and runs without root or a writable root filesystem',()=>{
  const docs=render('ntfy');const c=container(docs,'ntfy');const pod=workload(docs,'ntfy').spec.template.spec;
  const data=c.volumeMounts.find(m=>m.name==='data').mountPath;
  for (const key of ['NTFY_CACHE_FILE','NTFY_AUTH_FILE']) assert.ok(env(c,key).value.startsWith(data+'/'),key);
  assert.deepEqual([pod.securityContext.runAsNonRoot,pod.securityContext.runAsUser,pod.securityContext.fsGroup],[true,1000,1000]);
  assert.equal(c.securityContext.readOnlyRootFilesystem,true);
  assert.deepEqual(c.securityContext.capabilities.drop,['ALL']);
  assert.ok(c.volumeMounts.some(m=>m.name==='tmp'&&m.mountPath==='/tmp'));
});
test('ntfy reads users from an existing Secret and reuses existing data',()=>{
  const docs=render('ntfy',['persistence.data.existingClaim=operator-data','secretEnv.existingSecret.name=auth','secretEnv.existingSecret.keys[0].envName=NTFY_AUTH_USERS','secretEnv.existingSecret.keys[0].secretKey=users']);
  existingClaim(docs,'ntfy','/var/lib/ntfy');
  assert.equal(docs.some(d=>d.kind==='Secret'),false);
  assert.deepEqual(env(container(docs,'ntfy'),'NTFY_AUTH_USERS').valueFrom.secretKeyRef,{name:'auth',key:'users',optional:false});
});
test('ntfy chart-managed secrets restart the pod when they change',()=>{
  const sum=v=>workload(render('ntfy',['secretEnv.create=true',`secretEnv.values.NTFY_SMTP_SENDER_PASS=${v}`]),'ntfy').spec.template.metadata.annotations['checksum/secret'];
  assert.notEqual(sum('one'),sum('two'));
});
test('ntfy runs at most one replica with Recreate, because SQLite has one writer',()=>{
  assert.equal(workload(render('ntfy'),'ntfy').spec.strategy.type,'Recreate');
  rejects('ntfy',['replicaCount=2'],/\/replicaCount/);
});
