R(){ python3 art/scene.py "$@" 2>&1 | grep -E "FACE|Error:|, line "; echo "done $(date +%T) $*"; }
R mode=card w=1040 h=880 spp=20 cx=0 cy=-17 cz=8 tx=0 ty=0 tz=1.3 lens=52 shift=0 out=art/out/card.png
R mode=pot w=1920 h=1200 spp=18 cx=-1.6 cy=-18 cz=8.5 tx=-1.6 ty=0 tz=1.9 lens=42 shift=0 out=art/out/pot.png
R mode=mine w=1000 h=1000 spp=18 cx=4.4 tx=4.4 cy=-29 cz=17 ty=1.5 lens=44 fx=7.6 fy=-7.4 fs=1.5 shift=.035 out=art/out/minephone.png
R mode=mine w=3000 h=1034 spp=18 cx=1.8 tx=1.8 cy=-30 cz=16 ty=2 lens=26.2 fx=10.6 fy=-6.2 fs=1.75 shift=.0414 out=art/out/mine.png
P="mode=pfp w=1000 h=1000 spp=40 cx=-.75 cy=-7.2 cz=3.0 tx=.0 ty=0 tz=2.5 lens=90 shift=0"
R $P out=art/out/pfp-a.png
R $P bg=#FFFFFF out=art/out/pfp-b.png
R $P bg=#2457FF out=art/out/pfp-c.png
R mode=banner w=2500 h=1000 spp=16 cx=5 tx=5 cy=-30 cz=16 ty=2 lens=30 shift=.05 out=art/out/banner.png
echo ALLDONE
