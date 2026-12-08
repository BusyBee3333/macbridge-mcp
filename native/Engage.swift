import Cocoa
import ApplicationServices
import ScreenCaptureKit
import Vision
import CryptoKit
import Darwin

func failure(_ message: String) -> NSError { NSError(domain: "Engage", code: 1, userInfo: [NSLocalizedDescriptionKey: message]) }
let stateDir = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Application Support/MCP Engage Remote")
let socketPath = stateDir.appendingPathComponent("native.sock").path
let stopPath = stateDir.appendingPathComponent("DISCONNECTED").path

@MainActor final class Agent: NSObject, NSApplicationDelegate {
    var statusItem: NSStatusItem!
    var elements: [String: AXUIElement] = [:]
    var snapshotTime = Date.distantPast
    var heldKeys = Set<CGKeyCode>()
    var heldMouse = false
    var testingWindow: NSWindow?
    var lastHash: String?
    var managed: [String: Process] = [:]
    var supervisor: Timer?
    var signalSources:[DispatchSourceSignal]=[]
    func supervise() {
        if FileManager.default.fileExists(atPath: stopPath) {
            for p in managed.values where p.isRunning { p.terminate() }
            return
        }
        guard let bytes=try? Data(contentsOf:stateDir.appendingPathComponent("runtime.json")), let config=(try? JSONSerialization.jsonObject(with:bytes)) as? [String:String], let repo=config["repository"], let node=config["node"] else { return }
        var programs=["http":"http-server.mjs"]
        if let tc=try? Data(contentsOf:stateDir.appendingPathComponent("tunnel.json")), let tj=(try? JSONSerialization.jsonObject(with:tc)) as? [String:Any], tj["enabled"] as? Bool == true { programs["tunnel"]="scripts/tunnel-runner.mjs" }
        for (name,p) in managed where programs[name] == nil && p.isRunning { p.terminate() }
        for (name,script) in programs {
            if managed[name]?.isRunning == true { continue }
            let p=Process();p.executableURL=URL(fileURLWithPath:node);p.arguments=[repo+"/"+script];p.currentDirectoryURL=URL(fileURLWithPath:repo)
            p.environment=["HOME":FileManager.default.homeDirectoryForCurrentUser.path,"PATH":"/opt/homebrew/bin:/usr/bin:/bin:/usr/sbin:/sbin"]
            p.standardInput=FileHandle.nullDevice;p.standardOutput=FileHandle.nullDevice;p.standardError=FileHandle.nullDevice
            do { try p.run();managed[name]=p } catch { }
        }
    }
    func applicationWillTerminate(_ notification: Notification) { releaseKeys();for p in managed.values where p.isRunning { p.terminate() } }

    func applicationDidFinishLaunching(_ notification: Notification) {
        for sig in [SIGTERM,SIGINT] { signal(sig,SIG_IGN);let source=DispatchSource.makeSignalSource(signal:sig,queue:.main);source.setEventHandler { NSApp.terminate(nil) };source.resume();signalSources.append(source) }
        let mainMenu=NSMenu();let editItem=NSMenuItem(title:"Edit",action:nil,keyEquivalent:"");let edit=NSMenu(title:"Edit")
        edit.addItem(withTitle:"Select All",action:#selector(NSText.selectAll(_:)),keyEquivalent:"a")
        edit.addItem(withTitle:"Copy",action:#selector(NSText.copy(_:)),keyEquivalent:"c")
        edit.addItem(withTitle:"Paste",action:#selector(NSText.paste(_:)),keyEquivalent:"v")
        editItem.submenu=edit;mainMenu.addItem(editItem);NSApp.mainMenu=mainMenu
        statusItem = NSStatusBar.system.statusItem(withLength: NSStatusItem.variableLength)
        statusItem.button?.title = "Engage"
        let menu = NSMenu()
        for (title, action) in [("Request permissions", #selector(permissions)), ("Emergency disconnect", #selector(disconnect)), ("Reconnect locally", #selector(reconnect)), ("Quit", #selector(quit))] {
            let item = NSMenuItem(title: title, action: action, keyEquivalent: ""); item.target = self; menu.addItem(item)
        }
        statusItem.menu = menu
        DispatchQueue.global().async { serve(self) }
        supervise()
        supervisor=Timer.scheduledTimer(withTimeInterval:5,repeats:true){ _ in Task { @MainActor in self.supervise() } }

    }
    @objc func permissions() {
        _ = AXIsProcessTrustedWithOptions([kAXTrustedCheckOptionPrompt.takeUnretainedValue() as String: true] as CFDictionary)
        _ = CGRequestScreenCaptureAccess()
    }
    @objc func disconnect() { try? Data().write(to: URL(fileURLWithPath: stopPath)); releaseKeys(); supervise(); statusItem.button?.title = "Engage OFF" }
    @objc func reconnect() { try? FileManager.default.removeItem(atPath: stopPath); statusItem.button?.title = "Engage"; supervise() }
    @objc func quit() { releaseKeys(); NSApplication.shared.terminate(nil) }
    func releaseKeys() { for key in heldKeys { CGEvent(keyboardEventSource: nil, virtualKey: key, keyDown: false)?.post(tap: .cghidEventTap) }; heldKeys.removeAll(); if heldMouse { CGEvent(mouseEventSource:nil,mouseType:.leftMouseUp,mouseCursorPosition:CGEvent(source:nil)?.location ?? .zero,mouseButton:.left)?.post(tap:.cghidEventTap);heldMouse=false } }
    func ax(_ element: AXUIElement, _ name: String) -> CFTypeRef? { var value: CFTypeRef?; AXUIElementCopyAttributeValue(element, name as CFString, &value); return value }
    func checkAX() throws { if !AXIsProcessTrusted() { throw failure("Accessibility permission required for MCP Engage Remote.app") } }
    func app(_ a: [String: Any]) throws -> NSRunningApplication {
        if let pid = a["pid"] as? Int, let app = NSRunningApplication(processIdentifier: pid_t(pid)) { return app }
        if let name = a["app"] as? String, let app = NSWorkspace.shared.runningApplications.first(where: { $0.bundleIdentifier == name || $0.localizedName == name }) { return app }
        throw failure("Specify a running app bundle identifier/name or pid")
    }
    func displays() -> [[String: Any]] {
        var count: UInt32 = 0; CGGetActiveDisplayList(0, nil, &count)
        var ids = [CGDirectDisplayID](repeating: 0, count: Int(count)); CGGetActiveDisplayList(count, &ids, &count)
        return ids.map { id in
            let b = CGDisplayBounds(id), m = CGDisplayCopyDisplayMode(id)
            let modes = (CGDisplayCopyAllDisplayModes(id, nil) as? [CGDisplayMode] ?? []).enumerated().map { i, mode in ["index": i, "width": mode.width, "height": mode.height, "pixelWidth": mode.pixelWidth, "pixelHeight": mode.pixelHeight, "refreshRate": mode.refreshRate] as [String: Any] }
            return ["id": id, "x": b.origin.x, "y": b.origin.y, "width": b.width, "height": b.height, "pixelWidth": m?.pixelWidth ?? 0, "pixelHeight": m?.pixelHeight ?? 0, "main": id == CGMainDisplayID(), "modes": modes]
        }
    }
    func snapshot(_ a: [String: Any]) throws -> Any {
        try checkAX(); elements.removeAll(); snapshotTime = Date()
        let target = try app(a); let root = AXUIElementCreateApplication(target.processIdentifier)
        AXUIElementSetMessagingTimeout(root, 2)
        var count = 0; let limit = min(a["limit"] as? Int ?? 300, 1000), depthLimit = min(a["depth"] as? Int ?? 8, 15)
        func walk(_ e: AXUIElement, _ depth: Int) -> [String: Any] {
            count += 1; let id = UUID().uuidString; elements[id] = e
            var out: [String: Any] = ["id": id]
            for key in ["AXRole", "AXSubrole", "AXTitle", "AXDescription", "AXHelp", "AXIdentifier", "AXEnabled", "AXValue"] {
                if let val = ax(e, key) { if let s = val as? String { out[key] = String(s.prefix(2000)) } else if let n = val as? NSNumber { out[key] = n } }
            }
            if let pv = ax(e, "AXPosition"), CFGetTypeID(pv) == AXValueGetTypeID(), let sv = ax(e, "AXSize"), CFGetTypeID(sv) == AXValueGetTypeID() {
                var point = CGPoint.zero; var size = CGSize.zero
                AXValueGetValue(pv as! AXValue, .cgPoint, &point); AXValueGetValue(sv as! AXValue, .cgSize, &size)
                out["bounds"] = ["x":point.x,"y":point.y,"width":size.width,"height":size.height]
            }
            var actions: CFArray?; AXUIElementCopyActionNames(e, &actions); out["actions"] = actions as? [String] ?? []
            if depth < depthLimit, let children = ax(e, "AXChildren") as? [AXUIElement] {
                var nodes: [[String: Any]] = []; for child in children { if count >= limit { break }; nodes.append(walk(child, depth + 1)) }; out["children"] = nodes
            }
            return out
        }
        return ["pid": target.processIdentifier, "tree": walk(root, 0), "count": count, "truncated": count >= limit, "expiresInSeconds": 120]
    }
    func screenshot(_ a: [String: Any]) async throws -> [String: Any] {
        guard CGPreflightScreenCaptureAccess() else { throw failure("Screen Recording permission required for MCP Engage Remote.app") }
        let content = try await SCShareableContent.excludingDesktopWindows(false, onScreenWindowsOnly: true)
        let config = SCStreamConfiguration(); config.showsCursor = a["cursor"] as? Bool ?? true
        let filter: SCContentFilter
        var width: CGFloat, height: CGFloat, origin = CGPoint.zero
        if let windowID = a["windowId"] as? UInt32 {
            guard let w = content.windows.first(where: { $0.windowID == windowID }) else { throw failure("Window unavailable") }
            filter = SCContentFilter(desktopIndependentWindow: w); width = w.frame.width; height = w.frame.height; origin = w.frame.origin
        } else {
            guard let d = content.displays.first(where: { $0.displayID == (a["displayId"] as? UInt32 ?? CGMainDisplayID()) }) else { throw failure("No display. Log in to Aqua and attach a physical or virtual display") }
            filter = SCContentFilter(display: d, excludingWindows: []); width = d.frame.width; height = d.frame.height; origin = d.frame.origin
        }
        if let r = a["region"] as? [String: Double], let x = r["x"], let y = r["y"], let w = r["width"], let h = r["height"] {
            guard x >= 0, y >= 0, w > 0, h > 0, x+w <= width, y+h <= height else { throw failure("Region outside capture bounds") }
            config.sourceRect = CGRect(x: x, y: y, width: w, height: h); origin.x += x; origin.y += y; width = w; height = h
        }
        let scale = min(1, CGFloat(a["maxWidth"] as? Int ?? 1600)/width)
        config.width = max(1, Int(width*scale)); config.height = max(1, Int(height*scale))
        let img = try await SCScreenshotManager.captureImage(contentFilter: filter, configuration: config)
        if a["ocr"] as? Bool == true {
            let request = VNRecognizeTextRequest(); request.recognitionLevel = .accurate
            try VNImageRequestHandler(cgImage: img).perform([request])
            return ["text": (request.results ?? []).map { o in ["text": o.topCandidates(1).first?.string ?? "", "confidence": o.topCandidates(1).first?.confidence ?? 0, "x": o.boundingBox.origin.x, "y": o.boundingBox.origin.y, "width": o.boundingBox.width, "height": o.boundingBox.height] as [String: Any] }, "coordinates": "normalized, bottom-left origin"]
        }
        let bitmap = NSBitmapImageRep(cgImage: img)
        guard let jpg = bitmap.representation(using: .jpeg, properties: [.compressionFactor: min(0.95, max(0.1, a["quality"] as? Double ?? 0.65))]) else { throw failure("Image encoding failed") }
        let hash = SHA256.hash(data: jpg).map { String(format: "%02x", $0) }.joined()
        let changed = hash != (a["previousHash"] as? String)
        var out: [String: Any] = ["originX": origin.x, "originY": origin.y, "hash": hash, "changed": changed, "width": img.width, "height": img.height, "captureWidth": width, "captureHeight": height, "mimeType": "image/jpeg"]
        if changed || a["onlyChanged"] as? Bool != true { out["data"] = jpg.base64EncodedString() }; return out
    }
    func input(_ a: [String: Any]) throws -> Any {
        try checkAX(); let action = a["action"] as? String ?? ""
        let point = CGPoint(x: a["x"] as? Double ?? CGEvent(source: nil)!.location.x, y: a["y"] as? Double ?? CGEvent(source: nil)!.location.y)
        var flags: CGEventFlags = []
        for key in a["modifiers"] as? [String] ?? [] { flags.formUnion(["cmd": .maskCommand, "ctrl": .maskControl, "alt": .maskAlternate, "shift": .maskShift][key] ?? []) }
        func mouse(_ type: CGEventType, _ button: CGMouseButton, _ clicks: Int64 = 1) {
            let e = CGEvent(mouseEventSource: nil, mouseType: type, mouseCursorPosition: point, mouseButton: button); e?.flags = flags; e?.setIntegerValueField(.mouseEventClickState, value: clicks); e?.post(tap: .cghidEventTap)
        }
        switch action {
        case "move": mouse(.mouseMoved, .left)
        case "click", "doubleClick", "rightClick":
            let right = action == "rightClick"
            for n in 1...(action == "doubleClick" ? 2 : 1) { mouse(right ? .rightMouseDown : .leftMouseDown, right ? .right : .left, Int64(n)); mouse(right ? .rightMouseUp : .leftMouseUp, right ? .right : .left, Int64(n)) }
        case "mouseDown": mouse(.leftMouseDown, .left); heldMouse=true; Task { try? await Task.sleep(nanoseconds:10_000_000_000);self.releaseKeys() }
        case "drag": mouse(.leftMouseDragged, .left)
        case "mouseUp": mouse(.leftMouseUp, .left); heldMouse=false
        case "scroll":
            CGEvent(scrollWheelEvent2Source: nil, units: .pixel, wheelCount: 2, wheel1: Int32(a["dy"] as? Int ?? 0), wheel2: Int32(a["dx"] as? Int ?? 0), wheel3: 0)?.post(tap: .cghidEventTap)
        case "type":
            let chars = Array((a["text"] as? String ?? "").utf16)
            for offset in stride(from: 0, to: chars.count, by: 100) {
                let chunk = Array(chars[offset..<min(offset+100, chars.count)])
                for down in [true, false] { let e = CGEvent(keyboardEventSource: nil, virtualKey: 0, keyDown: down); e?.flags = []; e?.keyboardSetUnicodeString(stringLength: chunk.count, unicodeString: chunk); e?.post(tap: .cghidEventTap) }
            }
        case "key", "keyDown", "keyUp":
            let names: [String: Int] = ["return":36,"tab":48,"space":49,"delete":51,"esc":53,"cmd":55,"shift":56,"alt":58,"ctrl":59,"left":123,"right":124,"down":125,"up":126,"home":115,"end":119,"page-up":116,"page-down":121,"a":0,"s":1,"d":2,"f":3,"h":4,"g":5,"z":6,"x":7,"c":8,"v":9,"b":11,"q":12,"w":13,"e":14,"r":15,"y":16,"t":17,"1":18,"2":19,"3":20,"4":21,"6":22,"5":23,"9":25,"7":26,"8":28,"0":29,"o":31,"u":32,"i":34,"p":35,"l":37,"j":38,"k":40,"n":45,"m":46]
            guard let code = a["keyCode"] as? Int ?? names[a["key"] as? String ?? ""], code >= 0, code <= 127 else { throw failure("Unknown key; specify physical macOS keyCode 0...127") }
            for down in (action == "key" ? [true,false] : [action == "keyDown"]) { let e = CGEvent(keyboardEventSource: nil, virtualKey: CGKeyCode(code), keyDown: down); e?.flags = flags; e?.post(tap: .cghidEventTap); if down { heldKeys.insert(CGKeyCode(code)) } else { heldKeys.remove(CGKeyCode(code)) } }
            if action == "keyDown" { Task { try? await Task.sleep(nanoseconds: 10_000_000_000); self.releaseKeys() } }
        case "releaseAll": releaseKeys()
        default: throw failure("Unknown input action")
        }; return ["ok": true]
    }
    func handle(_ a: [String: Any]) async throws -> Any {
        let op = a["op"] as? String ?? ""
        if FileManager.default.fileExists(atPath: stopPath) && !["diagnostics", "disconnect"].contains(op) { throw failure("Emergency disconnect is active; reconnect using the local menu") }
        switch op {
        case "diagnostics":
            return ["pid": getpid(), "bundle": Bundle.main.bundleIdentifier ?? "unbundled", "accessibility": AXIsProcessTrusted(), "screenRecording": CGPreflightScreenCaptureAccess(), "inputMonitoringRequired": false, "displays": displays(), "session": CGSessionCopyCurrentDictionary() as? [String: Any] ?? [:], "disconnected": FileManager.default.fileExists(atPath: stopPath)]
        case "permissions": permissions(); return ["requested": true]
        case "disconnect": disconnect(); return ["disconnected": true]
        case "displays": return displays()
        case "displayMode":
            let id = CGDirectDisplayID(a["displayId"] as? UInt32 ?? CGMainDisplayID())
            let modes = CGDisplayCopyAllDisplayModes(id, nil) as? [CGDisplayMode] ?? []
            guard let index = a["index"] as? Int, modes.indices.contains(index) else { throw failure("Invalid display mode index") }
            guard CGDisplaySetDisplayMode(id, modes[index], nil) == .success else { throw failure("Display mode change failed") }; return displays()
        case "screenshot": return try await screenshot(a)
        case "cursor": let p = CGEvent(source: nil)!.location; return ["x":p.x,"y":p.y]
        case "input": return try input(a)
        case "batch":
            let actions = a["actions"] as? [[String:Any]] ?? []; guard actions.count <= 100 else { throw failure("Batch limit 100") }
            var results: [Any] = []; defer { releaseKeys() }
            for action in actions { results.append(try input(action)); try await Task.sleep(nanoseconds: 100_000_000) }; return results
        case "apps": return NSWorkspace.shared.runningApplications.map { ["pid": $0.processIdentifier, "name": $0.localizedName ?? "", "bundle": $0.bundleIdentifier ?? "", "active": $0.isActive] as [String: Any] }
        case "activate": let target=try app(a);if target.processIdentifier == getpid() { NSApp.activate(ignoringOtherApps:true) } else if !target.isActive && !target.activate(options: []) { throw failure("Activation failed") }; return ["ok":true]
        case "quit": guard try app(a).terminate() else { throw failure("Application refused quit; unsaved work may need attention") }; return ["requested":true]
        case "launch":
            guard let name = a["app"] as? String else { throw failure("app required") }
            let url = NSWorkspace.shared.urlForApplication(withBundleIdentifier: name) ?? URL(fileURLWithPath: "/Applications/\(name).app")
            let opened = try await NSWorkspace.shared.openApplication(at: url, configuration: NSWorkspace.OpenConfiguration()); return ["pid":opened.processIdentifier]
        case "windows": return (CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] ?? []).map { w in w.filter { ["kCGWindowNumber", "kCGWindowOwnerPID", "kCGWindowOwnerName", "kCGWindowName", "kCGWindowBounds", "kCGWindowLayer"].contains($0.key) } }
        case "snapshot": return try snapshot(a)
        case "element":
            try checkAX(); guard Date().timeIntervalSince(snapshotTime) < 120, let id = a["id"] as? String, let e = elements[id] else { throw failure("Stale element; get a fresh accessibility snapshot") }
            let action = a["action"] as? String ?? "AXPress"; var result: AXError
            if action == "setValue" { result = AXUIElementSetAttributeValue(e, "AXValue" as CFString, (a["value"] as? String ?? "") as CFString) }
            else { guard ["AXPress","AXRaise","AXShowMenu","AXConfirm","AXCancel","AXIncrement","AXDecrement"].contains(action) else { throw failure("Unsupported AX action") }; result = AXUIElementPerformAction(e, action as CFString) }
            guard result == .success else { throw failure("AX operation failed: \(result.rawValue)") }; return ["ok":true]
        case "window":
            try checkAX(); let target = AXUIElementCreateApplication(try app(a).processIdentifier)
            guard let windows = ax(target,"AXWindows") as? [AXUIElement], let index = a["index"] as? Int, windows.indices.contains(index) else { throw failure("Invalid window index") }; let w = windows[index]
            if a["close"] as? Bool == true { guard let close = ax(w,"AXCloseButton"), AXUIElementPerformAction(close as! AXUIElement,"AXPress" as CFString) == .success else { throw failure("Cannot close window") } }
            if let x=a["x"] as? Double, let y=a["y"] as? Double { var p=CGPoint(x:x,y:y); guard AXUIElementSetAttributeValue(w,"AXPosition" as CFString,AXValueCreate(.cgPoint,&p)!) == .success else { throw failure("Cannot position window") } }
            if let width=a["width"] as? Double, let height=a["height"] as? Double { var size=CGSize(width:width,height:height); guard AXUIElementSetAttributeValue(w,"AXSize" as CFString,AXValueCreate(.cgSize,&size)!) == .success else { throw failure("Cannot resize window") } }; return ["ok":true]
        case "clipboardRead": return ["text": NSPasteboard.general.string(forType: .string) ?? ""]
        case "clipboardWrite": NSPasteboard.general.clearContents(); NSPasteboard.general.setString(a["text"] as? String ?? "", forType: .string); return ["ok":true]
        case "applescript":
            guard let source=a["source"] as? String, source.count <= 32000 else { throw failure("Invalid AppleScript") }
            var error: NSDictionary?; let result = NSAppleScript(source:source)?.executeAndReturnError(&error); if let error { throw failure(error.description) }; return ["result":result?.stringValue ?? ""]
        case "reveal": guard let path = a["path"] as? String else { throw failure("path required") }; NSWorkspace.shared.activateFileViewerSelecting([URL(fileURLWithPath:path)]); return ["ok":true]
        case "testWindow":
            if testingWindow == nil {
                let w=NSWindow(contentRect:NSRect(x:100,y:100,width:500,height:230),styleMask:[.titled,.closable,.resizable],backing:.buffered,defer:false);w.title="MCP Engage Acceptance Test"
                let field=NSTextField(frame:NSRect(x:30,y:120,width:440,height:30));field.placeholderString="Type test text here";field.setAccessibilityLabel("Engage test input");w.contentView?.addSubview(field)
                let button=NSButton(title:"Verify control",target:self,action:#selector(testClick));button.frame=NSRect(x:30,y:50,width:180,height:40);w.contentView?.addSubview(button);testingWindow=w
            }; testingWindow?.makeKeyAndOrderFront(nil); NSApp.activate(ignoringOtherApps:true); return ["pid":getpid()]
        case "testState": return ["title":testingWindow?.title ?? "", "text":(testingWindow?.contentView?.subviews.first as? NSTextField)?.stringValue ?? ""]
        default: throw failure("Unknown native operation")
        }
    }
    @objc func testClick() { testingWindow?.title="Control verified" }
}
func serve(_ agent: Agent) {
    umask(0o077)
    try? FileManager.default.createDirectory(at:stateDir,withIntermediateDirectories:true,attributes:[.posixPermissions:0o700])
    unlink(socketPath)
    let fd=socket(AF_UNIX,SOCK_STREAM,0); guard fd >= 0 else { return }
    var addr=sockaddr_un();addr.sun_family=sa_family_t(AF_UNIX);addr.sun_len=UInt8(MemoryLayout<sockaddr_un>.size)
    guard socketPath.utf8.count < MemoryLayout.size(ofValue:addr.sun_path) else { close(fd);return }
    withUnsafeMutablePointer(to:&addr.sun_path){ ptr in socketPath.withCString{str in _ = strcpy(UnsafeMutableRawPointer(ptr).assumingMemoryBound(to:CChar.self),str) } }
    let result=withUnsafePointer(to:&addr){$0.withMemoryRebound(to:sockaddr.self,capacity:1){bind(fd,$0,socklen_t(MemoryLayout<sockaddr_un>.size))}}
    guard result == 0, listen(fd,16) == 0 else { close(fd);return }; chmod(socketPath,0o600)
    while true {
        let client=accept(fd,nil,nil); if client < 0 { continue }
        var uid:uid_t=0,gid:gid_t=0; guard getpeereid(client,&uid,&gid)==0,uid==getuid() else { close(client);continue }
        var timeout=timeval(tv_sec:30,tv_usec:0);setsockopt(client,SOL_SOCKET,SO_RCVTIMEO,&timeout,socklen_t(MemoryLayout<timeval>.size))
        DispatchQueue.global().async {
            let file=FileHandle(fileDescriptor:client,closeOnDealloc:true)
            var data=Data(),byte=[UInt8](repeating:0,count:8192)
            while data.count < 1_048_576 { let n=read(client,&byte,byte.count);if n<=0{return};data.append(contentsOf:byte.prefix(n));if data.contains(10){break} }
            guard let line=data.split(separator:10).first,let args=(try? JSONSerialization.jsonObject(with:Data(line))) as? [String:Any] else{return}
            Task { @MainActor in
                let response:[String:Any]
                do { response=["result":try await agent.handle(args)] } catch { response=["error":error.localizedDescription] }
                if var out=try? JSONSerialization.data(withJSONObject:response,options:[.sortedKeys]) { out.append(10);try? file.write(contentsOf:out) };try? file.close()
            }
        }
    }
}
@main struct EngageMain {
 @MainActor static func main() {
 let app=NSApplication.shared; let delegate=Agent()
 app.delegate=delegate; app.setActivationPolicy(.accessory); app.run()
 }
}
