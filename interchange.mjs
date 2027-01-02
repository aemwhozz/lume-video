import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {check} from './core.mjs';

const xml=s=>String(s).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\ufffe\uffff]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&apos;");
const head='<?xml version="1.0" encoding="UTF-8"?>\n';
const url=(root,c)=>root?pathToFileURL(path.join(root,'media',c.file)).href:'media/'+c.file;
const stamp=(n,fps)=>n%fps?n+'/'+fps+'s':n/fps+'s';
const join=(items,fn)=>items.map(fn).join('\n');

export function validateTimeline(t){
 const files=new Set(),lanes=new Set();
 check([24,25,30,50,60].includes(t.fps)&&[t.width,t.height,t.frames].every(n=>Number.isSafeInteger(n)&&n>0),'Formato de sequência inválido.');
 check(t.tracks[0]?.lane===0,'Falta a pista principal.');
 for(const tr of t.tracks){
  check(Number.isInteger(tr.lane)&&!lanes.has(tr.lane)&&tr.kind===(tr.lane<0?'Audio':'Video')&&tr.clips.length,'Pista inválida.');
  lanes.add(tr.lane);let end=0;
  for(const c of tr.clips){
   check(/^[a-z0-9_-]+\.(mov|wav)$/.test(c.file)&&!files.has(c.file)&&c.file.endsWith(tr.kind==='Audio'?'.wav':'.mov'),'Ficheiro de pista inválido.');
   files.add(c.file);
   check([c.at,c.inPoint,c.frames,c.length].every(Number.isSafeInteger)&&c.inPoint>=0&&c.frames>0&&c.inPoint+c.frames<=c.length,'Intervalo de origem inválido.');
   check(c.at>=end&&(tr.lane!==0||c.at===end)&&c.at+c.frames<=t.frames,'Descontinuidade num plano.');
   end=c.at+c.frames;
  }
  if(tr.lane===0)check(end===t.frames,'Duração da sequência incorreta.');
 }
 for(const x of t.transitions||[]){
  check([x.frame,x.frames,x.before].every(Number.isSafeInteger)&&x.frames>0&&x.before>=0&&x.before<=x.frames,'Invalid transition.');
  if(x.rendered)continue;
  const clips=t.tracks[0].clips,i=clips.findIndex(c=>c.at===x.frame+x.before),a=clips[i-1],b=clips[i];
  check(i>0&&b.inPoint>=x.before&&a.inPoint+a.frames+x.frames-x.before<=a.length,'Not enough media for a transition.');
 }
 check(t.markers.every(m=>Number.isInteger(m.frame)&&m.frame>=0&&m.frame<t.frames),'Marcador fora do corte.');
}

// Native transitions by the frame where the picture track cuts.
const dissolves=t=>new Map((t.transitions||[]).filter(x=>!x.rendered).map(x=>[x.frame+x.before,x]));

// A null root means a relative reference inside an OTIOZ archive.
export function otio(t,root){
 const time=value=>({OTIO_SCHEMA:'RationalTime.1',rate:t.fps,value});
 const range=(start,length)=>({OTIO_SCHEMA:'TimeRange.1',start_time:time(start),duration:time(length)});
 const node=(type,name,fields)=>({OTIO_SCHEMA:type,name,metadata:{},source_range:null,effects:[],markers:[],enabled:true,...fields});
 const native=dissolves(t);
 const tracks=t.tracks.map(track=>{
  const children=[];let at=0;
  const gap=end=>{if(end>at)children.push(node('Gap.1','',{source_range:range(0,end-at)}))};
  for(const c of track.clips){
   gap(c.at);
   const x=track.lane===0&&native.get(c.at);
   if(x)children.push({OTIO_SCHEMA:'Transition.1',name:'Cross Dissolve',metadata:{},transition_type:'SMPTE_Dissolve',in_offset:time(x.before),out_offset:time(x.frames-x.before)});
   const media={OTIO_SCHEMA:'ExternalReference.1',name:c.file,target_url:url(root,c),metadata:{},available_range:range(0,c.length)};
   children.push(node('Clip.2',c.name,{source_range:range(c.inPoint,c.frames),media_references:{DEFAULT_MEDIA:media},active_media_reference_key:'DEFAULT_MEDIA'}));
   at=c.at+c.frames;
  }
  gap(t.frames);
  return node('Track.1',track.name,{kind:track.kind,children});
 });
 const markers=t.markers.map(m=>({OTIO_SCHEMA:'Marker.2',metadata:{},color:'YELLOW',name:m.text,marked_range:range(m.frame,1)}));
 return {OTIO_SCHEMA:'Timeline.1',name:t.name,global_start_time:time(0),metadata:{Nooncut:{width:t.width,height:t.height,fps:t.fps}},tracks:node('Stack.1','tracks',{children:tracks,markers})};
}

export function fcpxml(t,root){
 const time=n=>stamp(n,t.fps);
 const refs=new Map(),native=dissolves(t);
 const resources=join(t.tracks,tr=>join(tr.clips,c=>{
  const id='r'+(refs.size+2);refs.set(c,id);
  const info=tr.kind==='Video'?'hasVideo="1" videoSources="1" format="r1"':'hasAudio="1" audioSources="1" audioChannels="2" audioRate="48000"';
  return '<asset id="'+id+'" name="'+xml(c.file)+'" start="0s" duration="'+time(c.length)+'" '+info+'><media-rep kind="original-media" src="'+xml(url(root,c))+'"/></asset>';
 }));
 const attrs=(c,at)=>'ref="'+refs.get(c)+'" name="'+xml(c.name)+'" offset="'+time(at)+'" start="'+time(c.inPoint)+'" duration="'+time(c.frames)+'"';
 const spine=join(t.tracks[0].clips,c=>{
  const inside=n=>c.at<=n&&n<c.at+c.frames;
  const toLocal=n=>c.inPoint+n-c.at;
  const connected=join(t.tracks.slice(1),tr=>join(tr.clips.filter(x=>inside(x.at)),x=>{
   const role=tr.kind==='Audio'?' audioRole="'+(tr.lane===-2?'music':'dialogue')+'"':'';
   return '<asset-clip lane="'+tr.lane+'" '+attrs(x,toLocal(x.at))+role+'/>';
  }));
  const markers=join(t.markers.filter(m=>inside(m.frame)),m=>'<marker start="'+time(toLocal(m.frame))+'" duration="'+time(1)+'" value="'+xml(m.text)+'"/>');
  const x=native.get(c.at);
  return (x?'<transition name="Cross Dissolve" offset="'+time(x.frame)+'" duration="'+time(x.frames)+'"/>\n':'')+'<asset-clip '+attrs(c,c.at)+'>\n'+connected+markers+'\n</asset-clip>';
 });
 return head+'<!DOCTYPE fcpxml>\n<fcpxml version="1.9">\n<resources>\n<format id="r1" frameDuration="'+time(1)+'" width="'+t.width+'" height="'+t.height+'" fieldOrder="progressive"/>\n'+resources+
  '\n</resources>\n<library><event name="Nooncut"><project name="'+xml(t.name)+'"><sequence format="r1" duration="'+time(t.frames)+'" tcStart="0s" tcFormat="NDF" audioLayout="stereo" audioRate="48k"><spine>\n'+spine+'\n</spine></sequence></project></event></library>\n</fcpxml>\n';
}

export function premiere(t,root){
 const rate='<rate><timebase>'+t.fps+'</timebase><ntsc>FALSE</ntsc></rate>';
 const tc='<timecode>'+rate+'<string>00:00:00:00</string><frame>0</frame><displayformat>NDF</displayformat></timecode>';
 const visual='<samplecharacteristics>'+rate+'<width>'+t.width+'</width><height>'+t.height+'</height><anamorphic>FALSE</anamorphic><pixelaspectratio>square</pixelaspectratio><fielddominance>none</fielddominance></samplecharacteristics>';
 const audio='<samplecharacteristics><depth>24</depth><samplerate>48000</samplerate></samplecharacteristics>';
 const native=dissolves(t);
 const effect='<effect><name>Cross Dissolve</name><effectid>Cross Dissolve</effectid><effectcategory>Dissolve</effectcategory><effecttype>transition</effecttype><mediatype>video</mediatype></effect>';
 let id=0;
 function tracks(kind){
  const sound=kind==='Audio';
  return join(t.tracks.filter(tr=>tr.kind===kind),tr=>{
   const items=join(tr.clips,c=>{
    const num=++id,info=sound?'<audio>'+audio+'<channelcount>2</channelcount></audio>':'<video>'+visual+'</video>';
    const src='<file id="file-'+num+'"><name>'+xml(c.file)+'</name><pathurl>'+xml(url(root,c))+'</pathurl>'+rate+'<duration>'+c.length+'</duration>'+tc+'<media>'+info+'</media></file>';
    // An edge under a transition is written as -1, and in/out then include the overlap.
    const head=tr.lane===0&&native.get(c.at),tail=tr.lane===0&&native.get(c.at+c.frames);
    const joint=head?'<transitionitem><start>'+head.frame+'</start><end>'+(head.frame+head.frames)+'</end><alignment>center</alignment>'+rate+effect+'</transitionitem>':'';
    return joint+'<clipitem id="clipitem-'+num+'"'+(sound?' premiereChannelType="stereo"':'')+'><name>'+xml(c.name)+'</name><enabled>TRUE</enabled><duration>'+c.length+'</duration>'+rate+
     '<start>'+(head?-1:c.at)+'</start><end>'+(tail?-1:c.at+c.frames)+'</end><in>'+(c.inPoint-(head?head.before:0))+'</in><out>'+(c.inPoint+c.frames+(tail?tail.frames-tail.before:0))+'</out>'+src+
     (sound?'<sourcetrack><mediatype>audio</mediatype><trackindex>1</trackindex></sourcetrack>':'')+'</clipitem>';
   });
   return '<track'+(sound?' premiereTrackType="Stereo"':'')+'><name>'+xml(tr.name)+'</name>\n'+items+'\n<enabled>TRUE</enabled><locked>FALSE</locked></track>';
  });
 }
 const markers=join(t.markers,m=>'<marker><name>'+xml(m.text)+'</name><in>'+m.frame+'</in><out>'+(m.frame+1)+'</out></marker>');
 return head+'<!DOCTYPE xmeml>\n<xmeml version="5"><sequence id="sequence-1"><name>'+xml(t.name)+'</name><duration>'+t.frames+'</duration>'+rate+tc+
  '<media><video><format>'+visual+'</format>\n'+tracks('Video')+'\n</video><audio><numOutputChannels>2</numOutputChannels><format>'+audio+'</format>\n'+tracks('Audio')+'\n</audio></media>\n'+markers+'\n</sequence></xmeml>\n';
}
