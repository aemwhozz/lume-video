"""Analyse reduced visual samples. All audio and transcription are handled separately."""
import json
import os
from pathlib import Path
import subprocess
import sys
from statistics import median

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ff, src, folder, begin, length, rate = sys.argv[1:]
folder = Path(folder)
begin, length, rate = map(float, (begin, length, rate))
web = src == '-'
if web:
    stamps = json.loads((folder / 'samples.json').read_text(encoding='utf-8'))
    def get(i):
        with Image.open(folder / ('sample-%04d.jpg' % i)) as im:
            return im.convert('RGB')
    raw = np.array([np.asarray(get(i).resize((96, 54))) for i in range(len(stamps))])
else:
    def ffmpeg(*args):
        return subprocess.check_output([ff, '-v', 'error', '-nostdin', '-y', *map(str, args)])
    def read(at):
        return ('-ss', at, '-protocol_whitelist', 'file,pipe', '-i', src, '-an', '-sn', '-dn')
    frames = ffmpeg(*read(begin), '-t', length, '-vf',
                    'fps=%g,scale=96:54:flags=area' % rate, '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-')
    raw = np.frombuffer(frames, dtype=np.uint8).reshape((-1, 54, 96, 3))
    stamps = [round(begin + i / rate, 3) for i in range(len(raw))]
    def get(i):
        import io
        data = ffmpeg(*read(stamps[i]), '-vf', 'scale=960:960:force_original_aspect_ratio=decrease',
                      '-frames:v', 1, '-vcodec', 'png', '-f', 'image2pipe', '-')
        return Image.open(io.BytesIO(data)).convert('RGB')

if not len(stamps):
    raise ValueError('Sem imagens no intervalo indicado.')
def rgb_delta(a, b):
    return np.abs(a.astype(np.int16) - b).mean() / 255
delta = [0.] + [rgb_delta(a,b) for a,b in zip(raw[:-1], raw[1:])]
# Compare each change to motion on either side. A hard cut can occupy only
# a small UI panel, so the score combines a global and a spatial measure.
def spatial(a,b):
    d = np.abs(a.astype(np.int16) - b).mean(axis=2)
    blocks = d.reshape(6,9,8,12).mean(axis=(1,3))
    return float(np.percentile(blocks,90)) / 255
score = [0.] + [.6*d + .4*spatial(a,b) for d,a,b in zip(delta[1:],raw[:-1],raw[1:])]
edges = [0]
if not web:
    for i, v in enumerate(score):
        window = score[max(i-5,0):i] + score[i+1:i+6]
        if (v >= max(.064, median(window or [0]) * 2.8)
                and v == max(score[max(i-1,0):i+2])
                and i - edges[-1] >= rate * .27 and len(score)-i >= rate*.18):
            edges.append(i)
bounds = edges + [len(raw)]
end = round(begin+length,3)
cuts = [{'at':stamps[i], 'score':round(score[i],3)} for i in edges[1:]]
spans = [{'start':stamps[a], 'end':stamps[b] if b<len(raw) else end,
          'motion':round(float(np.mean(delta[a+1:b])),4) if b>a+1 else 0}
         for a,b in zip(bounds,bounds[1:])]
# Include the hook, last frame, candidate shot centres, and regular samples.
limit = 24
if web:
    indices = list(range(len(stamps)))
else:
    centres = [(a+b-1)//2 for a,b in zip(bounds,bounds[1:])]
    indices = {0, max(0,len(raw)-2)}
    for k in np.linspace(0,len(centres)-1,min(len(centres),limit-2)).round().astype(int):
        indices.add(centres[k])
    for k in sorted(range(len(score)), key=lambda i: score[i], reverse=True):
        if len(indices)>=limit or score[k]<.04:
            break
        if min(abs(j-k) for j in indices)>rate*.38:
            indices.add(k)
    target = min(limit,len(raw),max(len(indices),round(length/2)+3,6))
    while len(indices)<target:
        index = max(range(len(raw)), key=lambda i:min(abs(j-i) for j in indices))
        indices.add(index)
    indices = sorted(indices)

colors = Image.fromarray(raw[::max(1,len(raw)//200)].reshape(-1,96,3)).quantize(colors=6)
pal = colors.getpalette()
palette = [{'color':'#%02x%02x%02x'%tuple(pal[i*3:i*3+3]),'share':round(n/(colors.width*colors.height),3)}
           for n,i in sorted(colors.getcolors(), reverse=True)]
pixels = raw[::max(1,len(raw)//144)].reshape(-1,3)
intensity = pixels.astype(np.float32) @ np.array([.2126,.7152,.0722])
def tone(percentile):
    return '#%02x%02x%02x'%tuple(pixels[np.argmin(np.abs(intensity - np.percentile(intensity,percentile)))])
tonal = {'shadows':tone(4), 'mid':tone(50), 'highlights':tone(99.8)}
preview = get(indices[0])
portrait = preview.width < preview.height
cw,ch = (255,428) if portrait else (420,245)
cols = min(5 if portrait else 3,len(indices))
rows = (len(indices)+cols-1)//cols
bg = '#111215'
page = Image.new('RGB',(cols*cw+40,rows*(ch+44)+102),bg)
draw = ImageDraw.Draw(page)
def font(px):
    for filename in ('segoeui.ttf','DejaVuSans.ttf','/System/Library/Fonts/Helvetica.ttc'):
        try:
            return ImageFont.truetype(filename,px)
        except OSError:
            pass
    return ImageFont.load_default()
draw.text((27,23),'NOONCUT     /     ESTUDO VISUAL',font=font(24),fill='#f7f4ee')
for i,c in enumerate(palette):
    x=page.width-26-34*(len(palette)-i)
    if x<380:
        continue
    draw.rectangle((x,31,x+32,49),c['color'])
samples = []
for j,i in enumerate(indices):
    im = get(i)
    filename = 'frame-%03d.jpg'%j
    im.save(folder / filename,quality=94)
    im.thumbnail((cw-16,ch-6),Image.Resampling.LANCZOS)
    x=20+(j%cols)*cw
    y=82+(j//cols)*(ch+44)
    page.paste(im,(x+(cw-im.width)//2,y+(ch-im.height)//2))
    s=stamps[i]
    draw.text((x+9,y+ch+2),'%02d:%05.2f'%(s//60,s%60),font=font(18),fill='#ece1cb')
    px=raw[i].astype(np.float32) @ np.array([.2126,.7152,.0722])
    samples.append({'at':s,'file':filename,'meanLuma':round(px.mean()/255,3),
                    'lumaRange':round((np.percentile(px,95)-np.percentile(px,5))/255,3),
                    'change':round(score[i],4)})
page.save(folder/'contact.jpg',quality=91)
rhythm=None if web else round(median([x['end']-x['start'] for x in spans]),3)
print(json.dumps(dict(samples=samples,palette=palette,tonal=tonal,cutCandidates=[] if web else cuts,
                      shots=[] if web else spans,medianShotSeconds=rhythm,
                      sampled=len(raw),sampleFPS=None if web else rate)))
