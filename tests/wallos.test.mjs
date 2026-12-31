import test from 'node:test';
import assert from 'node:assert/strict';
import {render,workload,container,env,rejects,serviceContract} from './helpers/render.mjs';
const mounts=c=>c.volumeMounts.map(m=>[m.name,m.mountPath,m.subPath]);
test('Wallos listener and probes resolve, and one claim keeps the database and logos apart',()=>{
  const docs=render('wallos');serviceContract(docs,'wallos',80);
  const c=container(docs,'wallos');
  assert.equal(c.image,'bellamy/wallos:6.2.1');
  assert.deepEqual(mounts(c),[['data','/var/www/html/db','db'],['data','/var/www/html/images/uploads/logos','logos']]);
  assert.equal(docs.filter(d=>d.kind==='PersistentVolumeClaim').length,1);
  assert.deepEqual([c.startupProbe,c.livenessProbe,c.readinessProbe].map(p=>p.httpGet.path),['/health.php','/health.php','/health.php']);
});
test('Wallos may start as root, because its start script changes file owners',()=>{
  const docs=render('wallos');
  assert.equal(workload(docs,'wallos').spec.template.spec.securityContext.runAsNonRoot,undefined);
  assert.equal(container(docs,'wallos').securityContext.capabilities,undefined);
});
test('Wallos reuses an existing claim and an external OIDC secret',()=>{
  const docs=render('wallos',['persistence.data.existingClaim=operator-data','env.OIDC_ENABLED=true','secretEnv.existingSecret.name=oidc','secretEnv.existingSecret.keys[0].envName=OIDC_CLIENT_SECRET','secretEnv.existingSecret.keys[0].secretKey=client-secret']);
  assert.equal(docs.some(d=>['PersistentVolumeClaim','Secret'].includes(d.kind)),false);
  assert.equal(workload(docs,'wallos').spec.template.spec.volumes[0].persistentVolumeClaim.claimName,'operator-data');
  const c=container(docs,'wallos');
  assert.equal(env(c,'OIDC_ENABLED').value,'true');
  assert.deepEqual(env(c,'OIDC_CLIENT_SECRET').valueFrom.secretKeyRef,{name:'oidc',key:'client-secret',optional:false});
});
test('Wallos runs at most one replica with Recreate, because SQLite has one writer',()=>{
  assert.equal(workload(render('wallos'),'wallos').spec.strategy.type,'Recreate');
  rejects('wallos',['replicaCount=2'],/\/replicaCount/);
});
