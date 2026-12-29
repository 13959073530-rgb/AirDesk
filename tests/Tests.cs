using System;
class Tests{
    static int n=0;
    static void Assert(bool pass){if(!pass)throw new Exception("Assertion "+n);n++;}
    static void Main(){
        var s=new Sample{AC=true,Mode=2,Cpu=65,Gpu=49,A=1900,B=1900};
        Assert(Plan.Block(s)=="ok");
        s.Cpu=85;Assert(Plan.Block(s)=="hot");s.Cpu=72;
        s.Gpu=75;Assert(Plan.Block(s)=="hot");s.Gpu=0;Assert(Plan.Block(s)=="sensor");s.Gpu=56;
        s.Mode=1;Assert(Plan.Block(s)=="mode");s.Mode=2;
        s.AC=false;Assert(Plan.Block(s)=="battery");s.AC=true;
        s.Boost=1;Assert(Plan.Block(s)=="boost");s.Boost=0;
        var p=new Plan("curve 1700 1900 2300 3000 5100 1900 2100 2900 3400 4400");
        for(int i=1;i<=2;i++)for(int t=10;t<=85;t++){
            int rpm=p.Want(i,t);
            Assert(rpm>=1700&&rpm<=5100&&rpm%100==0&&rpm>=p.Want(i,t-1));Assert(Plan.Floor(t)>=Plan.Floor(t-1));
        }
        foreach(string c in new[]{"manual -1 2300","manual 1500 4500","manual 0 0","manual 2500 2501","manual 2600 5200","manual 2300","curve 1900 2000 5100 1800 2000 1700 1700 1800 1800 1900","mode 4","manual 0 99999999999999","manual 2400 1800 2000"}){
            bool bad=false;try{new Plan(c);}catch{bad=true;}Assert(bad);
        }
        Assert(new Plan("manual 2600 0").Want(1,60)==2600);Assert(new Plan("manual 2600 0").Want(2,76)==0);
        Assert(!new Plan("auto").Active);Console.WriteLine("PASS "+n);
    }
}
