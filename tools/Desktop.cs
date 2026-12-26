using System;
using System.IO;
using System.Net;
using System.Text;
using System.Security.Cryptography;
using System.Diagnostics;
using System.Threading;
using System.Collections.Generic;
using System.Web.Script.Serialization;
using System.Windows.Forms;

partial class Divination {
    const int SyncLimit=24000000;
    static readonly object syncLock=new object(), updateLock=new object();
    static volatile bool installAfterExit;
    static volatile bool staging;
    static int installTicket;
    static string readyVersion="";
    static string updateDir {get{return Path.Combine(data,"更新");}}
    static string configPath {get{return Path.Combine(data,"sync.dat");}}
    static JavaScriptSerializer Parser(){return new JavaScriptSerializer{MaxJsonLength=SyncLimit,RecursionLimit=16};}
    class Account {
        public string url{get;set;} public string login{get;set;} public string password{get;set;}
        public string key{get;set;} public string salt{get;set;} public string id{get;set;}
        public bool auto;
    }
    class Push {public string doc{get;set;} public string etag{get;set;} public string id{get;set;}}
    class Document {public string doc="",etag="";}
    static Account AccountFromDisk(){
        if(!File.Exists(configPath))return null;
        byte[] bytes=ProtectedData.Unprotect(File.ReadAllBytes(configPath),null,DataProtectionScope.CurrentUser);
        return Parser().Deserialize<Account>(utf.GetString(bytes));
    }
    static void SaveAccount(Account account){
        byte[] bytes=ProtectedData.Protect(utf.GetBytes(Json(account)),null,DataProtectionScope.CurrentUser);
        string temp=configPath+".tmp";
        File.WriteAllBytes(temp,bytes);
        if(File.Exists(configPath))File.Replace(temp,configPath,null);else File.Move(temp,configPath);
    }
    static Uri ArchiveUri(Account account){
        Uri uri;
        if(!Uri.TryCreate(account.url,UriKind.Absolute,out uri)||!String.IsNullOrEmpty(uri.UserInfo)||
           uri.Query!=""||uri.Fragment!=""||!(uri.Scheme=="https"||(test&&uri.Scheme=="http"&&uri.IsLoopback))||
           String.IsNullOrWhiteSpace(account.login)||account.login.Contains(":")||String.IsNullOrEmpty(account.password))
            throw new InvalidDataException("请填写 HTTPS 目录、用户名和应用密码。");
        return new Uri(uri.AbsoluteUri.TrimEnd('/')+"/Divination-v1.json");
    }
    static HttpWebRequest RequestFor(Uri uri,int timeout){
        var req=(HttpWebRequest)WebRequest.Create(uri);
        req.Timeout=timeout;req.ReadWriteTimeout=timeout;
        req.UserAgent="Divination-Windows";
        req.AllowAutoRedirect=false;
        req.UseDefaultCredentials=false;req.PreAuthenticate=false;
        req.CachePolicy=new System.Net.Cache.RequestCachePolicy(System.Net.Cache.RequestCacheLevel.NoCacheNoStore);
        return req;
    }
    static byte[] ReadBytes(Stream input,int limit){
        using(var memory=new MemoryStream()){
            byte[] block=new byte[32768];int read;
            while((read=input.Read(block,0,block.Length))>0){
                if(memory.Length+read>limit)throw new InvalidDataException("远端文件超过限制。");
                memory.Write(block,0,read);
            }
            return memory.ToArray();
        }
    }
    static bool StrongETag(string e){
        return e!=null&&e.Length>=2&&e.Length<512&&e[0]=='"'&&e[e.Length-1]=='"'&&
            e.Substring(1,e.Length-2).IndexOfAny(new[]{'"','\r','\n'})<0;
    }
    static Document Dav(Account a,Push change){
        var request=RequestFor(ArchiveUri(a),25000);
        request.Headers[HttpRequestHeader.Authorization]="Basic "+Convert.ToBase64String(utf.GetBytes(a.login+":"+a.password));
        if(change!=null){
            if(a.id!=change.id||String.IsNullOrEmpty(change.doc)||!change.doc.StartsWith("{"))throw new InvalidDataException("连接已更改，请重试。");
            if(change.etag=="")request.Headers[HttpRequestHeader.IfNoneMatch]="*";
            else if(StrongETag(change.etag))request.Headers[HttpRequestHeader.IfMatch]=change.etag;
            else throw new InvalidDataException("同步需要强 ETag。");
            request.Method="PUT";request.ContentType="application/json";
            byte[] bytes=utf.GetBytes(change.doc);request.ContentLength=bytes.Length;
            using(var stream=request.GetRequestStream())stream.Write(bytes,0,bytes.Length);
        }
        try{
            using(var res=(HttpWebResponse)request.GetResponse()){
                if((int)res.StatusCode<200||(int)res.StatusCode>=300)throw new InvalidDataException("请填写可直接访问的 WebDAV 目录，不能使用跳转链接。");
                if(change!=null)return null;
                string tag=res.Headers[HttpResponseHeader.ETag];
                if(!StrongETag(tag))throw new InvalidDataException("服务器未提供强 ETag，已停止同步。");
                var doc=utf.GetString(ReadBytes(res.GetResponseStream(),SyncLimit));
                if(doc.Length<16)throw new InvalidDataException("同步文件为空或不完整，已停止覆盖。");
                return new Document{doc=doc,etag=tag};
            }
        }catch(WebException e){
            using(var reply=e.Response as HttpWebResponse){
                if(reply==null)throw;
                if(change==null&&reply.StatusCode==HttpStatusCode.NotFound)return new Document();
                if(change!=null&&(int)reply.StatusCode==412)return new Document();
                throw new InvalidDataException("WebDAV 返回 "+(int)reply.StatusCode+"，请核对目录、权限与应用密码。");
            }
        }
    }
    static string Sync(string route,string body){
        lock(syncLock){
            if(route=="clear"){
                if(File.Exists(configPath))File.Delete(configPath);
                return Json(new {configured=false});
            }
            var parser=Parser();
            if(route=="probe"||route=="configure"){
                var a=parser.Deserialize<Account>(body);
                ArchiveUri(a);
                if(route=="probe"){
                    var remote=Dav(a,null);
                    if(remote.doc==""){
                        var validate=RequestFor(new Uri(ArchiveUri(a),"."),25000);
                        validate.Method="PROPFIND";
                        validate.Headers["Depth"]="0";
                        validate.Headers[HttpRequestHeader.Authorization]="Basic "+Convert.ToBase64String(utf.GetBytes(a.login+":"+a.password));
                        validate.ContentLength=0;
                        using(var reply=(HttpWebResponse)validate.GetResponse()){
                            if((int)reply.StatusCode!=207)throw new InvalidDataException("未找到可用的 WebDAV 目录。");
                        }
                    }
                    return parser.Serialize(remote);
                }
                if(Convert.FromBase64String(a.key).Length!=32||Convert.FromBase64String(a.salt).Length!=16)throw new InvalidDataException("同步口令无效。");
                a.id=RandomKey(16);SaveAccount(a);
                return Json(new {configured=true});
            }
            Account account=AccountFromDisk();
            if(route=="status"){
                if(account==null)return Json(new {configured=false});
                return Json(new {configured=true,account.url,account.login,account.auto});
            }
            if(account==null)throw new InvalidDataException("请先配置 WebDAV。");
            if(route=="auto"){account.auto=body=="on";SaveAccount(account);return "{}";}
            if(route=="pull"){
                Document value=Dav(account,null);
                return parser.Serialize(new {value.doc,value.etag,account.salt,account.key,account.id});
            }
            if(route=="push")return Json(new {retry=Dav(account,parser.Deserialize<Push>(body))!=null});
            throw new InvalidDataException("未知操作。");
        }
    }
    static string Desktop(string path,string body){
        try{
            if(path.StartsWith("/api/sync/"))return Sync(path.Substring(10),body);
            if(path=="/api/update/status")return Json(new {ready=installAfterExit,staging,version=readyVersion});
            if(path=="/api/update/cancel"){Interlocked.Increment(ref installTicket);installAfterExit=false;readyVersion="";return "{}";}
            if(path=="/api/update/stage")return StageUpdate(body);
            return Json(new {error="未知操作。"});
        }catch(InvalidDataException ex){return Json(new {error=ex.Message});}
        catch(WebException){return Json(new {error="连接失败，请检查网络或服务器地址后重试。"});}
        catch(CryptographicException){return Json(new {error="无法读取这台电脑的同步配置，请重新设置。"});}
        catch(Exception){return Json(new {error="操作失败，请检查目录权限、可用空间或账户配置。"});}
    }

    const string official="BioPeach/Divination";
    class Release {public string tag_name{get;set;} public bool draft{get;set;} public bool prerelease{get;set;} public Package[] assets{get;set;}}
    class Package {public string name{get;set;} public string digest{get;set;} public string browser_download_url{get;set;} public long size{get;set;}}
    static byte[] FetchReleaseFile(Uri uri,int max){
        for(int i=0;i<4;i++){
            var req=RequestFor(uri,45000);
            using(var response=(HttpWebResponse)req.GetResponse()){
                if(response.StatusCode==HttpStatusCode.OK)return ReadBytes(response.GetResponseStream(),max);
                string location=response.Headers[HttpResponseHeader.Location];
                if((int)response.StatusCode<300||(int)response.StatusCode>399||String.IsNullOrEmpty(location))
                    throw new InvalidDataException("未找到正式发布文件。");
                uri=new Uri(uri,location);
                if(uri.Scheme!="https"||!uri.IsDefaultPort||uri.UserInfo!=""||
                   !(uri.Host=="github.com"||uri.Host=="release-assets.githubusercontent.com"||uri.Host=="objects.githubusercontent.com"))
                    throw new InvalidDataException("下载地址不受支持。");
            }
        }
        throw new InvalidDataException("下载跳转过多。");
    }
    static string StageUpdate(string version){
        lock(updateLock){
            int ticket=Volatile.Read(ref installTicket);
            staging=true;
            try{
                Version target;
                var current=System.Reflection.Assembly.GetExecutingAssembly().GetName().Version;
                if(!Version.TryParse(version,out target)||target.Build<0||target.Revision!=-1||target<=current)
                    throw new InvalidDataException("仅可安装更高版本。");
                if(installAfterExit&&readyVersion==version)return Json(new {ready=true,version});
                var release=Parser().Deserialize<Release>(utf.GetString(FetchReleaseFile(new Uri("https://api.github.com/repos/"+official+"/releases/latest"),1048576)));
                if(release.draft||release.prerelease||release.tag_name!="v"+target)throw new InvalidDataException("请等待对应的正式版发布。");
                const string file="Divination-Windows.exe";
                var asset=Array.Find(release.assets,x=>x.name==file);
                string url="https://github.com/"+official+"/releases/download/"+release.tag_name+"/"+file;
                if(asset==null||asset.browser_download_url!=url||asset.size<1||asset.size>209715200||String.IsNullOrEmpty(asset.digest))
                    throw new InvalidDataException("缺少正式安装包或校验信息。");
                var bytes=FetchReleaseFile(new Uri(url),209715200);
                string digest;
                using(var sha=SHA256.Create())digest=BitConverter.ToString(sha.ComputeHash(bytes)).Replace("-","").ToLowerInvariant();
                if(bytes.Length!=asset.size||"sha256:"+digest!=asset.digest)throw new InvalidDataException("安装包校验失败，未安排安装。");
                Directory.CreateDirectory(updateDir);
                string next=Path.Combine(updateDir,"next.exe");
                installAfterExit=false;
                File.WriteAllBytes(next,bytes);
                var info=FileVersionInfo.GetVersionInfo(next);
                if(info.ProductName!="占卜"||info.FileVersion!=version+".0")throw new InvalidDataException("安装包的版本或产品名称不匹配。");
                readyVersion=version;
                File.WriteAllText(Path.Combine(updateDir,"sha256.txt"),digest);
                installAfterExit=true;
                if(ticket!=Volatile.Read(ref installTicket)){installAfterExit=false;readyVersion="";return Json(new {ready=false});}
                return Json(new {ready=true,version});
            }finally{staging=false;}
        }
    }
    static void FinishUpdate(){
        if(test||!installAfterExit)return;
        try{
            string helper=Path.Combine(updateDir,"Install.exe");
            using(var input=System.Reflection.Assembly.GetExecutingAssembly().GetManifestResourceStream("installer"))
            using(var output=File.Create(helper))input.CopyTo(output);
            var args=Process.GetCurrentProcess().Id+" \""+Path.GetFileName(Application.ExecutablePath)+"\"";
            Process.Start(new ProcessStartInfo(helper,args){UseShellExecute=false,CreateNoWindow=true,WindowStyle=ProcessWindowStyle.Hidden});
        }catch{MessageBox.Show("更新尚未安装，原程序可继续使用。请重新检查更新。","占卜");}
    }
}
