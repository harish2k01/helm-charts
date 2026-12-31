import test from 'node:test';
import assert from 'node:assert/strict';
import {render,rejects} from './helpers/render.mjs';
// Every value path that labels a generated claim, and the suffix of the claim it belongs to.
const charts={
  'adguard-home':{persistence:'-data'},bazarr:{'persistence.config':''},'filebrowser-quantum':{'persistence.data':''},
  'firefly-iii':{'persistence.upload':'-upload'},freshrss:{'persistence.data':''},ghost:{'persistence.content':''},
  homepage:{'persistence.config':''},navidrome:{'persistence.config':'-config','persistence.music':'-music'},
  ntfy:{'persistence.data':''},profilarr:{'persistence.config':''},prowlarr:{'persistence.config':''},
  qbittorrent:{'persistence.config':''},radarr:{'persistence.config':''},
  scrutiny:{'persistence.scrutiny':'-scrutiny','persistence.influxdb':'-influxdb'},seerr:{'persistence.config':''},
  sonarr:{'persistence.config':''},'speedtest-tracker':{'speedtestTracker.persistence':''},syncthing:{'persistence.config':''},
  'uptime-kuma':{persistence:''},vaultwarden:{'persistence.config':''},wallos:{'persistence.data':''},
};
const key='backup.example.com/enabled',setting='backup\\.example\\.com/enabled';
const claims=docs=>Object.fromEntries(docs.filter(d=>d.kind==='PersistentVolumeClaim').map(d=>[d.metadata.name,d]));
for(const [chart,paths] of Object.entries(charts)) for(const [path,suffix] of Object.entries(paths))
  test(`${chart} ${path}.labels only adds labels to its own claim`,()=>{
    // These claims are off by default.
    const off=path==='persistence.music'||chart==='homepage';
    const extra=off?[`${path}.enabled=true`]:[];
    const before=claims(render(chart,extra));
    const after=claims(render(chart,[...extra,`${path}.labels.${setting}=yes`]));
    const labelled=Object.keys(after).filter(name=>after[name].metadata.labels?.[key]==='yes');
    assert.equal(labelled.length,1);
    assert.ok(labelled[0].endsWith(suffix||chart),`${labelled[0]} is the ${path} claim`);
    delete after[labelled[0]].metadata.labels[key];
    assert.deepEqual(after,before);
    rejects(chart,[`${path}.labels=text`],/labels/);
  });
