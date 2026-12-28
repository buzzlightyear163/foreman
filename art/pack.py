from PIL import Image; import os
def s(a,b,crop=None,size=None,q=84):
    if not os.path.exists('art/out/'+a): return print('missing',a)
    i=Image.open('art/out/'+a).convert('RGB'); i=i.crop(crop) if crop else i; i=i.resize(size,Image.LANCZOS) if size else i; i.save('web/art/'+b,quality=q,progressive=True)
s('card.png','card.jpg',None,(780,660)); s('pot.png','pot.jpg'); s('mine.png','mine.jpg',q=86); s('minephone.png','minephone.jpg',(0,115,1000,895))
s('pot.png','potd.jpg',(640,60,1920,1200))
