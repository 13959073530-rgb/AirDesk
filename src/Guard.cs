using System;
using System.Diagnostics;
using System.IO;
using System.IO.Pipes;
using System.Security.Principal;
using System.Text;
using System.Threading;
using System.Linq;
using System.Runtime.InteropServices;
using System.Reflection;

[assembly:AssemblyTitle("AirGuard")]
[assembly:AssemblyDescription("风衡 · 联想双风扇控制与回退")]
[assembly:AssemblyVersion("1.0.0.0")]

internal sealed class Safety : IDisposable {
    EventWaitHandle pulse, done;
    Process watchdog;
    public Safety(){
        string key=Guid.NewGuid().ToString("N");
        pulse=new EventWaitHandle(false,EventResetMode.AutoReset,key+"p");
        done=new EventWaitHandle(false,EventResetMode.ManualReset,key+"d");
        using(var r=new EventWaitHandle(false,EventResetMode.AutoReset,key+"r")){
            Process me=Process.GetCurrentProcess();
            watchdog=Process.Start(new ProcessStartInfo(me.MainModule.FileName,"watch "+key+" "+me.Id){UseShellExecute=false,CreateNoWindow=true});
            if(!r.WaitOne(4000)||watchdog.HasExited)throw new Exception("watch");
        }
    }
    public void Pulse(){if(watchdog.HasExited)throw new Exception("watch");pulse.Set();}
    public void Dispose(){done.Set();watchdog.WaitForExit(800);watchdog.Dispose();pulse.Dispose();done.Dispose();}
    internal static int Watch(string key,int pid){
        using(var p=Process.GetProcessById(pid))
        using(var d=EventWaitHandle.OpenExisting(key+"d"))
        using(var pulse=EventWaitHandle.OpenExisting(key+"p"))
        using(var ready=EventWaitHandle.OpenExisting(key+"r"))
        using(var hw=new Lenovo(true)){
            if(!String.Equals(p.MainModule.FileName,Process.GetCurrentProcess().MainModule.FileName,StringComparison.OrdinalIgnoreCase))return 3;
            ready.Set();
            Stopwatch sw=Stopwatch.StartNew();
            while(!p.HasExited&&sw.ElapsedMilliseconds<5000){
                if(d.WaitOne(150))return 0;
                if(pulse.WaitOne(0))sw.Restart();
            }
            if(d.WaitOne(0))return 0;
            for(int i=0;i<3;i++){
                bool ok=true;
                for(int n=1;n<=2;n++)try{hw.Release(n);}catch{ok=false;}
                if(ok)return 0;
                Thread.Sleep(350);
            }
            return 4;
        }
    }
}
internal sealed class Guard {
    [DllImport("kernel32.dll")]static extern bool GetNamedPipeServerProcessId(IntPtr pipe,out uint pid);
    Lenovo dev;
    Safety safety;
    Plan plan=new Plan("auto");
    int[] targets={0,0};
    DateTime[] mismatch=new DateTime[2],low=new DateTime[2];
    DateTime previous=DateTime.UtcNow;
    bool dirty;
    void Release(bool force){
        plan=new Plan("auto");
        bool ok=true;
        for(int i=0;i<2;i++){
            if(force||dirty||targets[i]!=0)try{dev.Release(i+1);targets[i]=0;}catch{ok=false;}
            mismatch[i]=low[i]=DateTime.MinValue;
        }
        if(!ok)throw new Exception("release");
        dirty=false;
        if(safety!=null){safety.Dispose();safety=null;}
    }
    string Step(string command){
        DateTime now=DateTime.UtcNow;
        bool gap=(now-previous).TotalSeconds>3.8 || now<previous;previous=now;
        string note="ok";
        if(command=="auto"||command=="release"){Release(command=="auto");note="restored";}
        else if(gap){Release(false);command="tick";note="gap";}
        var s=dev.Read();
        string block=Plan.Block(s);
        if(command=="mode 1"||command=="mode 2"||command=="mode 3"){
            Release(false);
            int to=command[5]-'0';
            if(!s.AC||s.Boost!=0||s.Cpu>=85||s.Gpu>=75||s.Cpu<10||s.Gpu<10)note="modefail";
            else{
                dev.SelectMode(to);
                Thread.Sleep(400);
                s=dev.Read();
                note=s.Mode==to?"modeok":"modefail";
            }
            block=Plan.Block(s);
        }else if(block!="ok"){
            if(dirty||command!="tick"){Release(false);note=block;}
        }else if(command!="tick"&&command!="auto"&&command!="release"){
            Plan next=new Plan(command);
            if(safety==null){
                safety=new Safety();
                s=dev.Read();
                block=Plan.Block(s);
            }
            if(block=="ok"){plan=next;note="applied";}
            else{Release(false);note=block;}
        }
        int heat=Plan.Heat(s),floor=Plan.Floor(heat);
        if(plan.Active){
            safety.Pulse();
            for(int i=0;i<2;i++){
                int wish=plan.Want(i+1,heat);
                int goal=wish==0?0:Math.Max(floor,wish);
                if(goal>0&&goal<targets[i]&&command=="tick"){
                    if(low[i]==DateTime.MinValue)low[i]=now;
                    if((now-low[i]).TotalSeconds<5)goal=targets[i];
                }else low[i]=DateTime.MinValue;
                if(targets[i]!=goal){
                    dirty=true;
                    if(goal==0)dev.Release(i+1);else dev.Target(i+1,goal);
                    if(targets[i]==0||goal==0)mismatch[i]=DateTime.MinValue;
                    targets[i]=goal;
                    safety.Pulse();
                }
                int actual=s.Fan(i+1);
                if(goal!=0 && (actual==0||Math.Abs(actual-goal)>400)){
                    if(mismatch[i]==DateTime.MinValue)mismatch[i]=now;
                    if((now-mismatch[i]).TotalSeconds>(actual<1300?4:16)){Release(false);note="drift";break;}
                }else mismatch[i]=DateTime.MinValue;
            }
        }
        return String.Join("|",new object[]{"data",s.A,s.B,s.Cpu,s.Gpu,s.Mode,s.Boost,s.AC?1:0,targets[0],targets[1],floor,block,note,plan.Text});
    }
    int Serve(string id,int parent){
        using(var pipe=new NamedPipeClientStream(".","AirDesk"+id,PipeDirection.InOut,PipeOptions.Asynchronous,TokenImpersonationLevel.Identification)){
            pipe.Connect(5000);
            uint pid;
            if(!GetNamedPipeServerProcessId(pipe.SafePipeHandle.DangerousGetHandle(),out pid)||pid!=parent)return 5;
            using(var p=Process.GetProcessById(parent)){
                string expected=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"AirDesk.exe");
                if(p.SessionId!=Process.GetCurrentProcess().SessionId||!String.Equals(p.MainModule.FileName,expected,StringComparison.OrdinalIgnoreCase))return 6;
            }
            using(var output=new StreamWriter(pipe,Encoding.ASCII,512,true){AutoFlush=true,NewLine="\n"})
            try{
                dev=new Lenovo();
                output.WriteLine(Step("tick"));
                byte[] buf=new byte[512];
                string rest="";
                while(true){
                    var t=pipe.ReadAsync(buf,0,buf.Length);
                    if(!t.Wait(3600)||t.Result==0)break;
                    rest+=Encoding.ASCII.GetString(buf,0,t.Result);
                    if(rest.Length>1024)break;
                    int e;
                    while((e=rest.IndexOf('\n'))>=0){
                        string c=rest.Substring(0,e);rest=rest.Substring(e+1);
                        if(c=="quit"){Release(false);output.WriteLine("bye");return 0;}
                        if(c.Length>90)throw new FormatException();
                        output.WriteLine(Step(c));
                    }
                }
                return 0;
            }catch(Exception ex){
                try{if(dev!=null)Release(false);}catch{try{output.WriteLine("fail|release");}catch{}return 9;}
                try{output.WriteLine("fail|"+(dev==null?"device":ex.Message=="watch"?"watch":"io"));}catch{}
                return 8;
            }finally{
                if(dev!=null){try{Release(false);}finally{dev.Dispose();}}
            }
        }
    }
    static int Main(string[] args){
        try{
            if(!new WindowsPrincipal(WindowsIdentity.GetCurrent()).IsInRole(WindowsBuiltInRole.Administrator))return 1;
            if(args.Length!=3||!Guid.TryParseExact(args[1],"N",out _id))return 2;
            int pid=int.Parse(args[2]);
            if(args[0]=="watch")return Safety.Watch(args[1],pid);
            if(args[0]!="serve")return 2;
            bool created;
            using(var gate=new Mutex(true,@"Global\AirDesk83NNFanOwner",out created)){
                if(!created)return 7;
                return new Guard().Serve(args[1],pid);
            }
        }catch{return 10;}
    }
    static Guid _id;
}
