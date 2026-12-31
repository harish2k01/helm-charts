import test from 'node:test';
import assert from 'node:assert/strict';
import {parse} from 'yaml';
import {render,workload,container,env,rejects,serviceContract,existingClaim} from './helpers/render.mjs';
const name='filebrowser-quantum';
const config=docs=>parse(docs.find(d=>d.kind==='ConfigMap').data['config.yaml']);
test('FileBrowser Quantum reads the mounted config, which matches the container port and volumes',()=>{
  const docs=render(name);serviceContract(docs,name,8080);
  const c=container(docs,name),pod=workload(docs,name).spec.template.spec,cfg=config(docs);
  assert.equal(c.image,'gtstef/filebrowser:2.1.1-stable');
  const mount=c.volumeMounts.find(m=>m.name==='config');
  assert.equal(env(c,'FILEBROWSER_CONFIG').value,`${mount.mountPath}/config.yaml`);
  assert.equal(pod.volumes.find(v=>v.name==='config').configMap.name,docs.find(d=>d.kind==='ConfigMap').metadata.name);
  assert.equal(cfg.http.port,c.ports[0].containerPort);
  assert.ok(cfg.server.database.path.startsWith(c.volumeMounts.find(m=>m.name==='data').mountPath+'/'));
  assert.equal(cfg.server.cacheDir,c.volumeMounts.find(m=>m.name==='cache').mountPath);
  assert.equal(cfg.auth.methods.password.signup,false);
});
test('FileBrowser Quantum mounts the files claim read-only unless changes are allowed',()=>{
  const on=['persistence.files.enabled=true','persistence.files.existingClaim=nas'];
  const docs=render(name,on),pod=workload(docs,name).spec.template.spec;
  assert.deepEqual(container(docs,name).volumeMounts.find(m=>m.name==='files'),{name:'files',mountPath:'/srv',readOnly:true});
  assert.deepEqual(pod.volumes.find(v=>v.name==='files').persistentVolumeClaim,{claimName:'nas',readOnly:true});
  const rw=container(render(name,[...on,'persistence.files.readOnly=false','persistence.files.subPath=shared']),name).volumeMounts.find(m=>m.name==='files');
  assert.deepEqual([rw.readOnly,rw.subPath],[false,'shared']);
  rejects(name,['persistence.files.enabled=true'],/persistence\.files\.existingClaim must name the claim/);
});
test('FileBrowser Quantum restarts when its configuration changes',()=>{
  const sum=s=>workload(render(name,s),name).spec.template.metadata.annotations['checksum/config'];
  assert.notEqual(sum([]),sum(['config.http.externalUrl=https://files.example.com']));
});
test('FileBrowser Quantum takes the admin password from an existing Secret and reuses existing data',()=>{
  const docs=render(name,['persistence.data.existingClaim=operator-data','secretEnv.existingSecret.name=admin','secretEnv.existingSecret.keys[0].envName=FILEBROWSER_ADMIN_PASSWORD','secretEnv.existingSecret.keys[0].secretKey=password']);
  existingClaim(docs,name,'/home/filebrowser/data');
  assert.equal(docs.some(d=>d.kind==='Secret'),false);
  assert.deepEqual(env(container(docs,name),'FILEBROWSER_ADMIN_PASSWORD').valueFrom.secretKeyRef,{name:'admin',key:'password',optional:false});
});
test('FileBrowser Quantum keeps the cache on a claim when one is given',()=>{
  const vol=s=>workload(render(name,s),name).spec.template.spec.volumes.find(v=>v.name==='cache');
  assert.deepEqual(vol([]).emptyDir,{});
  assert.equal(vol(['persistence.cache.sizeLimit=2Gi']).emptyDir.sizeLimit,'2Gi');
  assert.equal(vol(['persistence.cache.existingClaim=fb-cache']).persistentVolumeClaim.claimName,'fb-cache');
});
test('FileBrowser Quantum runs unprivileged with one replica and rejects an empty source list',()=>{
  const docs=render(name),pod=workload(docs,name).spec;
  assert.equal(pod.strategy.type,'Recreate');
  assert.equal(pod.template.spec.securityContext.runAsUser,1000);
  assert.deepEqual(container(docs,name).securityContext.capabilities.drop,['ALL']);
  rejects(name,['replicaCount=2'],/\/replicaCount/);
  rejects(name,['config.server.sources=null'],/sources/);
});
