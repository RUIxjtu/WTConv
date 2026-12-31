"""Render an annotated silent results film from the locally measured curves."""
import json, os, subprocess
from pathlib import Path
from functools import lru_cache
from PIL import Image, ImageDraw, ImageFont
import imageio_ffmpeg

assets=Path(__file__).resolve().parents[1]/'assets'
rows=json.loads((assets/'results.js').read_text().split(' = ')[1].strip(';\n'))['rows']
font=os.getenv('CJK_FONT','/System/Library/Fonts/Hiragino Sans GB.ttc')
fps=24
blue='#91b9ff'
lime='#d5ff68'
soft='#a6b6d1'
white='#ffffff'
@lru_cache(None)
def face(n):
    return ImageFont.truetype(font,n)

scenes=[
 (0,'一个 3×3 卷积，能看多远？','学习 13×13 高斯滤波时，3×3 卷积只能利用中心九个位置。'),
 (3,'加入一级小波分解','覆盖边长变为 6。输入右移奇数个像素时，输出出现偏差。'),
 (4,'二级分解把覆盖范围扩到 12×12','右移 4 或 8 像素时，采样网格重新对齐，平移误差接近零。'),
 (5,'三级分解继续扩大覆盖范围','相对均方误差只降低约 0.15 个百分点，小于各组的样本标准差。'),
 (2,'直接使用与目标同尺寸的卷积','13×13 卷积能直接学到目标核。覆盖更广，并不保证拟合更准。')]
def frame(t):
    i=int(t//5)
    r,title,caption=scenes[i]
    a=rows[r]
    im=Image.new('RGB',(1280,720),'#0d1932')
    d=ImageDraw.Draw(im)
    def label(x,y,text,size,color=white):
        d.text((x,y),text,font=face(size),fill=color,anchor='lt')
    label(65,42,'WTConv     /     单层拟合实验                                  ',22,blue)
    label(1120,42,f'0{i+1}  /  05',22,blue)
    label(64,95,title,44)
    g=a['gradient']
    vmax=max(g)
    for u,v in enumerate(g):
        f=(v/vmax)**0.5
        x,y=68+u%32*11,194+u//32*11
        d.rectangle((x,y,x+10,y+10),fill=(int(18+212*f*f),int(42+204*f),int(81+170*min(f*2,1))))
    label(68,562,'中心输出梯度  /  独立归一化',21,soft)
    label(485,196,'训练参数',21,soft)
    label(485,237,str(a['params']),42)
    label(485,340,'相对均方误差',21,soft)
    label(485,385,('%.2f%%'%(100*a['nmse'])),42,lime)
    label(485,500,'3 次训练均值',21,soft)
    label(775,196,'平移误差',22,soft)
    for j in range(6):
        y=510-j*50
        d.line((825,y,1209,y),fill='#394866',width=2)
        label(771,y-10,f'{j/10:.1f}',20,soft)
    for j in range(9):
        label(819+48*j,523,str(j),18,soft)
    label(900,561,'输入右移量（像素）',20,soft)
    u=max(0,min(8,(t%5-.25)*2.45))
    pts=[(825+48*j,510-500*v) for j,v in enumerate(a['shifts'])]
    for j in range(int(u)+1):
        x,y=pts[j]
        if j<8:
            ratio=min(1,u-j)
            d.line((x,y,x+48*ratio,y+(pts[j+1][1]-y)*ratio),fill=lime,width=4)
        d.ellipse((x-6,y-6,x+6,y+6),fill=lime)
    label(65,631,caption,28)
    d.rectangle((0,711,1280*t/25,720),fill=blue)
    return im

if __name__=='__main__':
    frame(14).save(assets/'poster.jpg',quality=95)
    proc=subprocess.Popen([imageio_ffmpeg.get_ffmpeg_exe(),'-loglevel','error','-y',
        '-f','rawvideo','-pix_fmt','rgb24','-s','1280x720','-r',str(fps),'-i','-',
        '-vcodec','libx264','-pix_fmt','yuv420p','-crf','17','-movflags','+faststart',str(assets/'experiment.mp4')],stdin=subprocess.PIPE)
    for f in range(fps*25):
        proc.stdin.write(frame(f/fps).tobytes())
    proc.stdin.close()
    assert proc.wait()==0
