# Film frames -> looping mp4 for home and mine page, desktop and phone, plus posters
import subprocess,numpy as np,glob; from PIL import Image,ImageDraw,ImageFilter
F=sorted(glob.glob('art/film/f*.png')); N=len(F); m0=Image.open('art/film/mine000.png').convert('RGB'); W,H=m0.size; X=(680,1528)
cx,cy,r=W*.46095,H*.70995,W*.0863/2/.79*1.0
mk=Image.new('L',(W,H),0); ImageDraw.Draw(mk).ellipse((cx-r,cy-r,cx+r,cy+r),fill=255); mk=mk.filter(ImageFilter.GaussianBlur(1.2))
def enc(o,w): return subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{w}x{H}','-r','20','-i','-','-c:v','libx264','-crf','23','-preset','slow','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-vf','scale=out_color_matrix=bt709','-movflags','+faststart','-an',o],stdin=subprocess.PIPE)
P={'world':enc('web/art/world.mp4',W),'worldm':enc('web/art/worldm.mp4',X[1]-X[0]),'mine':enc('web/art/mine.mp4',W),'minem':enc('web/art/minem.mp4',X[1]-X[0])}
for i,f in enumerate(F):
    a=Image.open(f).convert('RGB'); b=Image.composite(m0,a,mk)
    for n,im in (('world',a),('mine',b)):
        c=im.crop((X[0],0,X[1],H)); P[n].stdin.write(im.tobytes()); P[n+'m'].stdin.write(c.tobytes())
        if i==0: im.save(f'web/art/{n}.jpg',quality=86,progressive=True); c.save(f'web/art/{n}m.jpg',quality=84,progressive=True)
for p in P.values(): p.stdin.close(); p.wait()
print(N)
