using System;
using System.Linq;
using System.Management;
using System.Runtime.InteropServices;
using Microsoft.Win32;
using System.Diagnostics;
using System.Threading;

internal sealed class Sample {
    internal int A, B, Cpu, Gpu, Mode, Boost;
    internal bool AC;
    public int Fan(int n) { return n == 1 ? A : B; }
    public bool Good { get { return AC && Mode==2 && Boost==0 && Cpu>=10 && Cpu<85 && Gpu>=10 && Gpu<75 && A>=0 && A<=5500 && B>=0 && B<=5500; } }
    public override string ToString(){ return String.Format("{0},{1},{2},{3},{4},{5},{6}",A,B,Cpu,Gpu,Mode,Boost,AC); }
}
internal sealed class Lenovo : IDisposable {
    const uint Fan1=0x04030001;
    ManagementObject other, game, fan;
    [StructLayout(LayoutKind.Sequential)] struct Power { public byte Online,Flag,Percent,Status; public uint Left,Full; }
    [DllImport("kernel32.dll")] static extern bool GetSystemPowerStatus(out Power power);
    static ManagementObject One(string name){
        using(var q=new ManagementObjectSearcher(@"root\WMI","SELECT * FROM LENOVO_"+name))
        using(var rows=q.Get()){
            if(rows.Count!=1)throw new Exception(name+" unavailable");
            return rows.Cast<ManagementObject>().First();
        }
    }
    static void CheckCaps(){
        using(var q=new ManagementObjectSearcher(@"root\WMI","SELECT * FROM LENOVO_CAPABILITY_DATA_00"))
        using(var rows=q.Get()){
            foreach(uint id in new uint[]{Fan1,Fan1+1}){
                if(!rows.Cast<ManagementObject>().Any(r=>(uint)r["IDs"]==id && (uint)r["Capability"]==7))throw new Exception("Fan control unsupported");
            }
        }
        using(var t=One("FAN_TEST_DATA")){
            foreach(var key in new[]{"FanId","FanMinSpeed","FanMaxSpeed"}){
                string v=String.Join(",",(uint[])t[key]);
                if(v!=(key=="FanId"?"1,2":key=="FanMinSpeed"?"1700,1700":"5300,5300"))throw new Exception("Unexpected range: "+v);
            }
        }
    }
    public Lenovo(bool releaseOnly=false){
        using(var b=Registry.LocalMachine.OpenSubKey(@"HARDWARE\DESCRIPTION\System\BIOS")){
            if((string)b.GetValue("SystemProductName")!="83NN" || (string)b.GetValue("BIOSVersion")!="S9CN15WW")
                throw new Exception("Only tested on Lenovo 83NN S9CN15WW");
        }
        other=One("OTHER_METHOD");
        if(!releaseOnly){CheckCaps();game=One("GAMEZONE_DATA");fan=One("FAN_METHOD");}
    }
    internal string Levels(int n,int sensor){
        using(var p=fan.GetMethodParameters("Fan_Get_Table")){
            p["FanID"]=(byte)n;p["SensorID"]=(byte)sensor;
            using(var r=fan.InvokeMethod("Fan_Get_Table",p,null))return String.Join(",",(uint[])r["FanTable"]);
        }
    }
    int Get(uint id){
        using(var p=other.GetMethodParameters("GetFeatureValue")){
            p["IDs"]=id;
            using(var r=other.InvokeMethod("GetFeatureValue",p,null))return Convert.ToInt32(r["Value"]);
        }
    }
    public int Mode(){
        using(var r=game.InvokeMethod("GetSmartFanMode",(ManagementBaseObject)null,null))return Convert.ToInt32(r["Data"]);
    }
    public void SelectMode(int mode){
        if(mode<1 || mode>3)throw new ArgumentException("Mode");
        using(var p=game.GetMethodParameters("SetSmartFanMode")){
            p["Data"]=(uint)mode;
            using(var r=game.InvokeMethod("SetSmartFanMode",p,null)){}
        }
    }
    public Sample Read(){
        Power p;
        return new Sample{A=Get(Fan1),B=Get(Fan1+1),Cpu=Get(0x05040000),Gpu=Get(0x05050000),Mode=Mode(),Boost=Get(0x04020000),AC=GetSystemPowerStatus(out p)&&p.Online==1};
    }
    public void Target(int n,int rpm){
        if(n!=1&&n!=2)throw new ArgumentException("Fan");
        if(rpm!=0&&(game==null||rpm<1700||rpm>5100||rpm%100!=0))throw new ArgumentException("RPM");
        using(var p=other.GetMethodParameters("SetFeatureValue")){
            p["IDs"]=Fan1+(uint)(n-1);p["value"]=(uint)rpm;
            using(var r=other.InvokeMethod("SetFeatureValue",p,null)){}
        }
    }
    public void Release(int n){
        for(int k=0;;k++){
            try{Target(n,0);return;}catch{if(k>=2)throw;Thread.Sleep(150);}
        }
    }
    public void Dispose(){foreach(var o in new[]{fan,game,other})if(o!=null)o.Dispose();}
}
