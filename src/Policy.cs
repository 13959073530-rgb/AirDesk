using System;
using System.Linq;

internal sealed class Plan {
    internal static readonly int[] Temps={45,55,65,75,82};
    internal readonly string Text;
    readonly int[] points;
    internal bool Curve {get{return points.Length==10;}}
    internal bool Active {get{return points.Length!=0;}}
    internal Plan(string text){
        Text=text;
        if(text=="auto"){points=new int[0];return;}
        var a=text.Split(' ');
        if(!((a[0]=="manual"&&a.Length==3)||(a[0]=="curve"&&a.Length==11)))throw new FormatException();
        points=a.Skip(1).Select(x=>int.Parse(x,System.Globalization.NumberStyles.None,System.Globalization.CultureInfo.InvariantCulture)).ToArray();
        for(int i=0;i<points.Length;i++){
            int v=points[i];
            if(!Curve&&v==0)continue;
            if(v<1700||v>5100||v%100!=0||(Curve&&i%5!=0&&v<points[i-1]))throw new FormatException();
        }
        if(points.All(v=>v==0))throw new FormatException();
    }
    internal static int Heat(Sample s){return Math.Max(s.Cpu,s.Gpu+10);}
    internal static int Floor(int t){return t>=81?4300:t>=77?3500:t>=72?2900:t>=67?2300:t>=60?1900:1700;}
    internal int Want(int n,int t){
        if(!Active)return 0;
        if(!Curve)return points[n-1];
        int ix=(n-1)*5;
        if(t<=Temps[0])return points[ix];
        for(int i=1;i<5;i++){
            if(t>Temps[i])continue;
            int start=points[ix+i-1], diff=points[ix+i]-start;
            return start+100*(int)Math.Ceiling((double)diff*(t-Temps[i-1])/(100*(Temps[i]-Temps[i-1])));
        }
        return points[ix+4];
    }
    internal static string Block(Sample s){
        if(!s.AC)return "battery";
        if(s.Mode!=2)return "mode";
        if(s.Boost!=0)return "boost";
        if(s.Cpu<10||s.Gpu<10||s.Cpu>115||s.Gpu>110||s.A<0||s.B<0||s.A>5500||s.B>5500)return "sensor";
        if(s.Cpu>=85||s.Gpu>=75)return "hot";
        return "ok";
    }
}
