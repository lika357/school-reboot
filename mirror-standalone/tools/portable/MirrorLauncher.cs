using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Net;
using System.Net.Sockets;
using System.Reflection;
using System.Text;
using System.Threading;

internal static class MirrorLauncher
{
    private static readonly Assembly Launcher = Assembly.GetExecutingAssembly();
    private const string SourceResource = "Mirror.Source";
    private static readonly bool HasSource = Array.IndexOf(Launcher.GetManifestResourceNames(), SourceResource) >= 0;
    private static readonly Dictionary<string,string> Mime = new Dictionary<string,string>(StringComparer.OrdinalIgnoreCase)
    {
        {".html","text/html; charset=utf-8"}, {".js","text/javascript; charset=utf-8"}, {".mjs","text/javascript; charset=utf-8"},
        {".css","text/css; charset=utf-8"}, {".json","application/json"}, {".webp","image/webp"}, {".png","image/png"},
        {".jpg","image/jpeg"}, {".svg","image/svg+xml"}, {".mp3","audio/mpeg"}, {".glb","model/gltf-binary"},
        {".wasm","application/wasm"}, {".woff2","font/woff2"}, {".ico","image/x-icon"}
    };

    private static void Main(string[] args)
    {
        Console.OutputEncoding = Encoding.UTF8;
        if (Array.IndexOf(args, "--extract-source") >= 0)
        {
            Environment.ExitCode = ExtractSource();
            return;
        }
        Console.Title = "MIRROR — Школа открытий";
        var server = new TcpListener(IPAddress.Loopback, 17845);
        try { server.Start(); }
        catch (SocketException)
        {
            server = new TcpListener(IPAddress.Loopback, 0);
            server.Start();
        }
        string url = "http://127.0.0.1:" + ((IPEndPoint)server.LocalEndpoint).Port + "/";
        Console.WriteLine("MIRROR — Школа открытий");
        Console.WriteLine(url);
        Console.WriteLine("Оставьте это окно открытым во время игры. Ctrl+C завершает работу.");
        if (Array.IndexOf(args, "--no-browser") < 0)
        {
            try { Process.Start(new ProcessStartInfo(url) { UseShellExecute = true }); }
            catch { Console.WriteLine("Откройте ссылку выше в браузере."); }
        }
        Console.CancelKeyPress += delegate(object sender, ConsoleCancelEventArgs e) { e.Cancel = true; server.Stop(); };
        try
        {
            while (true)
            {
                TcpClient client = server.AcceptTcpClient();
                ThreadPool.QueueUserWorkItem(delegate { Serve(client); });
            }
        }
        catch (SocketException) { }
    }

    private static int ExtractSource()
    {
        if (!HasSource)
        {
            Console.Error.WriteLine("В этой сборке нет архива исходников.");
            return 1;
        }
        string destination = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "MIRROR-Source.zip");
        try
        {
            using (Stream source = Launcher.GetManifestResourceStream(SourceResource))
            using (FileStream output = new FileStream(destination, FileMode.CreateNew, FileAccess.Write))
                source.CopyTo(output);
            Console.WriteLine(destination);
            return 0;
        }
        catch (IOException e)
        {
            Console.Error.WriteLine("Не удалось создать " + destination + ": " + e.Message);
            return 1;
        }
        catch (UnauthorizedAccessException e)
        {
            Console.Error.WriteLine(e.Message);
            return 1;
        }
    }

    private static string ReadHeader(NetworkStream stream)
    {
        var bytes = new List<byte>();
        while (bytes.Count < 16384)
        {
            int current = stream.ReadByte();
            if (current < 0) return null;
            bytes.Add((byte)current);
            int n = bytes.Count;
            if (n >= 4 && bytes[n-4]==13 && bytes[n-3]==10 && bytes[n-2]==13 && bytes[n-1]==10)
                return Encoding.ASCII.GetString(bytes.ToArray());
        }
        return null;
    }

    private static void Serve(TcpClient client)
    {
        using (client)
        {
            client.ReceiveTimeout = 4000;
            client.SendTimeout = 12000;
            try
            {
                NetworkStream stream = client.GetStream();
                string header = ReadHeader(stream);
                if (header == null) return;
                string[] request = header.Substring(0, header.IndexOf("\r\n", StringComparison.Ordinal)).Split(' ');
                if (request.Length != 3 || (request[0] != "GET" && request[0] != "HEAD"))
                {
                    Respond(stream, "405 Method Not Allowed", "text/plain", 0);
                    return;
                }
                string path = Uri.UnescapeDataString(request[1].Split('?')[0]);
                if (path.Length == 0 || path[0] != '/' || path.IndexOf('\\') >= 0)
                {
                    Respond(stream, "400 Bad Request", "text/plain", 0);
                    return;
                }
                path = path.TrimStart('/');
                if (path == "mirror") path = "mirror/";
                if (path.Length == 0 || path.EndsWith("/")) path += "index.html";
                using (Stream payload = Launcher.GetManifestResourceStream(HasSource ? SourceResource : "Mirror.Site"))
                using (var zip = new ZipArchive(payload, ZipArchiveMode.Read))
                {
                    ZipArchiveEntry entry = zip.GetEntry(HasSource ? "dist/" + path : path);
                    if (entry == null)
                    {
                        Respond(stream, "404 Not Found", "text/plain", 0);
                        return;
                    }
                    string type;
                    if (!Mime.TryGetValue(Path.GetExtension(path), out type)) type = "application/octet-stream";
                    Respond(stream, "200 OK", type, entry.Length);
                    if (request[0] == "GET") using (Stream input = entry.Open()) input.CopyTo(stream);
                }
            }
            catch (IOException) { }
            catch (SocketException) { }
            catch (ArgumentException) { }
        }
    }

    private static void Respond(NetworkStream stream, string status, string type, long length)
    {
        string message = "HTTP/1.1 " + status + "\r\nContent-Type: " + type
            + "\r\nContent-Length: " + length + "\r\nConnection: close\r\nX-Content-Type-Options: nosniff\r\n\r\n";
        byte[] buffer = Encoding.ASCII.GetBytes(message);
        stream.Write(buffer, 0, buffer.Length);
    }
}
