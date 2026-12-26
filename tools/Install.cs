using System;
using System.IO;
using System.Diagnostics;
using System.Security.Cryptography;


static class Install {
    static int Main(string[] args){
        if(args.Length!=2||args[1]!=Path.GetFileName(args[1])||Path.GetExtension(args[1]).ToLowerInvariant()!=".exe")return 1;
        var dir=new DirectoryInfo(AppDomain.CurrentDomain.BaseDirectory);
        if(dir.Name!="更新"||dir.Parent.Name!="运行数据")return 1;
        string dest=Path.Combine(dir.Parent.Parent.FullName,args[1]);
        string next=Path.Combine(dir.FullName,"next.exe"),last=Path.Combine(dir.FullName,"previous.exe");
        try{
            try{using(var proc=Process.GetProcessById(Int32.Parse(args[0]))){if(!proc.WaitForExit(30000))return 1;}}
            catch(ArgumentException){}
            using(var file=File.OpenRead(next))
            using(var sha=SHA256.Create()){
                string digest=BitConverter.ToString(sha.ComputeHash(file)).Replace("-","").ToLowerInvariant();
                if(digest!=File.ReadAllText(Path.Combine(dir.FullName,"sha256.txt")))return 1;
                var newer=FileVersionInfo.GetVersionInfo(next);
                var older=FileVersionInfo.GetVersionInfo(dest);
                if(newer.ProductName!="占卜"||older.ProductName!="占卜"||new Version(newer.FileVersion)<=new Version(older.FileVersion))return 1;
            }
            File.Replace(next,dest,last);
            return 0;
        }catch(Exception ex){
            File.WriteAllText(Path.Combine(dir.FullName,"安装失败.txt"),"更新未完成。请退出占卜，检查文件权限后重试。错误码 "+ex.HResult);
            return 1;
        }
    }
}
