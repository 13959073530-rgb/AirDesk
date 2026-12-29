// Tests only. This fake replaces the entire Lenovo implementation. No hardware API is linked.
using System;
using System.Reflection;
using System.IO;
using System.Threading;
using System.Diagnostics;
internal sealed class Sample {
    internal int A=1900,B=1900,Cpu=60,Gpu=45,Mode=2,Boost=0;
    internal bool AC=true;
    internal int Fan(int i){return i==1?A:B;}
}
internal sealed class Lenovo:IDisposable {
    internal Sample current=new Sample();
    internal int[] commanded={0,0};
    internal bool monitor;
    public Lenovo(bool releaseOnly=false){monitor=releaseOnly;}
    public Sample Read(){return current;}
    public void SelectMode(int i){current.Mode=i;}
    public void Release(int i){
        if(monitor)File.AppendAllText(Environment.GetEnvironmentVariable("SIM_RESULT"),i.ToString());
        commanded[i-1]=0;
    }
    public void Target(int i,int v){commanded[i-1]=v;}
    public void Dispose(){}
}
class FakeCheck {
    static Guard g=new Guard();
    static Lenovo hw=new Lenovo();
    static BindingFlags b=BindingFlags.Instance|BindingFlags.NonPublic;
    static void Set(string name,object v){typeof(Guard).GetField(name,b).SetValue(g,v);}
    static string Step(string s){return (string)typeof(Guard).GetMethod("Step",b).Invoke(g,new object[]{s});}
    static void Expect(int a,int c,string name){
        if(hw.commanded[0]!=a||hw.commanded[1]!=c)throw new Exception(name);
        Console.WriteLine("PASS "+name);
    }
    static int Main(string[] args){
        if(args.Length==3&&args[0]=="watch")return Safety.Watch(args[1],int.Parse(args[2]));
        if(args.Length==1&&args[0]=="drop"){new Safety();Thread.Sleep(250);return 0;}
        string result=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"sim-"+Guid.NewGuid().ToString("N")+".txt");
        Environment.SetEnvironmentVariable("SIM_RESULT",result);
        Set("dev",hw);var s=hw.current;
        Step("tick");Expect(0,0,"monitor only");
        Step("manual 2600 0");Expect(2600,0,"one channel");
        Step("manual 2600 2800");Expect(2600,2800,"two channels");
        Step("manual 0 2200");Expect(0,2200,"release one");
        s.Cpu=80;Step("tick");Expect(0,3500,"floor");
        s.Cpu=61;Step("tick");Expect(0,3500,"delay");
        s.Cpu=86;Step("tick");Expect(0,0,"hot");
        s.Cpu=65;Step("tick");Expect(0,0,"no implicit rearm");
        Step("curve 1700 1900 2600 3800 4600 1900 2000 2900 4100 4700");Expect(2600,2900,"curve");
        s.AC=false;Step("tick");Expect(0,0,"AC lost");
        Step("manual 3200 3300");Expect(0,0,"battery denies");
        s.AC=true;Step("manual 3200 3400");s.Mode=1;Step("tick");Expect(0,0,"mode change");
        Step("mode 2");Step("manual 3800 3900");s.Gpu=0;Step("tick");Expect(0,0,"sensor lost");
        s.Gpu=48;Step("manual 4200 4300");s.Boost=1;Step("tick");Expect(0,0,"other controller");
        s.Boost=0;Step("manual 4200 4300");Set("previous",DateTime.UtcNow.AddSeconds(-5));Step("tick");Expect(0,0,"monitor gap");
        Step("manual 4200 4300");Set("mismatch",new DateTime[]{DateTime.UtcNow.AddSeconds(-20),DateTime.MinValue});Step("tick");Expect(0,0,"stall");
        Step("manual 5100 5100");Step("auto");Expect(0,0,"reset");
        if(File.Exists(result))throw new Exception("false watchdog trigger");
        new Safety();Thread.Sleep(6000);
        if(File.ReadAllText(result)!="12")throw new Exception("missed timeout");Console.WriteLine("PASS watchdog heartbeat loss");
        var p=Process.Start(new ProcessStartInfo(Process.GetCurrentProcess().MainModule.FileName,"drop"){UseShellExecute=false,CreateNoWindow=true});
        p.WaitForExit();Thread.Sleep(1200);
        if(File.ReadAllText(result)!="1212")throw new Exception("missed exit");Console.WriteLine("PASS watchdog parent exit");
        return 0;
    }
}
