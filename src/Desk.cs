using System;
using System.Drawing;
using System.Runtime.InteropServices;
using System.Text;
using System.Windows.Forms;
using System.IO;
using System.IO.Pipes;
using System.Threading.Tasks;
using System.Security.Principal;
using System.Security.AccessControl;
using System.Diagnostics;
using System.Reflection;
using System.Security.Cryptography;
using System.Text.RegularExpressions;
using Microsoft.Win32;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
[assembly: AssemblyTitle("AirDesk 风衡")]
[assembly: AssemblyDescription("风衡双风扇控制台")]
[assembly: AssemblyVersion("1.3.0.0")]

internal class Desk : Form {
    [DllImport("kernel32.dll")]static extern bool GetNamedPipeClientProcessId(IntPtr pipe,out uint pid);
    [DllImport("dwmapi.dll")]static extern int DwmSetWindowAttribute(IntPtr window,int key,ref int val,int len);
    static readonly string home=AppDomain.CurrentDomain.BaseDirectory;
    static readonly string data=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"AirDesk83NN");
    static string Pref {get{return Path.Combine(data,"settings.json");}}
    const string RunKey=@"Software\Microsoft\Windows\CurrentVersion\Run";
    const string RunName="AirDesk83NN";
    static string StartCommand {get{return "\""+Application.ExecutablePath+"\" --tray";}}
    readonly NotifyIcon tray=new NotifyIcon();
    readonly WebView2 web=new WebView2();
    readonly Timer beat=new Timer{Interval=1000};
    readonly Timer bounce=new Timer{Interval=350};
    readonly System.Threading.EventWaitHandle show;
    NamedPipeServerStream server;
    StreamWriter sender;
    bool busy, closing, shown, online, muted, suspend;
    string[] rules=new string[0];
    string active="", error="";
    long lastData=0;
    Stopwatch clock=Stopwatch.StartNew();
    public Desk(bool hidden,System.Threading.EventWaitHandle evt){
        show=evt; muted=hidden;
        Text="风衡   AirDesk";BackColor=Color.FromArgb(13,16,23);
        Icon=LoadMark(SystemInformation.IconSize);
        AutoScaleMode=AutoScaleMode.None;
        StartPosition=FormStartPosition.CenterScreen;
        int scale=96;using(Graphics g=Graphics.FromHwnd(IntPtr.Zero))scale=(int)g.DpiX;
        var area=Screen.PrimaryScreen.WorkingArea;
        MinimumSize=new Size(Math.Min(386*scale/96,area.Width),Math.Min(510*scale/96,area.Height));
        ClientSize=new Size(Math.Min(1030*scale/96,area.Width-40),Math.Min(750*scale/96,area.Height-74));
        int dark=DayTheme()?0:1;DwmSetWindowAttribute(Handle,20,ref dark,4);
        tray.Icon=LoadMark(SystemInformation.SmallIconSize);tray.Text="风衡  AirDesk";tray.Visible=true;
        tray.DoubleClick+=(s,e)=>OpenWindow();
        tray.ContextMenuStrip=new ContextMenuStrip();
        tray.ContextMenuStrip.Items.Add("打开风衡",null,(s,e)=>OpenWindow());
        tray.ContextMenuStrip.Items.Add("恢复自动调速",null,(s,e)=>{if(online)Control("auto");else OpenWindow();});
        tray.ContextMenuStrip.Items.Add("退出并交还控制",null,(s,e)=>Close());
        web.Dock=DockStyle.Fill;web.DefaultBackgroundColor=BackColor;
        Controls.Add(web);
        Shown+=async(s,e)=>{
            if(muted)Hide();
            try{
                Directory.CreateDirectory(data);
                var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(data,"Browser"));
                await web.EnsureCoreWebView2Async(env);
                var core=web.CoreWebView2;
                core.Settings.AreDevToolsEnabled=false;core.Settings.AreDefaultContextMenusEnabled=false;
                core.Settings.AreBrowserAcceleratorKeysEnabled=false;
                core.Settings.AreHostObjectsAllowed=false;
                core.Settings.IsStatusBarEnabled=false;
                core.NewWindowRequested+=(w,a)=>a.Handled=true;
                core.PermissionRequested+=(w,a)=>a.State=CoreWebView2PermissionState.Deny;
                string page=Resource("desk.html");
                string source="data:text/html;charset=utf-8;base64,"+Convert.ToBase64String(Encoding.UTF8.GetBytes(page));
                bool loaded=false;
                core.NavigationStarting+=(w,a)=>{
                    if(loaded||(a.Uri!=source&&a.Uri!="about:blank")){a.Cancel=true;return;}
                    loaded=true;
                };
                core.WebMessageReceived+=(w,a)=>{if(loaded&&(a.Source=="about:blank"||a.Source==source))MessageFromPage(a.TryGetWebMessageAsString());};
                core.ProcessFailed+=(w,a)=>{if(!closing){Control("release");MessageBox.Show("界面进程出现异常，正在交还控制。请重新打开风衡。");Close();}};
                core.NavigateToString(page);
            }catch(Exception ex){
                MessageBox.Show("无法加载本地界面。请保留整个文件夹并检查 Edge WebView2。\n"+ex.Message);
                Close();}
        };
        beat.Tick+=(s,e)=>{
            if(show.WaitOne(0))OpenWindow();
            if(!online)return;
            if(clock.ElapsedMilliseconds-lastData>4400){Fail("timeout");return;}
            if(!suspend)CheckRule();
            Send("tick");
        };
        bounce.Tick+=(s,e)=>{bounce.Stop();if(WindowState==FormWindowState.Minimized)Hide();};
        VisibleChanged+=(s,e)=>ReportVisibility();
        Resize+=(s,e)=>{if(WindowState==FormWindowState.Minimized)bounce.Start();ReportVisibility();};
        beat.Start();
        SystemEvents.PowerModeChanged+=Power;
        SystemEvents.SessionSwitch+=Session;
        FormClosing+=ClosingDesk;
        FormClosed+=(s,e)=>{SystemEvents.PowerModeChanged-=Power;SystemEvents.SessionSwitch-=Session;tray.Dispose();};
    }
    void Power(object sender_,PowerModeChangedEventArgs args){
        if(args.Mode==PowerModes.Suspend||args.Mode==PowerModes.Resume)BeginInvoke((Action)(()=>{suspend=args.Mode==PowerModes.Suspend;Control("release");}));
    }
    void Session(object sender_,SessionSwitchEventArgs args){
        if(args.Reason==SessionSwitchReason.SessionLock)BeginInvoke((Action)(()=>Control("release")));
    }
    void OpenWindow(){
        Show();WindowState=FormWindowState.Normal;Activate();
        if(muted){muted=false;if(shown)Connect();}
    }
    static string Resource(string name){
        using(var f=Assembly.GetExecutingAssembly().GetManifestResourceStream(name))
        using(var sr=new StreamReader(f,Encoding.UTF8))return sr.ReadToEnd().Trim();
    }
    static Icon LoadMark(Size target){
        using(var f=Assembly.GetExecutingAssembly().GetManifestResourceStream("desk.ico"))
            return new Icon(f,target);
    }
    void Post(string msg){if(shown && !closing && !web.IsDisposed)web.CoreWebView2.PostWebMessageAsString(msg);}
    bool? lastVisible;
    void ReportVisibility(){
        if(!shown||closing)return;
        bool visible=Visible&&WindowState!=FormWindowState.Minimized;
        if(lastVisible==visible)return;
        lastVisible=visible;Post(visible?"visible|1":"visible|0");
    }
    void StartState(){
        try{Post("startup|"+((string)Registry.GetValue(@"HKEY_CURRENT_USER\"+RunKey,RunName,"")==StartCommand?"1":"0"));}
        catch{Post("warn|startup");}
    }
    static bool DayTheme(){
        try{return File.ReadAllText(Path.Combine(data,"Appearance.txt"))=="day";}catch{return false;}
    }
    void MessageFromPage(string msg){
        if(closing||String.IsNullOrEmpty(msg)||msg.Length>12000)return;
        try{
            if(msg=="hello"&&!shown){
                shown=true;
                ReportVisibility();
                if(File.Exists(Pref)&&new FileInfo(Pref).Length<12000)Post("prefs|"+File.ReadAllText(Pref));
                Post(DayTheme()?"theme|day":"theme|night");
                StartState();
                if(!muted)Connect();
                return;
            }
            if(msg=="theme|day"||msg=="theme|night"){
                int dark=msg=="theme|day"?0:1;
                File.WriteAllText(Path.Combine(data,"Appearance.txt"),dark==0?"day":"night");
                DwmSetWindowAttribute(Handle,20,ref dark,4);
                return;
            }
            if(msg=="connect"){Connect();return;}
            if(msg=="tray"){Hide();return;}
            if(msg.StartsWith("save|")){
                File.WriteAllText(Pref+".tmp",msg.Substring(5));
                if(File.Exists(Pref))File.Replace(Pref+".tmp",Pref,null);else File.Move(Pref+".tmp",Pref);
                Post("saved");return;
            }
            if(msg=="startup|1"||msg=="startup|0"){
                using(var k=Registry.CurrentUser.CreateSubKey(RunKey)){
                    if(msg=="startup|1")k.SetValue(RunName,StartCommand);else k.DeleteValue(RunName,false);
                }
                StartState();return;
            }
            if(msg=="pick"){
                using(var f=new OpenFileDialog{Filter="程序 (*.exe)|*.exe",CheckFileExists=true}){
                    if(f.ShowDialog(this)==DialogResult.OK)Post("picked|"+Path.GetFileNameWithoutExtension(f.FileName));
                }
                return;
            }
            if(!online)return;
            if(msg.StartsWith("rule|")){
                var parts=msg.Split('|');
                if(parts.Length<3||parts.Length>17||parts.Length%2==0){Post("warn|rule");return;}
                for(int i=1;i<parts.Length;i+=2)
                    if(!Regex.IsMatch(parts[i],@"^[\p{L}\p{Nd}_.() -]{1,85}$")||!Regex.IsMatch(parts[i+1],@"^curve( [0-9]{4}){10}$")){Post("warn|rule");return;}
                Control("release");
                rules=parts;Post("rule|wait");CheckRule();return;
            }
            if(msg=="auto"||msg=="release"||Regex.IsMatch(msg,@"^(manual( (0|[0-9]{4})){2}|curve( [0-9]{4}){10}|mode [123])$"))
                Control(msg);
        }catch{Post("warn|settings");}
    }
    void CheckRule(){
        if(rules.Length==0)return;
        try{
            int match=0;
            var list=Process.GetProcesses();
            try{
                for(int i=1;i<rules.Length && match==0;i+=2)
                    foreach(var p in list){
                        try{if(string.Equals(p.ProcessName,rules[i],StringComparison.OrdinalIgnoreCase)){match=i;break;}}catch{}
                    }
            }finally{foreach(var p in list)p.Dispose();}
            string name=match==0?"":rules[match];
            if(name==active)return;
            active=name;
            Send(match!=0?rules[match+1]:"release");
            Post(match!=0?"rule|active|"+name:"rule|wait");
        }catch{Control("release");Post("warn|rule");}
    }
    void Control(string cmd){rules=new string[0];active="";Post("rule|off");Send(cmd);}
    void Send(string cmd){
        if(!online||sender==null)return;
        try{sender.WriteLine(cmd);}
        catch{Fail("io");}
    }
    void Fail(string why){
        online=false;rules=new string[0];active="";sender=null;error=why;
        if(server!=null){server.Dispose();server=null;}
        Post("rule|off");Post("fail|"+why);
        tray.Text="风衡  连接已断开";
    }
    async void Connect(){
        if(busy||online||closing)return;
        busy=true;error="";Post("connecting");
        string id=Guid.NewGuid().ToString("N");
        try{
            string agent=Path.Combine(home,"AirGuard.exe");
            using(var hash=SHA256.Create())
            using(var file=File.OpenRead(agent)){
                if(BitConverter.ToString(hash.ComputeHash(file)).Replace("-","")!=Resource("worker.sha")){Fail("binary");return;}
            }
            var sec=new PipeSecurity();
            sec.SetAccessRuleProtection(true,false);
            sec.AddAccessRule(new PipeAccessRule(WindowsIdentity.GetCurrent().User,PipeAccessRights.FullControl,AccessControlType.Allow));
            var ch=new NamedPipeServerStream("AirDesk"+id,PipeDirection.InOut,1,PipeTransmissionMode.Byte,PipeOptions.Asynchronous,4096,4096,sec);
            server=ch;
            var wait=ch.WaitForConnectionAsync();
            string args="serve "+id+" "+Process.GetCurrentProcess().Id;
            using(var worker=await Task.Run(()=>Process.Start(new ProcessStartInfo(agent,args){WindowStyle=ProcessWindowStyle.Hidden,Verb="runas",UseShellExecute=true,WorkingDirectory=home}))){
                if(closing)return;
                uint owner;
                if(await Task.WhenAny(wait,Task.Delay(9000))!=wait||!ch.IsConnected||!GetNamedPipeClientProcessId(ch.SafePipeHandle.DangerousGetHandle(),out owner)||owner!=worker.Id){
                    Fail("start");return;
                }
                sender=new StreamWriter(ch,Encoding.ASCII,512,true){NewLine="\n",AutoFlush=true};
                using(var reader=new StreamReader(ch,Encoding.ASCII,false,512,true)){
                    string s;
                    while((s=await reader.ReadLineAsync())!=null){
                        if(s=="bye")break;
                        if(s.StartsWith("fail|")){Fail(s.Split('|')[1]);return;}
                        if(!s.StartsWith("data|"))continue;

                        var a=s.Split('|');
                        lastData=clock.ElapsedMilliseconds;online=true;
                        if(rules.Length!=0 && (a[11]!="ok"||a[12]=="drift"||a[12]=="gap")){
                            rules=new string[0];active="";Post("rule|off");
                        }
                        tray.Text=String.Format("风衡   {0} / {1} RPM\nCPU {2}°C   GPU {3}°C",a[1],a[2],a[3],a[4]);
                        Post(s);
                    }
                }
            }
        }catch(System.ComponentModel.Win32Exception ex){Fail(ex.NativeErrorCode==1223?"uac":"start");}
        catch{if(error=="")Fail("io");}
        finally{
            if(!closing&&error=="")Fail("io");
            if(server!=null)server.Dispose();
            server=null;online=false;busy=false;
        }
    }
    async void ClosingDesk(object sender_,FormClosingEventArgs e){
        if(closing){e.Cancel=online;return;}
        closing=true;beat.Stop();bounce.Stop();
        if(!online){if(server!=null)server.Dispose();return;}
        e.Cancel=true;Send("quit");
        await Task.Delay(80);
        for(int i=0;i<40&&online;i++)await Task.Delay(50);
        if(server!=null)server.Dispose();
        online=false;Close();
    }
    [STAThread]static void Main(string[] args){
        bool fresh;
        using(var gate=new System.Threading.Mutex(true,@"Local\AirDesk83NNDesktop",out fresh))
        using(var evt=new System.Threading.EventWaitHandle(false,System.Threading.EventResetMode.AutoReset,@"Local\AirDesk83NNShow")){
            if(!fresh){evt.Set();return;}
            Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new Desk(args.Length>0&&args[0]=="--tray",evt));
        }
    }
}
