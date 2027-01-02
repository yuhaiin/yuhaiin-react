import { http, HttpResponse } from 'msw';
import { setupWorker } from 'msw/browser';
import { createDefaultSettings } from '/src/contract/settings.ts';
import { establishSession } from '/src/auth/session.ts';
import { operationPermissions } from '/src/auth/operations.ts';
let protectionRules={backend:'pf',available:true,readAt:1763500000,raw:'### pfctl -s rules\nscrub-anchor "com.apple/*" all fragment reassemble\nanchor "io.github.yuhaiin/*" all\nanchor "com.apple/*" all\n',
  main:[{kind:'translation',text:'nat-anchor "com.apple/*" all',yuhaiin:false},{kind:'translation',text:'rdr-anchor "com.apple/*" all',yuhaiin:false},{kind:'translation',text:'nat-anchor "io.github.yuhaiin/*" all',yuhaiin:true},
    {kind:'normalization',text:'scrub-anchor "com.apple/*" all fragment reassemble',yuhaiin:false},{kind:'filter',text:'anchor "io.github.yuhaiin/*" all',yuhaiin:true},{kind:'filter',text:'anchor "com.apple/*" all',yuhaiin:false}],
  rulesets:[{name:'io.github.yuhaiin/protection',purpose:'protection',rules:[
    {text:'pass out on lo0 all flags any keep state label "yuhaiin-loopback" tag io.github.yuhaiin.pass',label:'yuhaiin-loopback',category:'loopback',counters:true,evaluations:820,packets:6400,bytes:512000,states:12},
    {text:'pass out from any to <yuhaiin_private> flags any keep state label "yuhaiin-private" tag io.github.yuhaiin.pass',label:'yuhaiin-private',category:'private',counters:true,evaluations:300,packets:2200,bytes:180000,states:6},
    {text:'pass out inet6 proto ipv6-icmp all icmp6-type neighbrsol keep state label "yuhaiin-nd" tag io.github.yuhaiin.pass',label:'yuhaiin-nd',category:'local',counters:true,evaluations:40,packets:40,bytes:3200,states:0},
    {text:'pass out from any to <yuhaiin_bypass> flags any keep state label "yuhaiin-bypass" tag io.github.yuhaiin.pass',label:'yuhaiin-bypass',category:'bypass',counters:true,evaluations:12,packets:90,bytes:7000,states:1},
    {text:'pass out on utun4 all flags any keep state (if-bound) label "yuhaiin-tunnel" tag io.github.yuhaiin.pass',label:'yuhaiin-tunnel',category:'tunnel',counters:true,evaluations:900,packets:81000,bytes:9200000,states:44},
    {text:'pass out proto tcp all group = 340 flags any keep state label "yuhaiin-own-tcp" tag io.github.yuhaiin.pass',label:'yuhaiin-own-tcp',category:'own',counters:true,evaluations:60,packets:42000,bytes:51000000,states:7},
    {text:'block return out quick all label "yuhaiin-block-3fbc2130dfdb4ee8" ! tagged io.github.yuhaiin.pass',label:'yuhaiin-block-3fbc2130dfdb4ee8',category:'block',counters:true,evaluations:1284,packets:1284,bytes:93112,states:0}],
    tables:[{name:'yuhaiin_private',count:9,entries:['10.0.0.0/8','100.64.0.0/10','172.16.0.0/12','192.168.0.0/16','127.0.0.0/8','169.254.0.0/16','fc00::/7','::1','fe80::/10']},{name:'yuhaiin_bypass',count:2,entries:['198.51.100.0/24','203.0.113.0/24']}]},
    {name:'io.github.yuhaiin/forward',purpose:'forward',rules:[]}],
  config:{path:'/etc/pf.conf',registered:true,lines:[{number:27,text:'nat-anchor "io.github.yuhaiin/*" # managed by Yuhaiin (io.github.yuhaiin)',managed:true},{number:29,text:'anchor "io.github.yuhaiin/*" # managed by Yuhaiin (io.github.yuhaiin)',managed:true}]}};
let protection={state:'protected',supported:true,backend:'pf',backendName:'macOS Packet Filter',mode:'standard',desired:{enabled:true,startAtBoot:true},effective:true,service:'running',
  filter:{enabled:true,registered:true,persistent:true,loaded:true,reference:true,name:'io.github.yuhaiin/protection'},checkedAt:1763500000,updatedAt:1763499000,
  problems:[{code:'preexisting_state',message:'The packet filter was already in use when protection started; connections opened before then may continue until they close'}],
  physicalInterfaces:['en0','en5','bridge0'],tunnelInterfaces:['utun4'],privateNetworks:['10.0.0.0/8','100.64.0.0/10','172.16.0.0/12','192.168.0.0/16','fc00::/7','127.0.0.0/8','169.254.0.0/16','::1','fe80::/10'],
  bypassNetworks:['198.51.100.0/24','203.0.113.0/24'],bypassCount:2,ownTraffic:{allowed:true,method:'socket_group',group:'_yuhaiin',groupId:340,connections:7},
  tunnelIpv4:true,tunnelIpv6:false,blocked:{packets:1284,bytes:93112,lastAt:1763499900}};
const scenario = new URLSearchParams(location.search).get('scenario') || 'normal';
const protectedUpdateReady = new URLSearchParams(location.search).get('protected') === 'ready';
let updateOperationId = '';
const reviewedUpdateDigest = 'a'.repeat(64);
// The preview has its own localhost origin and never connects to a configured controller.
localStorage.setItem('api_url_v2', JSON.stringify(''));
const principal = { userId: 'preview-admin', credentialType: 'session', permissions: [...new Set([...Object.values(operationPermissions), 'identity:read', 'tokens:own', 'users:manage', 'tokens:manage', 'security:read', 'metrics:read'])] };
establishSession('synthetic-msw-session', principal, Math.floor(Date.now() / 1000) + 28800, '');
// ?lang=ja|ko previews translated layouts; English otherwise.
localStorage.setItem('yuhaiin.webui.language',new URLSearchParams(location.search).get('lang')||'en');
// Synthetic backup state is confined to the reliability UI preview.
let backupConfig={instanceName:'preview',interval:0,lastBackupHash:'',s3:{enabled:false,accessKey:'',secretKey:'',bucket:'',region:'',endpointUrl:'',usePathStyle:false,storageClass:''},recovery:{enabled:false,target:'local',recipient:'age1-synthetic-public-recipient',intervalMinutes:1440,timeoutMinutes:30,keepCount:10,keepDays:30,includeHistory:false,allowMaintenance:false}};
let recoveryItems=[{id:'11111111-1111-4111-8111-111111111111',backupId:'22222222-2222-4222-8222-222222222222',instanceId:'33333333-3333-4333-8333-333333333333',target:'s3',state:'verified',localState:'missing',createdAt:'2026-10-26T10:00:00Z',size:1048576,verification:'s3_ciphertext_readback',uploadAttempts:1,includesHistory:false}];
let recoveryStartedAt=0;
let recoveryImports=[];
let recoveryRestoreResult={backupId:'22222222-2222-4222-8222-222222222222',transactionId:'44444444-4444-4444-8444-444444444444',instanceId:'33333333-3333-4333-8333-333333333333',recoveryPoint:'.recovery-point-44444444-4444-4444-8444-444444444444',state:'rolled_back',adoptStartup:true,runtime:{managementAuth:true,managementTLS:'files',workingDirectory:'/synthetic-deployment'}};
const size = scenario === 'lazy' ? 10000 : scenario === 'large' ? 2000 : scenario === 'empty' ? 0 : scenario === 'connections-small' ? 3 : 95;
const nodes = Array.from({length:size},(_,i)=>({id:`node-${i}`,name:i===0?'Mobile test node with a very long name for narrow screens':`Node ${i}`,group:'manual',origin:'manual',enabled:true,chain:[{type:'http_mock',http_mock:{data:'YQ=='}}]}));
if (scenario === 'lazy') {
  for (let index = 0; index < nodes.length; index++) nodes[index].group = index < 5000 ? 'manual' : index < 8000 ? 'work' : 'travel';
}
if (scenario === 'vpn') {
  nodes[0] = { ...nodes[0], name:'OpenVPN test node', chain:[{type:'openvpn',openvpn:{gateway:'vpn.example.invalid:1194',network:'udp',username:'alice',tls_crypt_key:'synthetic-static-key',auto_reconnect:true,mtu:1400}}] };
  nodes[1] = { ...nodes[1], name:'GlobalProtect ESP test node', chain:[{type:'globalprotect',globalprotect:{gateway:'gp.example.invalid',username:'alice',use_esp:true}}] };
}
if (scenario === 'l2tp') {
  nodes[0] = { ...nodes[0], name:'L2TP test node', chain:[{type:'l2tp',l2tp:{gateway:'vpn.example.invalid:1701',username:'alice',auth_type:'mschap-v2',ipv6:true,ipv6_address:'fd88::2/64',mtu:1400}}] };
  nodes[1] = { ...nodes[1], name:'L2TPv3 test node', chain:[{type:'l2tpv3',l2tpv3:{gateway:'vpn.example.invalid:1701',static:true,local_session_id:4294967295,peer_session_id:200,local_cookie:'1122334455667788',peer_cookie:'aabbccdd',sublayer:true,address:'10.89.0.2/24',router:'10.89.0.1',ipv6_address:'fd89::2/64',ipv6_router:'fd89::1',mtu:1400}}] };
}
// DNS history preview: every outcome, FakeIP, cache, hosts and upstream attempts.
let dnsHistorySettings={enabled:scenario!=='dns-disabled',retentionHours:72,maxRecords:20000};
const dnsFakeIP=(returned,ip)=>({requested:returned,returned,ipv4:returned?ip:undefined,poolIpv4:returned?'198.18.0.0/15':undefined,reason:returned?'force_fakeip':'disabled',allocation:returned?'allocated':'not_requested',force:returned,global:false,skipCheck:false});
const dnsSamples=[
  ['www.example.com','A','success','NOERROR','fakeip','miss',true,'198.18.0.12'],
  ['api.github.com','AAAA','success','NOERROR','upstream','miss',false,'2606:50c0:8000::154'],
  ['very-long-subdomain-name-for-mobile-layout-testing.cdn.example.invalid','HTTPS','success','NOERROR','cache','hit',false,'1 . alpn="h2,h3"'],
  ['missing.example.invalid','A','nxdomain','NXDOMAIN','upstream','miss',false,''],
  ['ipv6-only.example','A','nodata','NOERROR','upstream','miss',false,''],
  ['slow.example','A','timeout','','','miss',false,''],
  ['burst.example','A','dropped','','','',false,''],
  ['router.lan','A','success','NOERROR','hosts','bypass',false,'192.168.1.1'],
  ['_spf.example.com','TXT','success','NOERROR','upstream','miss',false,'"v=spf1 include:_spf.example.com -all"'],
  ['broken.example','A','servfail','SERVFAIL','upstream','miss',false,''],
  ['ads.example','A','nodata','NOERROR','blocked','bypass',false,''],
  ['quota.example','A','rejected','','','',false,''],
];
const dnsFailure={timeout:['upstream','timeout','i/o timeout'],dropped:['dns_admission','queue_full','dns request buffer is full'],rejected:['traffic_control','download_quota','download quota exceeded']};
const dnsHistory=Array.from({length:scenario==='empty'?0:140},(_,i)=>{
  const [domain,queryType,outcome,rcode,source,cache,fake,data]=dnsSamples[i%dnsSamples.length];
  const failure=dnsFailure[outcome]||['','',''];
  return {id:1000-i,createdAt:new Date(Date.now()-i*37000).toISOString(),durationNs:outcome==='timeout'?10_000_000_000:cache==='hit'?180_000:(i%7+1)*3_200_000,transport:i%5===0?'tcp':'udp',sourceType:i%3===0?'local_dns':'dns_hijack',
    clientIp:i%3===0?'127.0.0.1':'172.19.0.1',clientPort:40000+i,inboundId:i%3===0?'':'tun',inboundName:i%3===0?'':'TUN',processName:i%4===0?'/Applications/Safari.app/Contents/MacOS/Safari':i%4===1?'/usr/bin/curl':'',pid:i%4<2?4000+i:0,
    domain,queryType,queryClass:'IN',transactionId:0x1a2b+i,resolver:source==='blocked'?'block':'r-cloudflare',resolverLabel:source==='blocked'?'':'Cloudflare',server:source==='blocked'?'':'1.1.1.1:53',serverType:source==='blocked'?'':'udp',routeMode:source==='blocked'?'block':'proxy',routeRuleId:'rule-0',routeRuleName:source==='blocked'?'Block ads':'Work traffic',
    cacheStatus:cache||'unknown',resolutionSource:source||'unknown',fakeip:dnsFakeIP(fake,'198.18.0.'+(12+i%200)),outcome,rcode:rcode||undefined,failureStage:failure[0]||undefined,failureReason:failure[1]||undefined,error:failure[2]||undefined,
    requestSize:40,responseSize:rcode?(data?72:48):0,sentBytes:rcode?(data?72:48):0,answerCount:data?1:0,authorityCount:outcome==='nxdomain'?1:0,additionalCount:0,answerSummary:fake?'198.18.0.'+(12+i%200):data||undefined};
});
const dnsDetail=(item)=>({...item,
  answer:item.answerSummary?[{name:item.domain,type:item.queryType==='HTTPS'?'HTTPS':item.queryType,class:'IN',ttl:item.fakeip.returned?40:300,data:item.answerSummary}]:[],
  authority:item.outcome==='nxdomain'?[{name:'example.invalid',type:'SOA',class:'IN',ttl:900,data:'a.iana-servers.net. noc.dns.icann.org. 2026112101 7200 3600 1209600 3600'}]:[],
  flags:{aa:false,tc:false,rd:true,ra:true,ad:false,cd:false,serverTruncated:false},
  details:{admission:item.cacheStatus==='hit'?'cache_hit':item.outcome==='dropped'?'queue_full':'queued',queueWaitNs:item.cacheStatus==='hit'?0:120_000,selectionReason:'route_rule',serverTransport:item.serverType,requestRd:true,requestCd:false,requestAd:false,requestDo:false,requestUdpSize:1232,
    attempts:item.resolutionSource==='upstream'||item.resolutionSource==='fakeip'||item.outcome==='timeout'?[
      ...(item.outcome==='timeout'||item.id%6===0?[{resolver:'Cloudflare',server:'1.1.1.1:53',transport:'udp',offsetNs:30_000,durationNs:item.outcome==='timeout'?9_900_000_000:3_000_000_000,result:'timeout',error:'read udp 1.1.1.1:53: i/o timeout'}]:[]),
      ...(item.outcome==='timeout'?[]:[{resolver:'Cloudflare',server:'1.1.1.1:53',transport:'udp',offsetNs:item.id%6===0?3_000_100_000:30_000,durationNs:item.durationNs-60_000,result:'success',rcode:item.rcode}])]:[]}});
const activeIds = new Set(nodes.slice(0, 3).map(node => node.id));
const subscriptions = scenario === 'empty' ? [] : [
  { name: 'Work network', type: 'reserve', url: 'https://work.example.invalid/subscription?token=synthetic-token' },
  { name: 'Travel routes', type: 'reserve', url: 'yuhaiin://synthetic-long-encoded-configuration' },
];
const connections = Array.from({length:size},(_,i)=>({id:String(i+1),addr:i===0?'very-long-host-name-for-mobile-layout-testing.example.invalid:443':`host-${i}.example.invalid:443`,network:{connType:i===0?'udp':'tcp',underlyingType:'tcp'},mode:'proxy',ruleId:'rule-0',ruleName:'Work traffic',selectorId:'selector-work',selectorName:'Work destination',inboundId:'inbound-local',inboundName:'Local proxy',domain:`host-${i}.example.invalid`,process:'audit-process',nodeId:'node-0',nodeName:'Mobile test node',lists:['shared-websites'],listNames:{'shared-websites':'Work websites'},matchHistory:[{ruleId:'rule-0',ruleName:'Work traffic',history:[{kind:'list',id:'shared-websites',listName:'Work websites',matched:true}]}]}));
// Countries for the Connections statistics map: weighted toward a few busy ones.
const destinationCountries=['US','US','US','JP','JP','DE','SG','HK','GB','NL','FR','KR','TW','CA','AU','IN','BR','SE','','US','JP','CN'];
const exitCountries=['JP','JP','US','SG','HK','DE',''];
connections.forEach((connection,i)=>{connection.geo=destinationCountries[(i*7)%destinationCountries.length];connection.outboundGeo=connection.mode==='direct'?'':exitCountries[i%exitCountries.length];if(i%3===1)connection.nodeName='Tokyo exit';if(i%5===2)connection.nodeName='Singapore relay';if(i%4===3)connection.network={connType:'udp',underlyingType:'udp'};});
// Stress the connection table without changing the other preview scenarios.
if (scenario.startsWith('connections') && connections.length) {
  Object.assign(connections.at(-1), {id:'9999999999',addr:'very-long-destination-for-mobile-layout-testing.example.invalid:443',selectorName:'Work destination with a very long shared exit name'});
  connections.forEach((connection,index) => { if (index % 2) connection.mode='direct'; });
}
const history = connections.map((connection,i)=>({connection,time:new Date(1790992800000-i*1000).toISOString(),count:String(i+1)}));
let settings=createDefaultSettings(); let total=0; let updateStartedAt=scenario==='update'?Number(sessionStorage.getItem('preview:updateStartedAt')||0):0;
let savedRevision=1, appliedRevision=1, applyAttempts=0;
let routeConfig={revision:0,defaultMode:'proxy',defaultTarget:{type:'default'},directResolver:'dns-local',proxyResolver:'dns-proxy',resolveLocally:false,udpProxyFqdnStrategy:'default'};
let runningConfig=structuredClone(routeConfig);
let listConfig={revision:0,refreshInterval:'3600',lastRefreshTime:'0',error:'',hostIndexDisk:false,maxMindDbGeoIp:{downloadUrl:'',error:''}};
let inboundConfig={hijackDns:true,hijackDnsFakeIp:false,sniff:true};
let resolverServer={server:''},fakeDNS={enabled:false,ipv4Range:'198.18.0.0/15',ipv6Range:'fc00::/18'},resolverHosts={hosts:{'local.example':'127.0.0.1','service.example':'alias.example','router.example':'192.0.2.1','vpn.example:443':'192.0.2.2:8443'}};
// Node 0 stays in the first group (manual); the default node belongs to another one.
if (scenario === 'groups') for (const node of nodes.slice(60)) node.group='work';
let selected=scenario==='groups'?{tcpId:'node-70',udpId:'node-70'}:{tcpId:nodes[0]?.id,udpId:nodes[0]?.id};
const failedImports=new Set();
const speedRecords=new Map();
const selectors=scenario==='empty'?[]:[
  {id:'selector-work',name:'Work destination',nodeId:nodes[0]?.id||'',revision:1},
  {id:'selector-cloud',name:'Cloud services',nodeId:nodes[1]?.id||'',revision:1},
  {id:'selector-travel',name:'Travel destination',nodeId:nodes[2]?.id||'',revision:1},
  {id:'selector-local',name:'Local network',nodeId:nodes[3]?.id||'',revision:1},
];
// Synthetic reliability data is scoped to browser layout/interaction checks.
if (scenario === 'reliability') selectors[0].policy = {
  mode:'balanced', latencyTarget:'https://probe.example.invalid/health', speedTarget:'https://speed.example.invalid/sample',
  uploadTarget:'https://upload.example.invalid/test',uploadTest:{url:'',direction:'upload',allowUpload:true,maxBytes:8192,durationMs:1000,timeoutMs:5000,dailyBudgetBytes:1048576},
  candidates:[{nodeId:'node-0',enabled:true,priority:0,weight:2},{nodeId:'node-1',enabled:true,priority:1,weight:1}],
  weights:{rtt:2,download:1,stability:2}, circuit:{halfOpenConcurrency:2,halfOpenMaxRequests:6},
};
let monitoringConfig={revision:1,probe:{enabled:false},speed:{enabled:false,test:{url:''}}};
const monitoringStatus=()=>({activeMeasurements:2,measurementLimit:4,policyState:'enforced',config:monitoringConfig,network:{online:true,metered:false,foreground:true,generation:1},platform:'linux',jobs:0,workers:0,running:0,completed:0,failed:0,skipped:0});
function selectorStatus(id) {
  const candidate=(nodeId,trial,udp=false)=>({nodeId,state:trial?'degraded':'healthy',eligible:true,reason:trial?'recovery_trial':'eligible',samples:4,rttMs:trial?58:42,jitterMs:3,downloadMbps:trial?35:80,uploadMbps:0,failureRate:trial?.2:0,timeoutRate:trial?.2:0,healthSamples:trial?5:4,activeConnections:3,score:trial?.65:.83,components:{rtt:.7,download:.6,upload:0,stability:trial?.8:1,jitter:.9,load:.75},evidence:trial?(udp?'reply':'tcp_connect'):'https',circuit:{state:trial?'half_open':'closed',reason:trial?'cooldown_elapsed':'recovered',inFlight:trial?1:0,issued:trial?2:0,recovered:trial?1:0}});
  return {id,revision:selectors.find(s=>s.id===id)?.revision||1,tcp:{nodeId:'node-0',reason:'balanced',since:Date.now()-60000,candidates:[candidate('node-0',false),candidate('node-1',true)]},udp:{nodeId:'node-1',reason:'failover',since:Date.now()-30000,candidates:[candidate('node-1',true,true)]},switches:2,suppressed:3,events:[{at:Date.now()-30000,network:'tcp',from:'node-1',to:'node-0',reason:'balanced'}]};
}
const shareToken=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('').slice(0,43);
const shareFeeds=scenario==='empty'?[]:[{id:'feed-work',name:'Work devices',enabled:true,token:shareToken(),baseUrl:'https://example.invalid',entries:[{kind:'group',value:'manual'},{kind:'node',value:'node-0'}],createdAt:1,updatedAt:1,lastAccess:Math.floor(Date.now()/1000)-300,accessCount:42},{id:'feed-travel',name:'Travel devices',enabled:false,token:shareToken(),baseUrl:'',entries:[{kind:'node',value:'node-2'},{kind:'node',value:'node-missing'}],createdAt:1,updatedAt:1,lastAccess:0,accessCount:0}];
function shareFeedPreview(entries){const out={nodes:[],skipped:[],missing:[]};const seen=new Map();const add=(node,from)=>{if(seen.has(node.id)){if(seen.get(node.id))out.skipped.push({id:node.id,name:node.name,reason:'duplicate'});return;}const reason=node.enabled?'':'disabled';seen.set(node.id,!reason);if(reason){out.skipped.push({id:node.id,name:node.name,reason});return;}out.nodes.push({id:node.id,name:node.name,group:node.group||'manual',from});};for(const entry of entries||[]){if(entry.kind==='node'){const node=nodes.find(n=>n.id===entry.value);if(!node)out.missing.push(entry);else add(node,'node');}else{const group=nodes.filter(n=>(n.group||'manual')===entry.value).sort((a,b)=>a.name.localeCompare(b.name));if(!group.length)out.missing.push(entry);for(const node of group)add(node,'group:'+entry.value);}}return out;}
const resolvers=[{id:'bootstrap',name:'Server address lookup',type:'system',host:'system default',system:true},{id:'dns-local',name:'Local network DNS',type:'system',host:'system default',system:true},{id:'dns-proxy',name:'Encrypted DNS',type:'doh',host:'https://dns.example.invalid/dns-query',system:false}];

const gatewayAction=(type,extra={})=>({type,status:type==='block'?204:200,outbound:{type:'inherit_route'},preserveHost:false,rewrite:{},...extra});
const gatewayWorkspace={version:1,revision:1,gateways:[{id:'gw-ads',name:'spotify-adblock',enabled:true,debug:false,revision:1,maxBodyBytes:0,
  policies:[
    {id:'ads-path',name:'Ad audio paths',revision:1,enabled:true,priority:10,match:{field:'path',operator:'prefix',values:['/ads/']},action:gatewayAction('block')},
    {id:'sponsor',name:'Sponsorship JSON',revision:1,enabled:true,priority:20,match:{field:'path',operator:'prefix',values:['/sponsoredplaylist']},action:gatewayAction('respond',{body:'{"sponsorships":[]}'})},
    {id:'tracking',name:'Telemetry hosts',revision:1,enabled:true,priority:30,match:{field:'host',operator:'domain',values:['log.spotify.example']},action:gatewayAction('block')},
  ],backendPools:[],filters:[{id:'easylist',name:'EasyList (domains)',revision:1,enabled:true,text:''}],fallback:gatewayAction('forward')}]};
// Deterministic synthetic hour: a busy evening ramp with periodic ad bursts.
function connectionStatisticsFixture(){
  const n=360, interval=10000, end=Math.ceil(Date.now()/interval)*interval;
  const col=f=>Array.from({length:n},(_,i)=>Math.max(0,Math.round(f(i))));
  const wave=i=>18+10*Math.sin(i/35)+((i*13)%7);
  const opened=col(i=>wave(i)+(i%60<4?25:0)), failed=col(i=>(i%50===0?9:(i*11)%9===0?1:0)), closed=col(i=>wave(i-2)+(i%60<6?18:0));
  const active=col(i=>95+25*Math.sin(i/50)+((i*5)%9)), connectNs=opened.map((v,i)=>v*(42+18*Math.sin(i/22)+((i*3)%10))*1e6);
  const download=col(i=>(3.2e6+2.4e6*Math.sin(i/30)+((i*17)%13)*2e5)*(i>300&&i<320?4:1)), upload=download.map((v,i)=>Math.round(v*(0.08+0.04*Math.sin(i/18))));
  const sum=a=>a.reduce((x,y)=>x+y,0);
  return {sinceUnixMs:end-n*interval*5,active:connections.length,activeTcp:connections.filter(c=>c.network.connType!=='udp').length,activeUdp:connections.filter(c=>c.network.connType==='udp').length,
    opened:sum(opened)*5,failed:sum(failed)*5,closed:sum(closed)*5-connections.length,download:sum(download)*5,upload:sum(upload)*5,
    connectTime:[[10,8100],[25,14200],[50,19800],[100,16400],[250,7200],[500,2100],[1000,880],[2500,310],[5000,90],[10000,24],[0,11]].map(([leMs,count])=>({leMs,count})),
    lifetime:[[1000,12100],[5000,18300],[10000,9100],[30000,11800],[60000,6400],[300000,5200],[600000,1400],[1800000,820],[3600000,240],[0,96]].map(([leMs,count])=>({leMs,count})),
    failures:[['timeout',182],['refused',64],['dns',41],['blocked',230],['reset',27],['unreachable',9],['other',13]].map(([kind,count])=>({kind,count})),
    history:{intervalMs:interval,endUnixMs:end,opened,failed,closed,active,connectNs,download,upload}};
}
function connectionTelemetryFixture(from,to){
  const scale=Math.max(1,(new Date(to)-new Date(from))/3600000);
  const item=(value,mb,failures=0)=>({value,download:String(Math.round(mb*scale*1e6)),upload:String(Math.round(mb*scale*9e4)),failures:String(Math.round(failures*scale))});
  return {groups:[
    {dimension:'protocol',items:[item('tcp',2100,30),item('udp',640,4)]},
    {dimension:'inbound',items:[item('Local proxy',1900,22),item('TUN',840,12)]},
    {dimension:'source',items:[item('192.168.1.20',1200,8),item('192.168.1.31',760,10),item('127.0.0.1',420,3)]},
    {dimension:'addr',items:[item('video.example.invalid:443',920,1),item('api.example.invalid:443',310,9),item('cdn.example.invalid:443',260)]},
    {dimension:'outbound',items:[item('Tokyo exit',1500,12),item('Singapore relay',720,9),item('Direct',430,2),item('Frankfurt',95,11)]},
    {dimension:'process',items:[item('firefox',1300,6),item('steam',780,1),item('curl',90,14),item('telegram',60,2)]},
    {dimension:'rule',items:[item('Streaming',1400,4),item('Work traffic',610,18),item('Games',420,2),item('Default',260,7),item('Blocklist',0,64)]},
    {dimension:'selector',items:[item('Work destination',900,12),item('Media exit',1400,5)]},
    {dimension:'destination',items:[item('video.example.invalid',920,1),item('updates.example.invalid',480),item('api.example.invalid',310,9),item('cdn.example.invalid',260),item('telemetry.example.invalid',8,41)]},
    {dimension:'geo',items:[item('US',1100,9),item('JP',620,4),item('DE',210,12),item('SG',160,1),item('HK',140,2),item('GB',120,1),item('NL',90,3),item('KR',80),item('FR',60,1),item('CA',45),item('TW',40),item('AU',30),item('IN',25,6),item('BR',20,1),item('SE',15),item('',70,5)]},
    {dimension:'outboundGeo',items:[item('JP',1500,12),item('SG',720,9),item('US',260,2),item('DE',95,11),item('',430,2)]},
  ]};
}
function gatewayStatisticsFixture(){
  const n=360, interval=10000, end=Math.ceil(Date.now()/interval)*interval;
  const col=f=>Array.from({length:n},(_,i)=>Math.max(0,Math.round(f(i))));
  const base=i=>40+30*Math.sin(i/40)+((i*37)%11);
  const blocked=col(i=>base(i)*0.66+(i%30<3?60:0)), forwarded=col(i=>base(i)*0.32), errors=col(i=>(i%45===0?12:(i*7)%5===0?1:0));
  const requests=blocked.map((b,i)=>b+forwarded[i]+errors[i]);
  return {id:'gw-ads',sinceUnixMs:end-n*interval*3,activeRequests:14,bytesIn:18_400_000,bytesOut:2_870_000_000,
    statusClasses:[210,180,151230,960,2900,1150],
    latency:[[10,62000],[50,41000],[100,18000],[250,9200],[500,4100],[1000,2300],[2500,1300],[5000,700],[10000,410],[30000,620],[60000,280],[0,190]].map(([leMs,count])=>({leMs,count})),
    rules:[{id:'ads-path',hits:98200},{id:'sponsor',hits:12400},{id:'tracking',hits:51800}],filterHits:24150,defaultHits:53080,
    topHosts:[['spclient.wg.spotify.example',61200,4100],['audio-ak.spotify.example',38800,0],['ads.spotify.example',31500,31500],['log.spotify.example',22900,22900],['i.scdn.example',14100,0],['pubads.g.doubleclick.example',9800,9800],['api-partner.spotify.example',6200,2100]].map(([host,requests,blocked])=>({host,requests,blocked})),
    hostCountError:0,
    history:{intervalMs:interval,endUnixMs:end,requests,blocked,forwarded,errors,
      durationNs:requests.map((r,i)=>r*(120+90*Math.sin(i/25)+(i%45===0?2500:0))*1e6),
      bytesIn:requests.map(r=>r*900),bytesOut:forwarded.map((f,i)=>f*(60000+20000*Math.sin(i/30)))}};
}
const sysnetCaps=scenario==='android'?{platform:'android',routeManagement:true,multipleTargets:false,externalInterfaces:false,gateways:false,policyRouting:false,ipv4Forwarding:false,ipv6Forwarding:false,nat:false,tproxy:false,forwardSourceFilter:false,routeTargets:['tun_inbound'],forwardTargets:[]}
  :{platform:scenario==='utun'?'darwin':'linux',routeManagement:true,multipleTargets:true,externalInterfaces:true,gateways:true,policyRouting:scenario!=='utun',ipv4Forwarding:true,ipv6Forwarding:true,nat:true,tproxy:scenario!=='utun',forwardSourceFilter:true,routeTargets:['tun_inbound','interface'],forwardTargets:scenario==='utun'?['tun_inbound','interface','routes']:['tun_inbound','interface','routes','tproxy']};
let systemNetwork={routes:[
  {id:'legacy-tun-inbound-local-1a2b',name:'macOS TUN (migrated)',enabled:true,priority:100,match:{mode:'non_private',bypassCidrs:['203.0.113.0/24']},target:{type:'tun_inbound',inboundId:'tun-a'}},
  {id:'route-tailscale',name:'Tailscale network',enabled:true,priority:200,match:{mode:'custom',includeCidrs:['100.64.0.0/10']},target:{type:'interface',interfaceName:'tailscale0'}},
  {id:'route-office',name:'Office via WireGuard',enabled:true,priority:300,match:{mode:'custom',includeCidrs:['10.10.0.0/16']},target:{type:'interface',interfaceName:'wg0'}},
  {id:'route-dns',name:'DNS via TUN B',enabled:true,priority:400,match:{mode:'custom',includeCidrs:['8.8.8.8/32']},target:{type:'tun_inbound',inboundId:'tun-b'}},
],forwarding:{ipv4:true,ipv6:false,rules:[{id:'forward-lan',name:'LAN devices',enabled:true,ingressInterface:'eth1',sourceCidrs:['192.168.20.0/24'],egress:{type:'tun_inbound',inboundId:'tun-a'},masquerade:false}]},
  migrations:[{inboundId:'tun-a',inboundName:'TUN A',ruleId:'legacy-tun-inbound-local-1a2b',source:'tun_routing:non_private',migratedAt:1700000000}]};
const systemNetworkInterfaces={items:[
  {name:'lo',index:1,type:'loopback',up:true,mtu:65536,addresses:['127.0.0.1/8','::1/128'],ownership:'system',routable:false},
  {name:'eth0',index:2,type:'ethernet',up:true,mtu:1500,hardwareAddr:'02:42:ac:11:00:02',addresses:['192.168.1.20/24','fe80::42:acff:fe11:2/64'],gateway:'192.168.1.1',gatewayV6:'fe80::1',ownership:'system',routable:true},
  {name:'eth1',index:3,type:'ethernet',up:true,mtu:1500,addresses:['192.168.20.1/24'],ownership:'system',routable:true},
  {name:'wg0',index:5,type:'tunnel',up:true,mtu:1420,addresses:['10.8.0.2/32'],pointToPoint:true,ownership:'external',routable:true},
  {name:'utun8',index:9,type:'tunnel',up:true,mtu:1500,addresses:['172.19.0.1/30','fdfe:dcba:9876::1/126'],pointToPoint:true,ownership:'yuhaiin',inboundId:'tun-a',inboundName:'TUN A',routable:false},
],tunInbounds:[{id:'tun-a',name:'TUN A',running:true,interface:'utun8'},{id:'tun-b',name:'TUN B',running:false}],tproxyInbounds:[{id:'tproxy',name:'TProxy',listen:'0.0.0.0:7893'}],
  missing:[{target:{type:'interface',interfaceName:'tailscale0'},ruleIds:['route-tailscale']},{target:{type:'tun_inbound',inboundId:'tun-b'},ruleIds:['route-dns']}]};
const systemNetworkRoutes={platform:'linux',readable:true,total:9,yuhaiinRoutes:5,routes:[
  {destination:'0.0.0.0/0',gateway:'192.168.1.1',interface:'eth0',interfaceIndex:2,table:254,metric:100,type:'unicast',yuhaiin:false},
  {destination:'192.168.1.0/24',interface:'eth0',interfaceIndex:2,table:254,metric:100,type:'unicast',yuhaiin:false},
  {destination:'100.64.0.0/10',interface:'tailscale0',interfaceIndex:7,table:52,type:'unicast',yuhaiin:false},
  {destination:'0.0.0.0/1',interface:'utun8',interfaceIndex:9,table:63,type:'unicast',yuhaiin:true,source:'rule',ruleId:'legacy-tun-inbound-local-1a2b',ruleName:'macOS TUN (migrated)'},
  {destination:'10.10.0.0/16',interface:'wg0',interfaceIndex:5,table:63,type:'unicast',yuhaiin:true,source:'rule',ruleId:'route-office',ruleName:'Office via WireGuard'},
  {destination:'198.18.0.0/15',interface:'utun8',interfaceIndex:9,table:63,type:'unicast',yuhaiin:true,source:'required',ruleId:'tun-a',ruleName:'TUN A'},
  {destination:'203.0.113.0/24',interface:'utun8',interfaceIndex:9,table:63,type:'unicast',yuhaiin:true,source:'stale'},
  {destination:'0.0.0.0/0',interface:'utun8',interfaceIndex:9,table:6300,type:'unicast',yuhaiin:true,source:'forwarding',ruleId:'forward-lan',ruleName:'LAN devices'},
  {destination:'::/0',gateway:'fe80::1',interface:'eth0',interfaceIndex:2,table:254,metric:1024,type:'unicast',yuhaiin:false},
],rules:[
  {priority:0,family:2,selector:'all',table:255,yuhaiin:false},
  {priority:29000,family:2,selector:'from 192.168.20.0/24 iif eth1',table:6300,yuhaiin:true},
  {priority:30001,family:2,selector:'all',table:63,yuhaiin:true},
  {priority:32766,family:2,selector:'all',table:254,yuhaiin:false},
  {priority:30002,family:10,selector:'all',table:63,yuhaiin:true},
]};
const systemNetworkPreview=config=>config.routes.map(r=>({id:r.id,ipv4Routes:r.match.mode==='custom'?(r.match.includeCidrs||[]).length:r.match.mode==='global'?32:58,ipv6Routes:r.match.mode==='custom'?0:16,sample:[]}));
const systemNetworkStatus=()=>({state:'degraded',generation:7,appliedAt:Math.floor(Date.now()/1000)-30,routes:76,capabilities:sysnetCaps,
  rules:systemNetwork.routes.map(r=>r.id==='route-tailscale'?{id:r.id,state:'unavailable',error:'interface tailscale0 does not exist',ipv4Routes:0,ipv6Routes:0}
    :r.id==='route-dns'?{id:r.id,state:'unavailable',error:'the TUN inbound is not running',ipv4Routes:0,ipv6Routes:0}
    :r.id==='route-office'?{id:r.id,state:'conflict',interface:'wg0',interfaceIndex:5,ipv4Routes:1,ipv6Routes:0,conflicts:['10.10.0.0/16']}
    :{id:r.id,state:r.enabled?'active':'disabled',interface:'utun8',interfaceIndex:9,ipv4Routes:58,ipv6Routes:16}),
  forwarding:{state:'active',ipv4:systemNetwork.forwarding.ipv4,ipv6:systemNetwork.forwarding.ipv6,rules:systemNetwork.forwarding.rules.map(r=>({id:r.id,state:'active',ingress:r.ingressInterface,egress:'utun8'}))},
  required:[{inboundId:'tun-a',interface:'utun8',prefixes:['198.18.0.0/15']}],migrations:systemNetwork.migrations});
const inbounds=scenario==='empty'?[]:[{id:'inbound-local',name:'Local proxy',enabled:true,network:{type:'tcp_udp',tcp_udp:{host:'127.0.0.1:9002',udp:'enabled'}},transports:[],protocol:{type:'mixed',mixed:{username:'',password:''}}}];
if (scenario === 'utun') inbounds[0] = {id:'inbound-local',name:'macOS TUN',enabled:true,network:{type:'empty',empty:{}},transports:[],protocol:{type:'tun',tun:{name:'tun://utun8',mtu:1500,forceFakeIp:false,skipMulticast:true,autoFakeIpRoute:true,driver:'channel',portal:'172.19.0.1/30',portalV6:'fdfe:dcba:9876::1/126',routes:['0.0.0.0/0'],excludes:[],postUp:[],postDown:[],darwin:{experimentalBatch:false,batchSize:32,pendingPackets:32}}}};

const lists=[{id:'shared-websites',name:'Work websites',revision:1,type:'host',source:{type:'local',local:{lists:['example.invalid','*.work.example']}}}];
const rules=scenario==='empty'?[]:Array.from({length:35},(_,i)=>({rule:{id:`rule-${i}`,revision:1,name:i===0?'Work traffic':`Rule ${i}`,mode:'proxy',target:{type:'selector',id:'selector-work'},rules:[{type:'host',host:{list:'shared-websites'}}]},lists:[]}));
const bump=()=>{savedRevision++;};
const errorResponse=(message,status=400)=>HttpResponse.json({error:{message}},{status});
const upsert=(items,item)=>{const index=items.findIndex(value=>value.id===item.id);if(index<0)items.push(item);else items[index]=item;return item;};
const remove=(items,id)=>{const index=items.findIndex(value=>value.id===id);if(index>=0)items.splice(index,1);};
const references=(predicate)=>({items:rules.filter(draft=>predicate(draft.rule)).map(draft=>({kind:'rule',id:draft.rule.id,name:draft.rule.name}))});

const page = (items, request) => {
  const pageSize = Math.min(100, Math.max(1, Number(request.page_size || 12)));
  const index = Math.max(1, Number(request.page || 1));
  return { items: items.slice((index - 1) * pageSize, index * pageSize), page: { page: index, pageSize, total: items.length } };
};
function stream(event,payload,repeat=false){
  const encoder=new TextEncoder(); let timer;
  return new HttpResponse(new ReadableStream({start(controller){ const send=()=>controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`));send(); if(repeat) timer=setInterval(send,1000); else timer=setInterval(()=>controller.enqueue(encoder.encode(': heartbeat\n\n')),10000); },cancel(){clearInterval(timer);}}),{headers:{'Content-Type':'text/event-stream','Cache-Control':'no-cache'}});
}
if (scenario === 'lazy') resolverHosts = {hosts: Object.fromEntries(Array.from({length:10000}, (_, i) => [`host-${String(i).padStart(5,'0')}.example.invalid`, `192.0.2.${i%254+1}`]))};
// ?scenario=android previews the in-app WebView session: the platform API
// answers with synthetic device state (the real one is same-origin only).
const androidPreview=scenario.startsWith('android');
let androidVpnEnabled=scenario!=='android-off';
const androidStatus=()=>({platform:'android',core:{running:true,startedAt:Date.now()-3600000,port:50051,https:false,lanAccess:false},vpn:{enabled:androidVpnEnabled,inboundId:'tun',inboundStatus:'running',runtime:{state:androidVpnEnabled?'running':'stopped',inboundId:'tun',generation:3,applied:androidVpnEnabled?{mtu:9000,ipv4:'172.19.0.1',ipv4Prefix:24,ipv6:'fdfe:dcba:9876::1',ipv6Prefix:64,dns:['172.19.0.2'],routes:[],excludes:[],fakeIpRoutes:['198.18.0.0/15'],platformRevision:2}:undefined,reconfigurations:2,reconfigureFailures:0,lastSwitchMillis:84,startedAt:Date.now()-3500000,changedAt:Date.now()-3500000},authorization:{prepared:true,consent:true,alwaysOn:false,lockdown:false}}});
let androidSettings={values:{perApp:false,appBypass:false,appList:['org.example.mail'],routeProfile:'Default',mtuProfile:'jumbo',meteredMode:'follow',appendHTTPProxy:false,autoConnect:true,bootConnectPolicy:'last',notificationSpeed:true,coreBackgroundPolicy:'keep',trackUnderlyingNetwork:true,allowLan:false,processLookupMode:'auto',httpProxyPort:8188},restartRequired:['allowLan'],routeProfiles:['Default','China direct'],options:{mtuProfile:['standard','jumbo'],meteredMode:['follow','metered','unmetered'],coreBackgroundPolicy:['keep','stop'],bootConnectPolicy:['never','last','always'],processLookupMode:['auto','off']}};
const androidApps=Array.from({length:40},(_,i)=>({name:i===0?'Mail':`Example app ${i}`,packageName:i===0?'org.example.mail':`org.example.app${i}`,system:i%7===0}));
const androidHandlers=androidPreview?[
  http.get('/android/v1/capabilities',()=>HttpResponse.json({platform:'android',version:1,features:['vpn','settings','apps','routes','backup','update','privacy','logs'],session:true})),
  http.get('/android/v1/status',()=>HttpResponse.json(androidStatus())),
  http.post('/android/v1/vpn',async({request})=>{androidVpnEnabled=Boolean((await request.json()).enabled);return HttpResponse.json(androidStatus());}),
  http.get('/android/v1/settings',()=>HttpResponse.json(androidSettings)),
  http.put('/android/v1/settings',async({request})=>{androidSettings={...androidSettings,values:{...androidSettings.values,...await request.json()}};return HttpResponse.json(androidSettings);}),
  http.get('/android/v1/apps',()=>HttpResponse.json({apps:androidApps})),
  http.get('/android/v1/app',()=>HttpResponse.json({core:{version:'v2.0.0-preview',commit:'aaaaaaa'},app:{applicationId:'io.github.asutorufa.yuhaiin',versionName:'2.0.0',versionCode:200,commit:'bbbbbbb',updateTrack:'stable'}})),
  http.get('/android/v1/routes',()=>HttpResponse.json({active:'Default',profiles:[{name:'Default',preset:true,active:true,content:'0.0.0.0/0\n::/0'},{name:'China direct',preset:false,active:false,content:'0.0.0.0/1\n128.0.0.0/1'}]})),
  http.get('/android/v1/privacy',()=>HttpResponse.json({title:'Privacy policy',effectiveDate:'2026-01-01',sections:[{title:'VPN data',body:'Traffic stays on the device unless a configured node forwards it.'},{title:'Installed apps',body:'The app list is read only for per-app routing.'}],contactUrl:'https://example.invalid/contact',withdrawBody:'Withdrawing stops the VPN.',consents:{vpn:true,installedApps:true}})),
  http.get('/android/v1/update',()=>HttpResponse.json({channel:'stable',channels:['stable','beta'],checking:false,stage:'IDLE',progress:0,downloadedBytes:0,totalBytes:0,release:{version:'2.0.1',tag:'v2.0.1',notes:'Synthetic release notes.',publishedAt:'2026-11-01T00:00:00Z',assetSize:31457280},currentVersion:'2.0.0'})),
]:[];
// Outbound routing preview: Linux by default, ?scenario=darwin for macOS.
const systemNetworkOutbound=scenario==='darwin'?{
    platform:'darwin',state:'degraded',method:'IP_BOUND_IF / IPV6_BOUND_IF',protectionActive:true,egressMode:'bound',ownTuns:['utun5'],successes:0,failures:0,
    problems:['could not install the scoped default route on en5: permission denied'],
    egress:[{ipv6:false,interface:'en0',gateway:'192.168.2.1',prefix:'0.0.0.0/0'},{ipv6:true,interface:'en0',gateway:'fe80::8ac3:97ff:fe41:b927',prefix:'::/0'}],
    interfaces:[
      {name:'en0',index:11,type:'wifi',up:true,ownership:'system',addresses:['192.168.2.184/24','2001:db8:2::184/64'],gateway:'192.168.2.1',gatewayV6:'fe80::8ac3:97ff:fe41:b927',scoped:{state:'primary',gateway:'192.168.2.1'},scopedV6:{state:'primary',gateway:'fe80::8ac3:97ff:fe41:b927'}},
      {name:'en5',index:15,type:'ethernet',up:true,ownership:'system',addresses:['192.168.20.100/24'],scoped:{state:'failed',reason:'permission denied'}},
      {name:'bridge100',index:23,type:'bridge',up:true,ownership:'system',addresses:['10.211.55.2/24'],scoped:{state:'borrowed',link:true}},
      {name:'utun5',index:30,type:'tunnel',up:true,ownership:'yuhaiin',addresses:['172.19.0.1/24'],excluded:true},
    ]}:{
    platform:'linux',state:'active',method:'SO_MARK',mark:0x500,protectionActive:true,egressMode:'kernel',ownTuns:['tun0'],successes:1284,failures:0,
    rules:[{ipv6:false,priority:30001,selector:'not fwmark 0x500 lookup 63',table:63,state:'active'},{ipv6:true,priority:30002,selector:'not fwmark 0x500 lookup 63',table:63,state:'active'}],
    egress:[{ipv6:false,interface:'eth0',gateway:'192.168.1.1',prefix:'0.0.0.0/0'},{ipv6:true,interface:'eth0',gateway:'fe80::1',prefix:'::/0'}],
    interfaces:[
      {name:'eth0',index:2,type:'ethernet',up:true,ownership:'system',addresses:['192.168.1.20/24','2001:db8:1::20/64'],gateway:'192.168.1.1',gatewayV6:'fe80::1',defaultMetric:100},
      {name:'wlan0',index:3,type:'wifi',up:true,ownership:'system',addresses:['192.168.20.5/24'],gateway:'192.168.20.1',defaultMetric:600},
      {name:'wg0',index:5,type:'tunnel',up:true,ownership:'external',addresses:['10.8.0.2/32']},
      {name:'tun0',index:9,type:'tunnel',up:true,ownership:'yuhaiin',addresses:['172.19.0.1/30'],excluded:true},
    ]};
const worker=setupWorker(
  ...androidHandlers,
  http.post('/api/v2/backup/recovery/imports',()=>{
    if(scenario!=='reliability')return errorResponse('Synthetic import fixture is unavailable',404);
    // Synthetic browser data only; actual age verification is covered by the
    // backend's real HTTPS/systemd integration test.
    const item={id:crypto.randomUUID(),createdAt:new Date().toISOString(),expiresAt:new Date(Date.now()+1800000).toISOString(),size:1048576,sha256:'synthetic',state:'uploaded'};
    recoveryImports.push(item);return HttpResponse.json(item);
  }),
  http.get('/api/v2/management',()=>HttpResponse.json({authentication:'local-users'})),
  http.get('/api/v2/auth/setup',()=>HttpResponse.json({required:false,expiresAt:0})),
  http.get('/api/v2/auth/me',()=>HttpResponse.json(principal)),
  http.get('/api/v2/connections/events',()=>stream('connections_added',{connections})),
  http.get('/api/v2/tools/logs/v2',()=>stream('log',{log:Array.from({length:100},(_,i)=>`time=2026-10-03T10:00:00.000+08:00 level=INFO msg="Synthetic log ${i}" source=audit extra="${'long-field-'.repeat(12)}"`)},true)),
  http.post('/api/v2/rpc/:operation',async({params,request})=>{
    const p=await request.json(); const op=params.operation;
    if(scenario==='error' && ['connections.history','node.get','route.rule.get'].includes(op)) return HttpResponse.json({error:{message:'Synthetic upstream unavailable'}},{status:503});
    let result={};
    if(scenario==='reliability' && op==='backup.config.get')result=backupConfig;
    else if(scenario==='reliability' && op==='backup.config.put')result=backupConfig=structuredClone(p);
    else if(scenario==='reliability' && op==='backup.recovery.status'){
      if(recoveryStartedAt && Date.now()-recoveryStartedAt>1200)recoveryItems[0].state='local_ready';
      result={supported:true,items:recoveryItems};
    }
    else if(scenario==='reliability' && op==='backup.recovery.create'){
      if(!p.confirmMaintenance)return errorResponse('Maintenance confirmation required',400);
      recoveryStartedAt=Date.now();
      result={id:crypto.randomUUID(),backupId:crypto.randomUUID(),instanceId:'33333333-3333-4333-8333-333333333333',target:'local',state:'queued',createdAt:new Date().toISOString(),size:1048576,verification:'ciphertext_sha256',uploadAttempts:0,includesHistory:false};
      recoveryItems.unshift(result);
    }
    else if(scenario==='reliability' && op==='backup.recovery.retrieve'){
      if(!p.confirmDownload || !p.confirmReplace)return errorResponse('Retrieval consent required',400);
      const item=recoveryItems.find(item=>item.id===p.id);
      item.localState='present';item.retrieval='verified';item.retrievedAt=new Date().toISOString();result=item;
    }
    else if(scenario==='reliability' && op==='backup.recovery.verify'){
      if(!p.identity)return errorResponse('A private fixture identity is required',400);
      const item=recoveryItems.find(item=>item.id===p.id);item.archiveCheck='passed';
      result={completeInventory:true,files:[],id:item.backupId,instanceId:item.instanceId};
    }
    else if(scenario==='reliability' && op==='backup.recovery.delete'){
      if(!p.confirm)return errorResponse('Deletion confirmation required',400);
      recoveryItems=recoveryItems.filter(item=>item.id!==p.id);
    }
    else if(scenario==='reliability' && op==='backup.recovery.retry')recoveryItems.find(item=>item.id===p.id).state='verified';
    else if(scenario==='reliability' && op==='backup.recovery.imports')result=recoveryImports;
    else if(scenario==='reliability' && op==='backup.recovery.restore.status')result={result:recoveryRestoreResult};
    else if(scenario==='reliability' && op==='backup.recovery.import.preview'){
      if(!p.identity && !p.passphrase)return errorResponse('Private synthetic fixture input required',400);
      const item=recoveryImports.find(item=>item.id===p.id);
      if(!item)return errorResponse('Synthetic import not found',404);
      item.state='previewed';item.previewId=crypto.randomUUID();item.preview={runtime:{managementAuth:true,managementTLS:'files',workingDirectory:'/synthetic-deployment',listenAddress:'127.0.0.1:50051'},mode:p.mode,targetInstanceId:'33333333-3333-4333-8333-333333333333',instanceId:'33333333-3333-4333-8333-333333333333',manifest:{id:recoveryItems[0].backupId,instanceId:'33333333-3333-4333-8333-333333333333',build:{version:'synthetic-preview'},completeInventory:true,files:[]},files:[{path:'state.db',install:true,replace:true},{path:'management.db',install:true,replace:true},{path:'identity/native/'+('long-device-file-'.repeat(8))+'.json',install:true,replace:false}],warnings:['service_restart_required','revoked_credentials_may_be_restored','quota_and_usage_state_can_move_backwards']};result=item;
    }
    else if(scenario==='reliability' && op==='backup.recovery.import.activate'){
      const item=recoveryImports.find(item=>item.id===p.id);
      if(!item || p.confirmPreviewId!==item.previewId || p.confirmBackupId!==item.preview.manifest.id || p.confirmSourceInstanceId!==item.preview.manifest.instanceId || p.confirmTargetInstanceId!==item.preview.targetInstanceId || p.confirmResultInstanceId!==item.preview.instanceId || !p.confirmMaintenance || !p.confirmStartupChanges || !p.confirmSourceStopped || !p.confirmCredentialRevival) return errorResponse('Exact-preview restore consent required',400);
      item.state='activating';result=structuredClone(item);
      // UI admission must still display pending until it explicitly reads the
      // authoritative result. This fixture never stops or restores any service.
      recoveryRestoreResult={backupId:item.preview.manifest.id,transactionId:item.previewId,instanceId:item.preview.instanceId,recoveryPoint:'.recovery-point-'+item.previewId,state:'committed',adoptStartup:true,runtime:item.preview.runtime};
      recoveryImports=recoveryImports.filter(value=>value.id!==item.id);
    }
    else if(scenario==='reliability' && op==='backup.recovery.import.discard'){
      if(!p.confirm)return errorResponse('Discard confirmation required',400);
      recoveryImports=recoveryImports.filter(item=>item.id!==p.id);
    }
    else if(op==='gateway.workspace.get') result=gatewayWorkspace;
    else if(op==='gateway.status') result={revision:1,gateways:[{id:'gw-ads',enabled:true,requests:270405,blocked:186550,forwarded:83855,errors:4204,tlsFailures:32,protocolFailures:0,durationNs:270405*9023e6,lastOutbound:'Hysteria 2',filterReports:[{id:'easylist',accepted:41250,rejected:318,errors:[]}],upstreams:[]}]};
    else if(op==='gateway.statistics') result={gateways:[gatewayStatisticsFixture()]};
    else if(op==='gateway.statistics.reset') result={};
    else if(op==='nodes.groups') {
      const byGroup=new Map();
      for(const node of nodes){const name=node.group||'manual';const entry=byGroup.get(name)||{name,count:0,enabled:0};entry.count++;if(node.enabled)entry.enabled++;byGroup.set(name,entry);}
      result={items:[...byGroup.values()].sort((a,b)=>a.name.localeCompare(b.name))};
    }
    else if(op==='nodes.get') result=page(nodes.filter(n=>(!p.group||(n.group||'manual')===p.group)&&(!p.enabled_only||n.enabled)&&(!p.query||`${n.name} ${n.group}`.toLowerCase().includes(p.query.toLowerCase()))),p);
    else if(op==='node.get'){result=nodes.find(n=>n.id===p.id);if(!result)return errorResponse('Node no longer exists',404);}
    else if(op==='node.put'){ const index=nodes.findIndex(n=>n.id===p.id); if(index>=0) nodes[index]=p; result=p; }
    else if(op==='node.extra' && scenario==='l2tp') result={ [p.id==='node-1'?'l2tpv3':'l2tp']: {tunnel_prefixes:['10.89.0.2/24','fd89::2/64'],dns:['10.89.0.1'],auth:p.id==='node-1'?'':'mschap-v2',mtu:1400,local_session_id:4294967295,peer_session_id:200} };
    else if(op==='node.extra') result=p.id==='node-1'
      ? {globalprotect:{tunnel_prefix:'192.0.2.8/32',data_transport:'esp',dns:['192.0.2.1']}}
      : {openvpn:{tunnel_prefixes:['10.88.0.2/24','fd88::2/64'],dns:['10.88.0.1'],routes:['route 10.99.0.0 255.255.0.0'],cipher:'AES-256-GCM',gateway:'10.88.0.1',mtu:1400}};
    else if(op==='nodes.status') result={items:(p.ids||[]).filter(id=>nodes.some(node=>node.id===id)).map(id=>({id,state:'unknown',uploadBytes:'0',downloadBytes:'0',uploadBps:'0',downloadBps:'0',udpSentPackets:'0',udpRecvPackets:'0',tcpAttempts:'0',tcpConnections:'0',udpAttempts:'0',udpSessions:'0',pingAttempts:'0',failures:'0',activeTCP:0,activeUDP:0,lastSuccessAt:0,lastFailureAt:0,lastUsedAt:0,...(scenario==='reliability'?{trafficWindow:{at:Date.now(),windowMs:30000,uploadBps:'1024',downloadBps:'2048'},recentTcpDials:{windowMs:120000,sampleLimit:64,samples:4,failures:1,failureRate:.25},throughput:{direction:'download',at:Date.now()-10000,ok:true,target:'https://download.example.invalid/test',downloadMbps:80,bytes:8192,durationMs:100,samples:3},uploadThroughput:{direction:'upload',at:Date.now()-5000,ok:true,target:'https://upload.example.invalid/test',downloadMbps:0,uploadMbps:25,bytes:8192,durationMs:100,samples:2},throughputHistory:speedRecords.get(id)||[],protocol:{state:id==='node-1'?'authentication_failed':'configured',updatedAt:Math.floor(Date.now()/1000)}}:{})}))};
    else if(op==='nodes.selected') result={tcp:nodes.find(n=>n.id===selected.tcpId),udp:nodes.find(n=>n.id===selected.udpId)};
    else if(op==='nodes.select'){if(!nodes.some(n=>n.id===p.tcpId&&n.enabled)||!nodes.some(n=>n.id===p.udpId&&n.enabled))return errorResponse('Choose enabled nodes');selected=p;}
    else if(op==='node.use'){selected={tcpId:p.id,udpId:p.id};}
    else if(op==='node.delete'){remove(nodes,p.id);}
    else if(op==='node.close'){activeIds.delete(p.id);}
    else if(op==='node.latency')result={ok:true,latencyMs:36};
    else if(op==='node.speed'){
      if(p.direction==='upload'&&!p.allowUpload)return errorResponse('Explicit upload consent required',400);
      result={at:Date.now(),direction:p.direction||'download',target:p.url,ok:true,samples:1,bytes:p.maxBytes||8192,durationMs:20,downloadMbps:p.direction==='upload'?0:80,uploadMbps:p.direction==='upload'?25:0};
      speedRecords.set(p.id,[...(speedRecords.get(p.id)||[]),result].slice(-16));
      if(scenario==='reliability')window.__reliabilitySpeedTests=[...(window.__reliabilitySpeedTests||[]),structuredClone(p)];
    }
    else if(op==='nodes.import.preview'){
      try { const raw=JSON.parse(p.text); const items=Array.isArray(raw)?raw:[raw];result={items:items.map(node=>({...node,id:crypto.randomUUID(),name:node.name||'Imported node',enabled:true,origin:'manual',group:p.group||'manual'})),errors:[]}; }
      catch {result={items:[],errors:[{line:1,message:'This preview accepts canonical node JSON. Share-link parsing is covered by backend tests.'}]};}
    }
    else if(op==='nodes.active') result={items:nodes.filter(node=>activeIds.has(node.id))};
    else if(op==='nodes.post'){ if(p.name==='fail'&&!failedImports.has(p.id)){failedImports.add(p.id);return HttpResponse.json({error:{message:'Synthetic create failure'}},{status:500});} result=upsert(nodes,p); }
    else if(op==='connections') result={connections};
    else if(op==='connections.history') result={items:history};
    else if(op==='dns.history.list'){
      let items=dnsHistory.filter(item=>(!p.query||item.domain.includes(p.query)||(item.processName||'').toLowerCase().includes(p.query))&&(!p.domain||item.domain===p.domain||item.domain.endsWith('.'+p.domain))&&(!p.outcome||p.outcome.split(',').includes(item.outcome))&&(!p.queryType||item.queryType===p.queryType)&&(!p.sourceType||item.sourceType===p.sourceType)&&(!p.fakeipOnly||item.fakeip.returned)&&(!p.from||Date.parse(item.createdAt)>=p.from));
      const sortValue={domain:item=>item.domain,type:item=>item.queryType,result:item=>item.outcome,latency:item=>item.durationNs}[p.sortBy];
      if(sortValue) items=[...items].sort((a,b)=>{const x=sortValue(a),y=sortValue(b);return (x<y?-1:x>y?1:0)*(p.sortOrder==='asc'?1:-1)||b.id-a.id;});
      else if(p.sortOrder==='asc') items=[...items].reverse();
      const start=p.cursor?items.findIndex(item=>String(item.id)===p.cursor)+1:(Math.max(1,p.page||1)-1)*(p.limit||50); const page=items.slice(start,start+(p.limit||50));
      result={items:page,total:items.length,limit:p.limit||50,page:Math.max(1,p.page||1),nextCursor:start+page.length<items.length?String(page[page.length-1].id):undefined};
    }
    else if(op==='dns.history.get') result=dnsDetail(dnsHistory.find(item=>item.id===p.id)||dnsHistory[0]);
    else if(op==='dns.history.stats'){
      const items=dnsHistory.filter(item=>Date.parse(item.createdAt)>=(p.from||0)); const count=f=>items.filter(f).length;
      result={from:p.from,to:Date.now(),total:items.length,success:count(item=>['success','nxdomain','nodata'].includes(item.outcome)),failed:count(item=>!['success','nxdomain','nodata'].includes(item.outcome)),dropped:count(item=>item.outcome==='dropped'),timeout:count(item=>item.outcome==='timeout'),writeErrors:0,fakeip:count(item=>item.fakeip.returned),cacheHits:count(item=>item.cacheStatus==='hit'),cacheMisses:count(item=>item.cacheStatus==='miss'),avgLatencyNs:items.reduce((sum,item)=>sum+item.durationNs,0)/Math.max(1,items.length),
        recorder:{enabled:dnsHistorySettings.enabled,queueLength:0,queueCapacity:4096,persisted:items.length,recordsDropped:scenario==='dns-pressure'?1843:0,persistenceErrors:0,startedAt:new Date(Date.now()-86400000).toISOString()}};
    }
    else if(op==='dns.history.settings.get') result=dnsHistorySettings;
    else if(op==='dns.history.settings.put') result=dnsHistorySettings=structuredClone(p);
    else if(op==='dns.history.clear') { result={deleted:dnsHistory.length}; dnsHistory.length=0; }
    else if(op==='connections.failed_history') result={items:history.map((x,i)=>({host:x.connection.addr,protocol:'tcp',error:['dial tcp 203.0.113.7:443: i/o timeout','dial tcp 198.51.100.4:443: connect: connection refused','lookup missing.example.invalid: no such host','blocked by rule Blocklist'][i%4],process:'audit',time:x.time,failedCount:String((i%7)+1)}))};
    else if(op==='connections.total'){total+=1024;result={download:String(total),upload:String(total/2),counters:Object.fromEntries(connections.map((c,i)=>[c.id,{download:String(scenario.startsWith('connections')?(i+1)*1234567890123+total:total),upload:String(scenario.startsWith('connections')?(connections.length-i)*987654321123+total:total/2)}]))};}
    else if(op==='connections.telemetry') result=connectionTelemetryFixture(p.from,p.to);
    else if(op==='connections.statistics') result=connectionStatisticsFixture();
    else if(op==='connections.statistics.reset') result={};
    else if(op==='connections.traffic') result={interval:p.interval,items:[]};
    else if(op==='settings.get') result=settings;
    else if(op==='settings.put') result=(settings=p);
    else if(op==='tools.licenses') result=Object.fromEntries(['yuhaiin','android'].map(platform=>[platform,Array.from({length:platform==='yuhaiin'?60:20},(_,i)=>({name:`${platform} library ${i+1}`,license:'MIT',url:`https://example.invalid/library-${i+1}`,licenseUrl:`https://example.invalid/library-${i+1}/LICENSE`}))]));
    else if(op==='tools.interfaces') result={items:[]};
    else if(op==='route.rules.get') result=page(rules.filter(draft=>!p.query||draft.rule.name.toLowerCase().includes(p.query.toLowerCase())).map((draft,i)=>({...draft.rule,index:i+1,ruleCount:draft.rule.rules.length})),p);
    else if(op==='route.rule.get'){result=rules.find(draft=>draft.rule.id===p.id);if(!result)return errorResponse('Rule no longer exists',404);}
    else if(op==='route.rules.post'||op==='route.rule.put'){
      const current=rules.find(draft=>draft.rule.id===p.rule.id);
      if((current?.rule.revision||0)!==p.rule.revision)return errorResponse('Configuration changed; reload before saving',409);
      const privateLists=(p.lists||[]).filter(list=>!p.shareLists?.includes(list.id)).map(list=>({...list,ownerRuleId:p.rule.id}));
      for(const list of p.lists||[])if(p.shareLists?.includes(list.id))upsert(lists,{...list,ownerRuleId:'',revision:1});
      result={rule:{...p.rule,revision:(current?.rule.revision||0)+1},lists:privateLists};
      const index=rules.findIndex(draft=>draft.rule.id===result.rule.id);if(index<0)rules.push(result);else rules[index]=result;bump();
    }
    else if(op==='route.rule.delete'){const index=rules.findIndex(draft=>draft.rule.id===p.id);if(index>=0)rules.splice(index,1);bump();}
    else if(op==='route.rules.priority'){
      const source=rules.findIndex(draft=>draft.rule.id===p.source.id),target=rules.findIndex(draft=>draft.rule.id===p.target.id);
      if(p.operate==='exchange')[rules[source],rules[target]]=[rules[target],rules[source]];
      else{const [item]=rules.splice(source,1);const to=rules.findIndex(draft=>draft.rule.id===p.target.id);rules.splice(to+(p.operate==='insert_after'?1:0),0,item);}bump();
    }
    else if(op==='route.geoip.countries')result={codes:['CN','JP','US','LAN'],loaded:true};
    else if(op==='route.config.get')result=routeConfig;
    else if(op==='route.config.put'){if(p.revision!==routeConfig.revision)return errorResponse('Configuration changed; reload before saving',409);result=routeConfig={...p,revision:p.revision+1};bump();}
    else if(op==='route.activation')result={savedRevision,appliedRevision,runningConfig,ruleApplyAt:0,hostIndexRefreshAt:0,error:scenario==='apply-error'&&applyAttempts===1?'Synthetic preparation failure':''};
    else if(op==='route.apply'){if(scenario==='apply-error'&&++applyAttempts===1)return errorResponse('Synthetic preparation failure',500);appliedRevision=savedRevision;runningConfig=structuredClone(routeConfig);}
    else if(op==='route.lists.get')result=page(lists.map(list=>({...list,source:list.source.type,itemCount:list.source.local?.lists.length||0,errorCount:0,preview:list.source.local?.lists[0]||''})),p);
    else if(op==='route.list.get'){result=lists.find(list=>list.id===p.id);if(!result)return errorResponse('Shared matching data no longer exists',404);}
    else if(op==='route.lists.post'||op==='route.list.put'){const old=lists.find(list=>list.id===p.id);if((old?.revision||0)!==p.revision)return errorResponse('Configuration changed; reload before saving',409);result=upsert(lists,{...p,id:p.id||crypto.randomUUID(),revision:(old?.revision||0)+1});bump();}
    else if(op==='route.list.delete'){remove(lists,p.id);bump();}
    else if(op==='route.lists.config.get')result=listConfig;
    else if(op==='route.lists.config.put'){result=listConfig={...p,revision:p.revision+1};bump();}
    else if(op==='route.lists.activation')result={hostIndexRefreshAt:0};
    else if(op==='route.lists.refresh'){}
    else if(op==='route.registries.get'||op==='route.registries.catalogs')result={items:[]};
    else if(op==='route.rules.test')result={mode:'proxy',target:{type:'selector',id:'selector-work'},resolver:'dns-proxy',afterAddr:p.host,lists:['shared-websites'],listNames:{'shared-websites':'Work websites'},ips:['192.0.2.1'],matchResult:connections[0]?.matchHistory||[]};
    else if(op==='route.rules.block_history')result={dumpProcessEnabled:true,items:history.map((x,i)=>({host:x.connection.addr,protocol:'tcp',process:i%3?'audit':'',time:x.time,blockCount:String(i+1)}))};
    else if(scenario==='reliability' && op==='node.monitoring.get')result=monitoringStatus();
    else if(scenario==='reliability' && op==='node.monitoring.put'){monitoringConfig={...p,revision:p.revision+1};result=monitoringStatus();}
    else if(scenario==='reliability' && op==='outbound.selector.status')result=selectorStatus(p.id);
    else if(op==='outbound.selectors.get')result={items:selectors};
    else if(op==='outbound.selector.put'){const old=selectors.find(item=>item.id===p.id);if((old?.revision||0)!==p.revision)return errorResponse('Configuration changed; reload before saving',409);result=upsert(selectors,{...p,id:p.id||crypto.randomUUID(),revision:p.revision+1});}
    else if(op==='outbound.selector.references')result=references(rule=>rule.target?.type==='selector'&&rule.target.id===p.id);
    else if(op==='outbound.selector.delete'){remove(selectors,p.id);}
    else if(op==='resolver.query_types')result={types:['A','AAAA','CNAME','HTTPS','MX','NS','PTR','SOA','SRV','SVCB','TXT']};
    else if(op==='resolver.test')result={domain:p.domain.endsWith('.')?p.domain:p.domain+'.',queryType:p.queryType,elapsedMs:12.4,rcode:'NOERROR',truncated:false,records:p.domain==='fail.example'?[]:[{section:'answer',type:p.queryType,value:`${p.domain}. 300 IN ${p.queryType} ${({A:'192.0.2.1',AAAA:'2001:db8::1',TXT:'"synthetic record"',HTTPS:'1 . alpn="h2"',MX:'10 mail.example.invalid.'})[p.queryType]||'example.invalid.'}`}],error:p.domain==='fail.example'?'Synthetic DNS timeout':''};
    else if(op==='resolvers.get')result=page(resolvers,p);
    else if(op==='resolver.get'){result=resolvers.find(item=>item.id===p.id);if(!result)return errorResponse('Resolver no longer exists',404);}
    else if(op==='resolvers.post'||op==='resolver.put')result=upsert(resolvers,{...p,id:p.id||crypto.randomUUID()});
    else if(op==='resolver.delete'){remove(resolvers,p.id);}
    else if(op==='resolver.hosts.entries')result=page(Object.entries(resolverHosts.hosts).map(([host,target])=>({host,target})).filter(item=>!p.query||`${item.host} ${item.target}`.toLowerCase().includes(p.query.toLowerCase())).sort((a,b)=>a.host.localeCompare(b.host)),p);
    else if(op==='resolver.hosts.entry.get'){if(!(p.host in resolverHosts.hosts))return errorResponse('Host no longer exists',404);result={host:p.host,target:resolverHosts.hosts[p.host]};}
    else if(op==='resolver.hosts.entry.post'||op==='resolver.hosts.entry.put'){if(op.endsWith('post')&&p.host in resolverHosts.hosts)return errorResponse('Host already exists',409);if(op.endsWith('put')&&!(p.host in resolverHosts.hosts))return errorResponse('Host no longer exists',404);resolverHosts.hosts[p.host]=p.target;result=p;}
    else if(op==='resolver.hosts.entry.delete'){delete resolverHosts.hosts[p.host];}
    else if(op==='resolver.hosts.get')result=resolverHosts;
    else if(op==='resolver.hosts.put')result=resolverHosts=p;
    else if(op==='resolver.fakedns.get')result=fakeDNS;
    else if(op==='resolver.fakedns.put')result=fakeDNS=p;
    else if(op==='resolver.server.get')result=resolverServer;
    else if(op==='resolver.server.put')result=resolverServer=p;
    else if(op==='resolver.cache.get')result={items:[]};
    else if(op==='resolver.cache.delete')result={removed:0};
    else if(op==='inbound.capabilities')result={platform:scenario==='utun'?'darwin':'linux',protocols:['mixed','http','socks5','socks4a','redir','tproxy','tun','yuubinsya','hysteria2','ssh'],ssh:{serviceUID:1000,serviceGID:1000,root:false}};
    else if(op==='inbounds.get')result=page(inbounds,p);
    else if(op==='inbound.get'){result=inbounds.find(item=>item.id===p.id);if(!result)return errorResponse('Inbound no longer exists',404);}
    else if(op==='inbounds.post'||op==='inbound.put')result=upsert(inbounds,p);
    else if(op==='inbound.delete'){remove(inbounds,p.id);}
    else if(op==='inbounds.status')result={items:inbounds.map(item=>({id:item.id,name:item.name,enabled:item.enabled,status:item.enabled?'running':'disabled',changedAt:Date.now(),listeners:[{kind:item.protocol.type,state:item.enabled?'running':'disabled',listen:item.network.tcp_udp?.host,changedAt:Date.now()}],statistics:{acceptedStreams:'4',receivedPackets:'3',receivedPings:'0'}}))};
    else if(op==='inbound.events')result={items:[]};
    else if(op==='inbound.retry'){}
    else if(op==='systemNetwork.config.get')result=systemNetwork;
    else if(op==='systemNetwork.config.put'){systemNetwork={...p,migrations:systemNetwork.migrations};result={config:systemNetwork,status:systemNetworkStatus()};}
    else if(op==='systemNetwork.status')result=systemNetworkStatus();
    else if(op==='systemNetwork.interfaces')result=systemNetworkInterfaces;
    else if(op==='systemNetwork.routes')result=systemNetworkRoutes;
    else if(op==='systemNetwork.outbound')result=systemNetworkOutbound;
    else if(op==='systemNetwork.protection.get')result=protection;
    else if(op==='systemNetwork.protection.rules')result=protectionRules;
    else if(op==='systemNetwork.protection.put'){protection={...protection,desired:p,state:p.enabled?'protected':'disabled',effective:p.enabled};result=protection;}
    else if(op==='systemNetwork.preview')result={routes:systemNetworkPreview(p).reduce((n,r)=>n+r.ipv4Routes+r.ipv6Routes,0),rules:systemNetworkPreview(p)};
    else if(op==='inbounds.config.get')result=inboundConfig;
    else if(op==='inbounds.config.put')result=inboundConfig=p;
    else if(op==='subscriptions.get')result={items:subscriptions};
    else if(op==='share.feeds')result={items:shareFeeds};
    else if(op==='share.feed.create'){const feed={...p,id:'feed-'+Date.now(),token:shareToken(),createdAt:Math.floor(Date.now()/1000),updatedAt:Math.floor(Date.now()/1000),lastAccess:0,accessCount:0};shareFeeds.push(feed);result=feed;}
    else if(op==='share.feed.put'){const index=shareFeeds.findIndex(item=>item.id===p.id);if(index<0)return HttpResponse.json({error:{message:'share feed not found'}},{status:404});shareFeeds[index]={...shareFeeds[index],name:p.name,enabled:p.enabled,baseUrl:p.baseUrl,entries:p.entries,updatedAt:Math.floor(Date.now()/1000)};result=shareFeeds[index];}
    else if(op==='share.feed.delete'){const index=shareFeeds.findIndex(item=>item.id===p.id);if(index>=0)shareFeeds.splice(index,1);}
    else if(op==='share.feed.rotate'){const feed=shareFeeds.find(item=>item.id===p.id);if(feed)feed.token=shareToken();result=feed;}
    else if(op==='share.feed.preview')result=shareFeedPreview(p.entries);
    else if(op==='subscriptions.put'){for(const item of p.items){const index=subscriptions.findIndex(value=>value.name===item.name);if(index<0)subscriptions.push(item);else subscriptions[index]=item;}}
    else if(op==='subscriptions.delete'){for(const name of p.names){const index=subscriptions.findIndex(value=>value.name===name);if(index>=0)subscriptions.splice(index,1);}}
    else if(op==='subscriptions.update'){}
    else if(op==='tools.diagnostics')result={schemaVersion:1,host:p.host,platform:'linux',version:'preview',startedAt:new Date().toISOString(),durationMs:12,ipv6Enabled:true,checks:[],findings:[],tcpStacks:p.tcpOnly?[{scope:'inbound',inboundId:'tun',mtu:1492,statistics:{connections:36,memoryBytes:0,packetsIn:1090,packetsOut:1545,drops:3,retransmissions:2,rstSent:1,rstReceived:2,invalidInputDrops:3,rateLimitedDrops:0,outputAqmDrops:0,outputRejected:0,outputOverloadDrops:0,outputQueuedPackets:0,outputQueuedBytes:0},flows:Array.from({length:32},(_,i)=>({state:i%9===8?'CLOSE_WAIT':'ESTABLISHED',local:i%2?`[2001:2:0:1::${i}]:443`:`198.18.0.${i}:443`,remote:i%2?`[fde1:c1a7:488f:ffff::1]:${52900+i}`:`172.27.244.1:${52900+i}`,cwndBytes:15000+i*900,bytesInFlight:i%5?0:2900,srttMs:0.1+i%3/10,rtoMs:1000,pacingBytesPerSecond:150e6+i*7e6,lostBytes:i===3?1452:0,retransmissions:i===3?2:0,duplicateAcks:0,pathMss:i%2?1432:1452,retries:0,recovering:false,bbrMode:'STARTUP'}))}]:undefined,report:`Synthetic diagnostics for ${p.host}`};
    else if(op==='update.check')result={recovery:scenario==='reliability'?{enabled:true,supported:true,ready:protectedUpdateReady,reason:protectedUpdateReady?'ready':'configure_encrypted_backup'}:undefined,compatibility:{state:scenario==='reliability'?'migration_required':'compatible',reason:'synthetic-schema',currentConfiguration:23,targetConfiguration:scenario==='reliability'?24:23,currentManagement:5,targetManagement:5,databaseRecoveryRequired:scenario==='reliability'},channel:p.channel,supported:true,currentVersion:'v1.0.0',targetVersion:'v2.0.0',targetTag:'v2.0.0',prerelease:false,releaseUrl:'',releaseNotes:'Synthetic update',publishedAt:'',assetName:'preview',assetUrl:'',assetSha256:reviewedUpdateDigest,updateAvailable:true,reason:''};
    else if(op==='update.history')result={items:scenario==='reliability'?[{id:'synthetic-old-build',version:'legacy-no-schema-catalog',savedAt:'2026-10-27T00:00:00Z',size:1024,compatibility:{state:'unknown',reason:'history_manifest_unavailable',currentConfiguration:0,currentManagement:0,targetConfiguration:0,targetManagement:0,databaseRecoveryRequired:false}}]:[]};
    else if(op==='update.apply'){if(scenario==='reliability'&&(!p.confirmMaintenance||!p.confirmManualRecovery||p.expectedSha256!==reviewedUpdateDigest))return HttpResponse.json({error:{code:'consent_required',message:'Synthetic admission refused'}},{status:400});updateOperationId=p.operationId||'';updateStartedAt=Date.now();if(scenario==='update')sessionStorage.setItem('preview:updateStartedAt',String(updateStartedAt));}
    else if(op==='update.status'){
      const elapsed=updateStartedAt?Date.now()-updateStartedAt:0;
      if(updateStartedAt&&elapsed>=3000&&elapsed<4500)return HttpResponse.error();
      result={running:Boolean(updateStartedAt&&elapsed<1500),stage:elapsed>=1500&&elapsed<3000?'completed':updateStartedAt&&elapsed<1500?'downloading':'',progress:updateStartedAt&&elapsed<3000?100:0,bytesDownloaded:0,totalBytes:0,error:'',operation:protectedUpdateReady&&updateOperationId?{id:updateOperationId,phase:elapsed>=4500?'completed':elapsed<1500?'capturing':'starting',sourceSha256:'b'.repeat(64),targetSha256:reviewedUpdateDigest,backupJobId:'synthetic-job',backupId:'synthetic-update-point',startedAt:new Date(updateStartedAt).toISOString()}:undefined};
    }
    // Frontend OTA panel; the check waits a moment so its pending state is visible.
    else if(op==='frontend.status'||op==='frontend.check'){
      const build=(version)=>({version,buildNumber:Number(version.split('-')[2]),apiContract:1});
      const status={source:'downloaded',active:build('ui-v2-2000000000547-8f1ed6dd0fba'),embedded:build('ui-v2-2000000000544-38574a76b4cd'),installed:build('ui-v2-2000000000547-8f1ed6dd0fba'),capabilities:['ota','post-quantum.v1']};
      if(op==='frontend.check'){await new Promise(r=>setTimeout(r,900));result={status,release:{...build('ui-v2-2000000000552-0123456789ab'),url:'https://example.invalid/ui.zip',sha256:'a'.repeat(64),size:1048576},available:true,compatible:true};}
      else result=status;
    }
    else if(op==='info'){
      const elapsed=updateStartedAt?Date.now()-updateStartedAt:0;
      if(updateStartedAt&&elapsed>=3000&&elapsed<4500)return HttpResponse.error();
      result={version:scenario==='update'?(elapsed>=4500?'v2.0.0':'v1.0.0'):scenario==='ui-long'?'main-aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa':'UX preview',commit:elapsed>=4500?'bbbbbbbccccccccccccccccccccccccccccccccc':'aaaaaaabbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',buildTime:'2026-10-15T03:29:44Z',platform:'linux/amd64',os:'linux',goVersion:'go1.27',arch:'amd64',compiler:'gc',build:[]};
    }
    else return HttpResponse.json({error:{message:`Unmocked operation: ${op}`}},{status:501});
    return HttpResponse.json(result);
  }),
  http.all(/^https?:\/\/[^/]+\/api\//,()=>HttpResponse.json({error:{message:'Unmocked API blocked by audit harness'}},{status:501}))
);
await worker.start({quiet:true,onUnhandledRequest:'bypass',serviceWorker:{url:'/mockServiceWorker.js'}});
if (new URL(location.href).searchParams.has('gallery')) await import('/tests/msw/gallery.tsx');
else await import('/src/main.tsx');
