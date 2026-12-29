"""No external URLs. Inspect user-provided identity assets or measure an audio file."""
import json, re, subprocess, sys, hashlib, io, os
from pathlib import Path
ff=Path(sys.executable).parents[2]/"bin"/"ffmpeg.exe" if sys.platform=="win32" else "ffmpeg"

def decode(f, *ops):
    return subprocess.check_output([str(ff),"-nostdin","-v","error","-protocol_whitelist","file,pipe","-i",str(f),*ops,"pipe:1"])

def music(f):
    os.environ.setdefault('NUMBA_CACHE_DIR',str(f.resolve().parent.parent/'cache'/'numba'))
    import numpy as np
    import librosa
    pcm=decode(f,"-ac","1","-ar","22050","-f","f32le")
    y=np.frombuffer(pcm,dtype="<f4")
    tempo,frames=librosa.beat.beat_track(y=y,sr=22050,hop_length=256,trim=False)
    times=librosa.frames_to_time(frames,sr=22050,hop_length=256)
    return dict(bpm=round(float(np.atleast_1d(tempo)[0]),2),beats=[round(float(t),4) for t in times],
                seconds=round(len(y)/22050,3),method="librosa",review="Confirma o primeiro tempo e a possibilidade de metade ou dobro do BPM.")

def palette(im):
    im.thumbnail((320,320))
    rgb=im.convert("RGBA")
    px=[(r,g,b) for r,g,b,a in rgb.get_flattened_data() if a>230]
    if not px:return []
    from PIL import Image
    x=Image.new("RGB",(len(px),1));x.putdata(px)
    return ['#%02x%02x%02x'%c for n,c in sorted(x.quantize(6).convert("RGB").getcolors(),reverse=True)]

def brand(folder,ref,logo,font):
    from PIL import Image
    from fontTools.ttLib import TTFont
    from pypdf import PdfReader
    Image.MAX_IMAGE_PIXELS=32000000
    files=[];attached={}
    for f in sorted(folder.rglob('*')):
        if not f.is_file() or f.is_symlink() or not f.resolve().is_relative_to(folder.resolve()):continue
        key=f.relative_to(folder).as_posix()
        ext=f.suffix.lower()
        entry=dict(source=key)
        try:
            if ext in {'.png','.jpg','.webp','.jpeg'}:
                im=Image.open(f)
                if key==logo:
                    stream=io.BytesIO();im.convert("RGBA").save(stream,format="PNG");attached['logo']=(stream.getvalue(),'.png')
                entry['estimated']=palette(im)
            elif ext in {'.mp4','.mov','.mkv','.webm'}:
                im=Image.open(io.BytesIO(decode(f,'-frames:v','1','-vf','scale=480:-2','-f','image2pipe','-vcodec','png')))
                entry['first_frame_estimate']=palette(im)
                cmd=[str(ff),'-nostdin','-hide_banner','-loglevel','info','-protocol_whitelist','file,pipe','-i',str(f),'-an','-t','90','-vf',r"scale=320:-2,select=gt(scene\,0.33),showinfo",'-f','null','-']
                output=subprocess.run(cmd,stderr=subprocess.PIPE,check=True).stderr.decode('utf-8','replace')
                entry['candidate_cuts_sec']=[float(x) for x in re.findall(r'pts_time:([\d.]+)',output)][:90]
            elif ext in {'.woff2','.woff','.ttf','.otf'}:
                fn=TTFont(f)
                entry['font']=fn['name'].getDebugName(1)
                if key==font:
                    if 'OS/2' in fn and fn['OS/2'].fsType&2:raise ValueError("Incorporação restrita")
                    stream=io.BytesIO();fn.flavor='woff2';fn.save(stream);attached['font']=(stream.getvalue(),'.woff2')
            elif ext in {'.pdf','.txt','.md','.css','.json','.svg','.yaml','.yml'}:
                if f.stat().st_size>48000000:raise ValueError("Documento demasiado grande")
                text='\n'.join((p.extract_text() or '')[:12000] for p in PdfReader(f).pages[:40]) if ext=='.pdf' else f.read_text('utf-8-sig',errors='replace')[:750000]
                entry['declared']=sorted(set(x.lower() for x in re.findall(r'#[a-fA-F0-9]{6}\b',text)))
                entry['font_mentions']=re.findall(r'(?i)(?:font[- ]?family|typeface|tipografia|headingFont|bodyFont)["\s:=]+([^;\n}]{1,100})',text)[:12]
                if ext not in {'.svg'}:entry['excerpt']=text[:1800]
            else:continue
            files.append(entry)
        except Exception as e:
            files.append(dict(source=key,error=str(e)[:180]))
    result=dict(sources=files,assets={},review="Cores estimadas precisam de confirmação. Confirma variantes, áreas de proteção, direitos das fontes e texto.")
    for k,(data,suffix) in attached.items():
        n='brand-'+hashlib.sha256(data).hexdigest()[:16]+suffix
        dest=ref/n
        if not dest.exists():dest.write_bytes(data)
        result['assets'][k]=n
    if (logo and 'logo' not in attached) or (font and 'font' not in attached):raise ValueError("Verifica a fonte ou logótipo, caminho relativo, formato e licença.")
    return result

if __name__=='__main__':
    op,source,*args=sys.argv[1:]
    if op=='music':out=music(Path(source))
    else:out=brand(Path(source),Path(args[0]),*args[1:])
    print(json.dumps(out,ensure_ascii=True))
