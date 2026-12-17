// The Windows preview carries only the static build and listens on loopback.
package main

import (
	"embed"
	"fmt"
	"io/fs"
	"log"
	"mime"
	"net"
	"net/http"
	"os/exec"
	"runtime"
	"time"
)

//go:embed all:dist
var files embed.FS

func main() {
	root, err := fs.Sub(files, "dist")
	if err != nil {
		log.Fatal(err)
	}
	for ext, t := range map[string]string{".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2", ".wasm": "application/wasm", ".json": "application/json", ".xml": "application/xml"} {
		mime.AddExtensionType(ext, t)
	}
	listener, err := net.Listen("tcp", "127.0.0.1:5187")
	if err != nil {
		log.Fatal(err)
	}
	const url = "http://127.0.0.1:5187/"
	fmt.Println("Cherry Hills Missions V2  ", url)
	fmt.Println("Press F11 for full screen. Close this window to stop the preview.")
	if runtime.GOOS == "windows" {
		if err := exec.Command("rundll32.exe", "url.dll,FileProtocolHandler", url).Start(); err != nil {
			fmt.Println("Open the URL above in Edge.")
		}
	}
	server := http.Server{Handler: http.FileServer(http.FS(root)), ReadHeaderTimeout: 5 * time.Second}
	log.Fatal(server.Serve(listener))
}
