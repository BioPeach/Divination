using System;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Net.NetworkInformation;
using System.Text;
using System.Threading;
using System.Collections.Generic;
using System.Linq;
using System.Diagnostics;
using System.Windows.Forms;
using System.IO.Compression;
using System.Reflection;
using System.Security.Cryptography;
using System.Web.Script.Serialization;
using System.Runtime.InteropServices;

[assembly: AssemblyTitle("占卜")]
[assembly: AssemblyProduct("占卜")]
partial class Divination {
    static readonly string root=AppDomain.CurrentDomain.BaseDirectory;
    static string data,admin,secret="",code="",state="null",address="";
    static volatile bool done;
    static bool test;
    static long rev=0;
    static DateTime validUntil,lastSeen;
    static int attempts;
    static TcpListener phone;
    static readonly object gate=new object();
    static readonly Dictionary<string,byte[]> files=new Dictionary<string,byte[]>();
    static readonly Encoding utf=new UTF8Encoding(false,true);
    static readonly SemaphoreSlim clients=new SemaphoreSlim(48);
    static string RandomKey(int bytes){
        byte[] b=new byte[bytes];
        using(var r=RandomNumberGenerator.Create())r.GetBytes(b);
        return BitConverter.ToString(b).Replace("-","").ToLowerInvariant();
    }
    static void Write(string key,string value) {
        string path=Path.Combine(data,key),tmp=path+".tmp";
        File.WriteAllText(tmp,value,utf);
        if(File.Exists(path)) File.Replace(tmp,path,path+".bak");else File.Move(tmp,path);
    }
    static string Read(string key){
        string path=Path.Combine(data,key);
        return File.Exists(path)?File.ReadAllText(path,utf):"null";
    }
    static string Json(object obj){return new JavaScriptSerializer().Serialize(obj);}
    static string Mime(string s){
        switch(Path.GetExtension(s)){
            case ".html":return "text/html; charset=utf-8";
            case ".css":return "text/css; charset=utf-8";
            case ".js":return "text/javascript; charset=utf-8";
            case ".jpg":return "image/jpeg";
            case ".png":return "image/png";
            case ".svg":return "image/svg+xml";
            case ".ico":return "image/x-icon";
            case ".webmanifest":return "application/manifest+json";
            default:return "text/plain; charset=utf-8";
        }
    }
    static void Send(NetworkStream s,int status,string mime,byte[] b){
        string cache=mime.StartsWith("image/")?"private, max-age=86400":"no-store";
        string h="HTTP/1.1 "+status+(status==200?" OK":" Error")+"\r\nConnection: close\r\nCache-Control: "+cache+
          "\r\nContent-Length: "+b.Length+"\r\nContent-Type: "+mime+"\r\nX-Content-Type-Options: nosniff\r\nReferrer-Policy: no-referrer\r\nX-Frame-Options: DENY\r\nContent-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self' https://api.github.com; img-src 'self' data: blob:; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'none'\r\n\r\n";
        byte[] headers=Encoding.ASCII.GetBytes(h);
        s.Write(headers,0,headers.Length);
        s.Write(b,0,b.Length);
    }
    static void Reply(NetworkStream s,int n,string value){
        Send(s,n,"application/json; charset=utf-8",utf.GetBytes(value));
    }
    static string[] IPs(){
        if(test)return new[]{"127.0.0.1"};
        var ips=new List<string>();
        foreach(var item in NetworkInterface.GetAllNetworkInterfaces()){
            if(item.OperationalStatus!=OperationalStatus.Up || item.NetworkInterfaceType==NetworkInterfaceType.Loopback)continue;
            foreach(var unicast in item.GetIPProperties().UnicastAddresses){
                var ip=unicast.Address;
                if(ip.AddressFamily!=AddressFamily.InterNetwork) continue;
                var b=ip.GetAddressBytes();
                if(b[0]==10 || b[0]==192 && b[1]==168 || b[0]==172 && b[1]>=16 && b[1]<=31)ips.Add(ip.ToString());
            }
        }
        return ips.Distinct().ToArray();
    }
    static void Revoke(){
        if(phone!=null)phone.Stop();
        phone=null;address="";secret="";code="";lastSeen=DateTime.MinValue;
    }
    static string Body(BufferedStream reader,int length){
        var b=new byte[length];
        int cur=0;
        while(cur<length){
            int next=reader.Read(b,cur,length-cur);
            if(next<=0)throw new IOException();
            cur+=next;
        }
        return utf.GetString(b);
    }
    static void Request(TcpClient c,bool owner){
        c.ReceiveTimeout=7500;c.SendTimeout=12000;c.NoDelay=true;
        NetworkStream s=c.GetStream();
        var input=new BufferedStream(s,8192);
        var chars=new StringBuilder();
        uint last=0;
        while(last!=0x0d0a0d0a){
            int n=input.ReadByte();
            if(n<0 || chars.Length>12000 || n>127)return;
            last=(last<<8)+(uint)n;chars.Append((char)n);
        }
        string[] lines=chars.ToString().Split(new[]{"\r\n"},StringSplitOptions.RemoveEmptyEntries);
        if(lines.Length<2)return;
        string[] req=lines[0].Split(' ');
        var h=new Dictionary<string,string>(StringComparer.OrdinalIgnoreCase);
        foreach(string line in lines.Skip(1)){
            int index=line.IndexOf(':');if(index<=0)return;
            string key=line.Substring(0,index).Trim();
            if(h.ContainsKey(key))return;
            h.Add(key,line.Substring(index+1).Trim());
        }
        string host=c.Client.LocalEndPoint.ToString();
        if(!h.ContainsKey("Host") || h["Host"]!=host || req.Length!=3 || (h.ContainsKey("Origin") && h["Origin"]!="http://"+host) || h.ContainsKey("Transfer-Encoding")){
            Reply(s,403,"{}");return;
        }
        string path=req[1].Split('?')[0];
        if(path=="/")path="/index.html";
        bool post=req[0]=="POST";
        if(!post && req[0]=="GET" && files.ContainsKey(path)){Send(s,200,Mime(path),files[path]);return;}
        if(!path.StartsWith("/api/") || !h.ContainsKey("X-Divination") || !(post||req[0]=="GET")){Reply(s,404,"{}");return;}
        string token=h["X-Divination"];
        int length=0;
        if(post && (!h.ContainsKey("Content-Length") || !Int32.TryParse(h["Content-Length"],out length) || length<0 || length>(owner && (path=="/api/profile"||path=="/api/sync/push")?26214400:262144))){
            Reply(s,413,"{}");return;
        }
        string body=post?Body(input,length):"";
        if(owner && post && token==admin && (path.StartsWith("/api/sync/")||path.StartsWith("/api/update/"))){
            Reply(s,200,Desktop(path,body));return;
        }
        string response="{}";int status=200;
        lock(gate){
            if(!owner && path=="/api/pair" && post){
                if(code.Length>0 && DateTime.UtcNow<validUntil && attempts++<8 && token==code){
                    code="";secret=RandomKey(32);lastSeen=DateTime.UtcNow;
                    response=Json(new {token=secret});
                }else status=403;
            }else if(owner ? token!=admin : secret.Length==0 || token!=secret){status=403;}
            else {
                if(!owner)lastSeen=DateTime.UtcNow;
                if(path=="/api/room"){
                    bool same=h.ContainsKey("X-Revision") && h["X-Revision"]==rev.ToString();
                    if(post && !same)status=409;
                    if(post && same){
                        if(!body.StartsWith("{") || !body.EndsWith("}")){status=400;}
                        else {
                            var parser=new JavaScriptSerializer{RecursionLimit=18,MaxJsonLength=262144};
                            var parsed=parser.DeserializeObject(body) as Dictionary<string,object>;
                            if(parsed==null || !parsed.ContainsKey("readings") || !parsed.ContainsKey("daily"))status=400;
                            else{Write("room.json",body);state=body;rev++;}
                        }
                    }
                    string day=DateTime.Now.ToString("yyyy-MM-dd");
                    bool connected=secret.Length>0 && (DateTime.UtcNow-lastSeen).TotalSeconds<9;
                    response="{\"rev\":"+rev+",\"date\":\""+day+"\",\"online\":"+(connected?"true":"false")+
                        ",\"listening\":"+(phone!=null?"true":"false")+(same&&!post?"":",\"room\":"+state)+"}";
                }else if(!owner)status=403;
                else if(path=="/api/profile"){
                    if(post){
                        if(h.ContainsKey("X-Before-Sync")&&File.Exists(Path.Combine(data,"profile.json")))
                            File.Copy(Path.Combine(data,"profile.json"),Path.Combine(data,"profile-before-sync.json"),true);
                        Write("profile.json",body);
                    }
                    else response=Read("profile.json");
                }else if(path=="/api/links" && !post){
                    response=Json(new {ips=IPs(),address=address,paired=secret.Length>0,code=DateTime.UtcNow<validUntil?code:""});
                }else if(path=="/api/enable" && post && IPs().Contains(body)){
                    Revoke();
                    try {
                        var ip=IPAddress.Parse(body);
                        phone=Start(ip,test?0:38767,false);
                        address="http://"+phone.LocalEndpoint.ToString()+"/";
                        code=(Convert.ToUInt32(RandomKey(4),16)%100000000).ToString("D8");
                        attempts=0;validUntil=DateTime.UtcNow.AddMinutes(5);
                        response=Json(new {address=address,code=code});
                    }catch{Revoke();status=503;}
                }else if(path=="/api/disable" && post)Revoke();
                else if(path=="/api/quit" && post)ThreadPool.QueueUserWorkItem(delegate{Thread.Sleep(300);done=true;});
                else status=404;
            }
        }
        Reply(s,status,response);
    }
    static TcpListener Start(IPAddress ip,int port,bool owner){
        var listener=new TcpListener(ip,port);
        listener.ExclusiveAddressUse=true;
        try{listener.Start();}catch(SocketException){listener.Stop();listener=new TcpListener(ip,0);listener.Start();}
        var thread=new Thread(delegate(){
            while(!done){
                TcpClient client=null;
                try{
                    client=listener.AcceptTcpClient();
                    if(!clients.Wait(0)){client.Close();continue;}
                    var current=client;
                    ThreadPool.QueueUserWorkItem(delegate {
                        try{using(current)Request(current,owner);}catch(Exception){}finally{clients.Release();}
                    });
                }catch{if(client!=null)client.Close();break;}
            }
        });
        thread.IsBackground=true;thread.Start();
        return listener;
    }
    [DllImport("user32.dll")] static extern IntPtr SendMessage(IntPtr w,int msg,IntPtr p,IntPtr l);
    [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr w);
    [DllImport("shell32.dll")] static extern int SetCurrentProcessExplicitAppUserModelID(string id);
    static EventWaitHandle wake;
    static void Window(string url){
        string edge=new[]{Environment.SpecialFolder.ProgramFilesX86,Environment.SpecialFolder.ProgramFiles,Environment.SpecialFolder.LocalApplicationData}
            .Select(f=>Path.Combine(Environment.GetFolderPath(f),@"Microsoft\Edge\Application\msedge.exe")).FirstOrDefault(p=>File.Exists(p));
        if(edge==null)throw new Exception("请先安装 Microsoft Edge。");
        string args="--app=\""+url+"\" --user-data-dir=\""+Path.Combine(data,"Window")+"\" --no-first-run --no-default-browser-check --disable-background-mode --disable-sync --disable-extensions --app-name=Divination --window-size=1340,870";
        var proc=Process.Start(new ProcessStartInfo(edge,args){UseShellExecute=false});
        IntPtr window=IntPtr.Zero;
        using(var icon=System.Drawing.Icon.ExtractAssociatedIcon(Application.ExecutablePath)){
            int missing=0;
            while(!done){
                Thread.Sleep(450);proc.Refresh();
                if(proc.HasExited)break;
                if(proc.MainWindowHandle!=IntPtr.Zero){
                    if(window!=proc.MainWindowHandle){
                        window=proc.MainWindowHandle;
                        SendMessage(window,128,IntPtr.Zero,icon.Handle);SendMessage(window,128,new IntPtr(1),icon.Handle);
                    }
                    missing=0;
                    if(wake.WaitOne(0))SetForegroundWindow(window);
                }else if(window!=IntPtr.Zero && ++missing>=8)break;
            }
            if(done && !proc.HasExited)proc.CloseMainWindow();
        }
    }
    [STAThread] static void Main(string[] args){
        test=args.Contains("--test");
        ServicePointManager.SecurityProtocol=SecurityProtocolType.Tls12;
        try{
            bool first;
            using(wake=new EventWaitHandle(false,EventResetMode.AutoReset,test?null:@"Local\DivinationDeckApp-1-Wake",out first)){
                if(!first){wake.Set();return;}
                data=Path.Combine(root,test?@"检验\testdata":"运行数据");
                Directory.CreateDirectory(data);
                using(var archive=new ZipArchive(Assembly.GetExecutingAssembly().GetManifestResourceStream("web"),ZipArchiveMode.Read)){
                    foreach(var e in archive.Entries)using(var x=e.Open())using(var m=new MemoryStream()){
                        if(e.Name.Length==0 || e.Name=="sw.js")continue;
                        x.CopyTo(m);files["/"+e.FullName.Replace('\\','/')]=m.ToArray();
                    }
                }
                state=Read("room.json");
                admin=RandomKey(32);
                var desk=Start(IPAddress.Loopback,test?0:38766,true);
                string url="http://"+desk.LocalEndpoint+"/#admin="+admin;
                if(test){
                    Write("session.url",url);while(!done)Thread.Sleep(100);
                    File.Delete(Path.Combine(data,"session.url"));
                }else{
                    SetCurrentProcessExplicitAppUserModelID("Divination.WheelOfFortune");
                    Window(url);
                }
                done=true;desk.Stop();Revoke();FinishUpdate();
            }
        }catch(Exception ex){
            if(!test)MessageBox.Show(ex.Message,"占卜",MessageBoxButtons.OK,MessageBoxIcon.Warning);
            else Console.Error.WriteLine(ex);
        }
    }
}
