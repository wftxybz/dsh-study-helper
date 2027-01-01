from PIL import Image, ImageDraw, ImageFont
w,h=1700,1500
img=Image.new('RGB',(w,h),'#f8f5ef')
d=ImageDraw.Draw(img)
font=ImageFont.truetype(r'C:\Windows\Fonts\msyh.ttc',54)
bold=ImageFont.truetype(r'C:\Windows\Fonts\msyhbd.ttc',58)
small=ImageFont.truetype(r'C:\Windows\Fonts\msyh.ttc',40)
d.rectangle((70,65,w-70,h-65),outline='#b9b4a9',width=3)
d.text((120,105),'班级：高一(3)班    姓名：王小明    学号：20240101',font=small,fill='#333333')
d.text((120,205),'数学练习',font=bold,fill='#111111')
lines=[
 ('1. 计算：12 × 3 + 4。',300),
 ('2. 解方程：2x + 5 = 17。',440),
 ('3. 在直角三角形ABC中，∠C=90°，',580),
 ('   AC=3，BC=4，求斜边AB的长。',680),
 ('4. 一块长方形菜地长8米，宽5米，',820),
 ('   求它的面积。',920),
]
for text,y in lines:
    d.text((120,y),text,font=font,fill='#111111')
img.save(r'tests\fixtures\math-exam-photo.png')
print('saved', img.size)
