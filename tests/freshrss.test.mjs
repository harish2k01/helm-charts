import test from 'node:test';
import assert from 'node:assert/strict';
import {render,workload,container,env,rejects,serviceContract} from './helpers/render.mjs';
test('FreshRSS listener and probes resolve, and one claim keeps data and extensions apart',()=>{
  const docs=render('freshrss');serviceContract(docs,'freshrss',80);
  const c=container(docs,'freshrss');
  assert.equal(c.image,'freshrss/freshrss:1.31.1');
  assert.deepEqual(c.volumeMounts.map(m=>[m.name,m.mountPath,m.subPath]),[['data','/var/www/FreshRSS/data','data'],['data','/var/www/FreshRSS/extensions','extensions']]);
  assert.equal(docs.filter(d=>d.kind==='PersistentVolumeClaim').length,1);
  assert.equal(c.livenessProbe.httpGet.path,'/api/','the API page stays reachable when OIDC protects the UI');
});
test('FreshRSS refreshes feeds by default and drops the schedule when it is emptied',()=>{
  assert.equal(env(container(render('freshrss'),'freshrss'),'CRON_MIN').value,'13,43');
  assert.equal(env(container(render('freshrss',['env.CRON_MIN=']),'freshrss'),'CRON_MIN'),undefined);
});
test('FreshRSS may start as root, because its entrypoint configures Apache and file owners',()=>{
  const docs=render('freshrss');
  assert.equal(workload(docs,'freshrss').spec.template.spec.securityContext.runAsNonRoot,undefined);
  assert.equal(container(docs,'freshrss').securityContext.readOnlyRootFilesystem,undefined);
});
test('FreshRSS reuses an existing claim and external OIDC secrets',()=>{
  const docs=render('freshrss',['persistence.data.existingClaim=operator-data','secretEnv.existingSecret.name=oidc','secretEnv.existingSecret.keys[0].envName=OIDC_CLIENT_CRYPTO_KEY','secretEnv.existingSecret.keys[0].secretKey=crypto-key']);
  assert.equal(docs.some(d=>['PersistentVolumeClaim','Secret'].includes(d.kind)),false);
  assert.equal(workload(docs,'freshrss').spec.template.spec.volumes[0].persistentVolumeClaim.claimName,'operator-data');
  assert.equal(env(container(docs,'freshrss'),'OIDC_CLIENT_CRYPTO_KEY').valueFrom.secretKeyRef.key,'crypto-key');
});
test('FreshRSS runs at most one replica with Recreate, because the refresh job runs in the pod',()=>{
  assert.equal(workload(render('freshrss'),'freshrss').spec.strategy.type,'Recreate');
  rejects('freshrss',['replicaCount=2'],/\/replicaCount/);
});
