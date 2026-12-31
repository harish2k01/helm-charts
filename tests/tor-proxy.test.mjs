import test from 'node:test';
import assert from 'node:assert/strict';
import {render,container,serviceContract} from './helpers/render.mjs';
test('Tor proxy SOCKS Service and TCP probes resolve to port 9150',()=>{
  const docs=render('tor-proxy');serviceContract(docs,'tor-proxy',9150);
  assert.ok(container(docs,'tor-proxy').livenessProbe.tcpSocket);
});
test('Tor proxy accepts Secret-mounted configuration and explicit command arguments',()=>{
  const docs=render('tor-proxy',['extraVolumes[0].name=tor-config','extraVolumes[0].secret.secretName=runtime','extraVolumeMounts[0].name=tor-config','extraVolumeMounts[0].mountPath=/etc/tor','extraVolumeMounts[0].readOnly=true','command[0]=tor','args[0]=-f','args[1]=/etc/tor/torrc']);
  const c=container(docs,'tor-proxy');assert.deepEqual(c.command,['tor']);assert.deepEqual(c.args,['-f','/etc/tor/torrc']);
  assert.ok(c.volumeMounts.some(m=>m.mountPath==='/etc/tor'&&m.readOnly));assert.equal(docs.some(d=>d.kind==='Secret'),false);
});
test('Tor proxy runs a pinned image without root and writes only to its data volume',()=>{
  const docs=render('tor-proxy');const c=container(docs,'tor-proxy');
  const pod=docs.find(d=>d.kind==='Deployment').spec.template.spec;
  assert.match(c.image,/:\d+(\.\d+){3}$/);
  assert.equal(pod.securityContext.runAsNonRoot,true);assert.equal(pod.automountServiceAccountToken,false);
  assert.equal(c.securityContext.readOnlyRootFilesystem,true);assert.deepEqual(c.securityContext.capabilities.drop,['ALL']);
  const data=c.args[c.args.indexOf('--DataDirectory')+1];
  assert.ok(c.volumeMounts.some(m=>data.startsWith(m.mountPath+'/')));
});
test('Tor proxy isolates clients unless sharedExit is set, and listens on the target port',()=>{
  const socks=sets=>{const {args}=container(render('tor-proxy',sets),'tor-proxy');return args[args.indexOf('--SocksPort')+1];};
  assert.equal(socks([]),'0.0.0.0:9150');
  assert.equal(socks(['sharedExit=true','service.targetPort=9050']),'0.0.0.0:9050 NoIsolateClientAddr');
  const {args}=container(render('tor-proxy',['extraArgs[0]=--ClientUseIPv6','extraArgs[1]=auto']),'tor-proxy');
  assert.deepEqual(args.slice(-2),['--ClientUseIPv6','auto']);
  assert.throws(()=>render('tor-proxy',['sharedExit=maybe']));
});
