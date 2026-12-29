using System;
using System.IO;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Collections.Generic;

// AirDesk. A swept six-vane impeller. Use simpler surfaces and wider vents at notification sizes.
class Logo {
    static Color C(int rgb,int alpha=255){return Color.FromArgb((alpha<<24)|rgb);}
    static GraphicsPath Tile(float inset,float radius){
        float u=256-inset,d=2*radius;
        var p=new GraphicsPath();
        p.AddArc(inset,inset,d,d,180,90);p.AddArc(u-d,inset,d,d,270,90);
        p.AddArc(u-d,u-d,d,d,0,90);p.AddArc(inset,u-d,d,d,90,90);p.CloseFigure();
        return p;
    }
    static LinearGradientBrush Ramp(float x1,float y1,float x2,float y2,params Color[] colors){
        var stops=new ColorBlend(colors.Length);
        for(int i=0;i<colors.Length;i++){stops.Colors[i]=colors[i];stops.Positions[i]=(float)i/(colors.Length-1);}
        var b=new LinearGradientBrush(new PointF(x1,y1),new PointF(x2,y2),colors[0],colors[colors.Length-1]);
        b.InterpolationColors=stops;b.WrapMode=WrapMode.TileFlipXY;return b;
    }
    static PointF BladePoint(double t,double across,bool mini){
        double radius=mini?25+78*t:22.5+74.5*t;
        double angle=(10-17*t-22*t*t+across*((mini?18:21)+4*Math.Sin(Math.PI*t)))*Math.PI/180;
        return new PointF((float)(radius*Math.Sin(angle)),(float)(-radius*Math.Cos(angle)));
    }
    static GraphicsPath Vane(bool mini){
        var points=new List<PointF>();
        for(int i=0;i<144;i++){
            double a=2*Math.PI*i/144,c=Math.Cos(a),s=Math.Sin(a);
            double t=(1+Math.Sign(c)*Math.Pow(Math.Abs(c),.38))*.5;
            points.Add(BladePoint(t,Math.Sign(s)*Math.Pow(Math.Abs(s),.38),mini));
        }
        var p=new GraphicsPath();p.AddPolygon(points.ToArray());return p;
    }
    static void Paint(Graphics g,int size){
        bool mini=size<=24;
        g.SmoothingMode=SmoothingMode.AntiAlias;
        g.PixelOffsetMode=PixelOffsetMode.HighQuality;
        int margin=mini?1:8;
        using(var edge=Tile(margin,mini?63:60))
        using(var b=Ramp(35,0,190,256,C(0xc6fcff),C(0x436782),C(0x1e2542),C(0x7269b7)))g.FillPath(b,edge);
        using(var face=Tile(margin+(mini?0:3),mini?63:57))
        using(var b=Ramp(59,0,171,256,C(0x1c3d55),C(0x0a182e),C(0x0b1228),C(0x221d46)))g.FillPath(b,face);
        g.TranslateTransform(128,128);
        if(!mini){
            using(var b=new SolidBrush(C(0x010b19,135)))g.FillEllipse(b,-99,-93,198,198);
            using(var b=Ramp(-58,-96,54,105,C(0x081123),C(0x112045),C(0x14152e)))g.FillEllipse(b,-99,-99,198,198);
        }
        int[] light={0x9ffffa,0x92f4ff,0x9ecfff,0xd1c1ff,0xb6cfff,0x8bfffd};
        int[] body ={0x25e6eb,0x23c8ff,0x608bff,0x9c72ff,0x768fff,0x36d8ff};
        int[] baseC={0x0085c4,0x1b61d5,0x4933cf,0x5526ba,0x2b47cc,0x1071c6};
        using(var blade=Vane(mini)){
            for(int i=0;i<6;i++){
                using(var b=Ramp(-48,-95,2,-19,C(light[i]),C(body[i]),C(mini?body[i]:baseC[i])))g.FillPath(b,blade);
                if(!mini){
                    var st=g.Save();g.SetClip(blade);
                    using(var p=new GraphicsPath()){
                        p.AddBezier(-85,-45,-46,-62,-12,-53,12,-20);
                        p.AddLine(20,-20,20,0);p.AddLine(20,0,-85,0);p.CloseFigure();
                        using(var b=Ramp(-68,-67,4,-18,C(0xffffff,188),C(0xffffff,65),C(0xe0f9ff,5)))g.FillPath(b,p);
                    }
                    g.Restore(st);
                    using(var b=Ramp(-30,-97,8,-22,C(0xffffff,191),C(0xffffff,35),C(0xb4deff,14)))
                    using(var pen=new Pen(b,1.6f))g.DrawPath(pen,blade);
                }
                g.RotateTransform(60);
            }
        }
        int r=mini?16:15;
        using(var b=Ramp(-6,-16,10,16,C(0xffffff),C(0xb9fbff),C(mini?0x87ebff:0x5da2f5)))g.FillEllipse(b,-r,-r,2*r,2*r);
    }
    static byte[] Raster(int n){
        int oversample=n<64?8:4;
        using(var large=new Bitmap(oversample*n,oversample*n,PixelFormat.Format32bppPArgb))
        using(var g=Graphics.FromImage(large))
        using(var bmp=new Bitmap(n,n,PixelFormat.Format32bppArgb))
        using(var m=new MemoryStream()){
            g.ScaleTransform(large.Width/256f,large.Height/256f);Paint(g,n);
            using(var d=Graphics.FromImage(bmp)){
                d.InterpolationMode=InterpolationMode.HighQualityBicubic;
                d.PixelOffsetMode=PixelOffsetMode.HighQuality;
                d.DrawImage(large,new Rectangle(0,0,n,n),0,0,large.Width,large.Height,GraphicsUnit.Pixel);
            }
            bmp.Save(m,ImageFormat.Png);return m.ToArray();
        }
    }
    static void Main(string[] a){
        int[] sizes={16,20,24,32,40,48,64,72,96,128,256};
        var images=new List<byte[]>();
        foreach(int n in sizes){
            var pixels=Raster(n);images.Add(pixels);
            if(a.Length>1)File.WriteAllBytes(Path.Combine(a[1],"mark-"+n+".png"),pixels);
        }
        using(var file=new BinaryWriter(File.Create(a[0]))){
            file.Write((short)0);file.Write((short)1);file.Write((short)sizes.Length);
            int pos=6+sizes.Length*16;
            for(int i=0;i<sizes.Length;i++){
                file.Write((byte)sizes[i]);file.Write((byte)sizes[i]);file.Write((short)0);
                file.Write((short)1);file.Write((short)32);file.Write(images[i].Length);file.Write(pos);
                pos+=images[i].Length;
            }
            foreach(var png in images)file.Write(png);
        }
    }
}
