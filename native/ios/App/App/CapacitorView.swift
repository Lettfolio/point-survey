import SwiftUI
import UIKit
import Capacitor
import RoomPlan
import QuickLook
import simd
import ARKit
import RealityKit
import CoreImage
import Metal
import ImageIO
import AVFoundation
import CryptoKit
import LocalAuthentication
import Speech

public struct CapacitorView: UIViewControllerRepresentable {
    public func makeUIViewController(context: Context) -> CAPBridgeViewController {
        PointSurveyViewController()
    }

    public func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}

/// The web app's container. Registers the app's own native plugin.
class PointSurveyViewController: CAPBridgeViewController {
    override open func capacitorDidLoad() {
        bridge?.registerPluginInstance(RoomScanPlugin())
        bridge?.registerPluginInstance(PrintSharePlugin())
        bridge?.registerPluginInstance(CameraPlugin())
        bridge?.registerPluginInstance(DevicePlugin())
        bridge?.registerPluginInstance(LockPlugin())
        bridge?.registerPluginInstance(DictatePlugin())
    }

    /// v68: the first moment there is a window to put the lock over. The web page is still loading then, so nothing has been drawn
    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        if let w = view.window { AppLock.shared.start(over: w) }
    }
}

// MARK: - PDFs and files out of the app (v54)

/// JavaScript: Capacitor.Plugins.PrintShare. The web app falls back to window.print() and the web share sheet
/// when this is missing or fails, so a mistake here costs a working button, never data.
///   printPage({ name })        -> { shared, sha256 }  lays the page out as it prints (A4, the print stylesheet) into
///                                 <name>.pdf and opens the share sheet (Save to Files, Mail, Print...)
///                                 sha256 (v68) is the finished file's fingerprint, in hex, so the app can recognise that exact file later
///   writeChunk({ name, data, first }) appends base64 bytes to a file in the app's share folder; first starts it afresh
///   shareFile({ name, mime })  -> { shared }  opens the share sheet for that file
///   discardFile({ name })      removes a half-made file from the share folder (v57: a backup whose piece failed)
/// v57: PDFs are written with .completeUnlessOpen; backup pieces with .completeFileProtectionUntilFirstUserAuthentication, because later pieces reopen
/// the file and a locked phone only allows that under this class. Either way a file being written or shared when the phone locks isn't cut off.
/// Files live in tmp/share: each is deleted when its share sheet closes, and the folder is cleared at the start of the next print or share.
/// The page is drawn with the web view's print formatter rather than WKWebView.createPDF: createPDF draws the
/// screen layout as one tall page, the formatter uses the print CSS and breaks it into A4 pages.
@objc(PrintSharePlugin)
public class PrintSharePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "PrintSharePlugin"
    public let jsName = "PrintShare"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "printPage", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "writeChunk", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "shareFile", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "discardFile", returnType: CAPPluginReturnPromise),
    ]

    static var shareDir: URL { FileManager.default.temporaryDirectory.appendingPathComponent("share", isDirectory: true) }

    /// only a plain file name is used, so nothing outside the share folder can be written or shared
    static func safeName(_ raw: String?) -> String? {
        let name = String(URL(fileURLWithPath: raw ?? "").lastPathComponent.trimmingCharacters(in: .whitespacesAndNewlines).prefix(120))
        guard !name.isEmpty, !name.hasPrefix(".") else { return nil }
        return name
    }

    static func freshDir() throws {
        let files = FileManager.default
        if files.fileExists(atPath: shareDir.path) { try files.removeItem(at: shareDir) }
        try files.createDirectory(at: shareDir, withIntermediateDirectories: true)
    }

    /// v57: A4 set by overriding the renderer's rects (no KVC), and the pages drawn straight into a file, not held in memory as one Data
    final class A4Renderer: UIPrintPageRenderer {
        static let paper = CGRect(x: 0, y: 0, width: 595.2, height: 841.8)
        override var paperRect: CGRect { A4Renderer.paper }
        override var printableRect: CGRect { A4Renderer.paper.insetBy(dx: 28, dy: 28) }
    }

    /// v68: read a piece at a time, so a long inventory's photos are never all in memory
    static func sha256(_ url: URL) throws -> String {
        let file = try FileHandle(forReadingFrom: url)
        defer { try? file.close() }
        var hash = SHA256()
        while let piece = try file.read(upToCount: 1 << 20), !piece.isEmpty { hash.update(data: piece) }
        return hash.finalize().map { String(format: "%02x", $0) }.joined()
    }

    @objc func printPage(_ call: CAPPluginCall) {
        guard let base = PrintSharePlugin.safeName(call.getString("name")) else { call.reject("No file name."); return }
        let name = base.lowercased().hasSuffix(".pdf") ? base : base + ".pdf"
        DispatchQueue.main.async { // the web view's print formatter may only be used on the main thread; the page shows "Making the PDF…" meanwhile
            guard let web = self.bridge?.webView else { call.reject("The page couldn't be read."); return }
            let renderer = A4Renderer()
            renderer.addPrintFormatter(web.viewPrintFormatter(), startingAtPageAt: 0)
            let pages = renderer.numberOfPages
            guard pages > 0 else { call.reject("The page came out empty."); return }
            do {
                try PrintSharePlugin.freshDir()
                let url = PrintSharePlugin.shareDir.appendingPathComponent(name)
                guard UIGraphicsBeginPDFContextToFile(url.path, A4Renderer.paper, [kCGPDFContextTitle as String: base]) else { call.reject("Could not save the PDF."); return }
                renderer.prepare(forDrawingPages: NSRange(location: 0, length: pages))
                for i in 0..<pages {
                    UIGraphicsBeginPDFPage()
                    renderer.drawPage(at: i, in: UIGraphicsGetPDFContextBounds())
                }
                UIGraphicsEndPDFContext()
                try? (url as NSURL).setResourceValue(URLFileProtection.completeUnlessOpen, forKey: .fileProtectionKey)
                self.present(url, call, sha: try? PrintSharePlugin.sha256(url))
            } catch { call.reject("Could not save the PDF: \(error.localizedDescription)") }
        }
    }

    @objc func writeChunk(_ call: CAPPluginCall) {
        guard let name = PrintSharePlugin.safeName(call.getString("name")) else { call.reject("No file name."); return }
        guard let bytes = Data(base64Encoded: call.getString("data") ?? "") else { call.reject("The file arrived damaged."); return }
        let url = PrintSharePlugin.shareDir.appendingPathComponent(name)
        do {
            if call.getBool("first") ?? false {
                try PrintSharePlugin.freshDir()
                try bytes.write(to: url, options: .completeFileProtectionUntilFirstUserAuthentication) // later pieces reopen the file, which a locked phone allows only under this class
            } else {
                guard FileManager.default.fileExists(atPath: url.path) else { call.reject("The start of the file is missing."); return }
                let h = try FileHandle(forWritingTo: url)
                defer { try? h.close() }
                try h.seekToEnd()
                try h.write(contentsOf: bytes)
            }
            call.resolve()
        } catch { call.reject("Could not save the file: \(error.localizedDescription)") }
    }

    @objc func discardFile(_ call: CAPPluginCall) {
        guard let name = PrintSharePlugin.safeName(call.getString("name")) else { call.reject("No file name."); return }
        try? FileManager.default.removeItem(at: PrintSharePlugin.shareDir.appendingPathComponent(name))
        call.resolve()
    }

    @objc func shareFile(_ call: CAPPluginCall) {
        guard let name = PrintSharePlugin.safeName(call.getString("name")) else { call.reject("No file name."); return }
        let url = PrintSharePlugin.shareDir.appendingPathComponent(name)
        guard FileManager.default.fileExists(atPath: url.path) else { call.reject("The file to share isn't there."); return }
        DispatchQueue.main.async { self.present(url, call) }
    }

    /// the share sheet over whatever is on top; resolves once, when it closes: shared is false if the person cancelled
    private func present(_ url: URL, _ call: CAPPluginCall, sha: String? = nil) {
        var top = bridge?.viewController
        while let next = top?.presentedViewController, !next.isBeingDismissed { top = next }
        // no window to show it on: say so now, or the call would never finish and Save PDF would wait for ever
        // the file printPage or writeChunk wrote goes too: the sheet that would have removed it on closing never opens (PR 54 review)
        guard let host = top, host.view.window != nil else {
            try? FileManager.default.removeItem(at: url)
            call.reject("The share sheet couldn't open. Try again.")
            return
        }
        let sheet = UIActivityViewController(activityItems: [url], applicationActivities: nil)
        var done = false
        var out: [String: Any] = [:]
        if let sha { out["sha256"] = sha }
        sheet.completionWithItemsHandler = { _, completed, _, _ in
            if done { return }
            done = true
            out["shared"] = completed
            try? FileManager.default.removeItem(at: url) // the sheet has closed: the copy it made is done, and tenant details don't stay behind
            call.resolve(out)
        }
        if let pop = sheet.popoverPresentationController { // iPad: a popover needs somewhere to point
            pop.sourceView = host.view
            pop.sourceRect = CGRect(x: host.view.bounds.midX, y: host.view.bounds.midY, width: 0, height: 0)
            pop.permittedArrowDirections = []
        }
        host.present(sheet, animated: true)
    }
}

// MARK: - Camera with the walkthrough prompt on screen (v56)

/// JavaScript: Capacitor.Plugins.PSCamera. The web app falls back to the file input (the system camera) when this is
/// missing or rejects, so a mistake here costs speed, never a photo.
///   capture({ shots: [{ title, tip, place }], start, maxSize, quality, run }) -> { shots: [{ i, path }], at, closed }
///     One live viewfinder for a run of prompts, with the prompt over the picture. The shutter saves the shot and moves
///     to the next prompt; Skip moves on with no photo; Back goes to the prompt before (a new shot there replaces the
///     one taken); Done closes early. The last shot closes it. path is a JPEG file in tmp/cam, longest side maxSize (default 2000),
///     written the moment the shot is taken (v57), so a room's shots aren't lost if iOS ends the app before the call answers.
///     at is the prompt it stopped on (on a normal finish, the last prompt: v57, PR 55 review), closed is true when Done was tapped
///     before the end, or the app was sent to the background (v57, PR 55 review: viewDidDisappear doesn't run then).
///     Done tapped while a shot is still being processed waits for it (v57).
///     Rejects only when the camera can't be used (no access, no camera).
///   leftover({ run }) -> { shots: [{ i, path }] }  the files a run wrote that were never collected (the app was ended mid-run)
///   clear({ run })  removes a run's files once the web app has saved them
@objc(CameraPlugin)
public class CameraPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "CameraPlugin"
    public let jsName = "PSCamera"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "capture", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "leftover", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "clear", returnType: CAPPluginReturnPromise),
    ]

    static var camDir: URL { FileManager.default.temporaryDirectory.appendingPathComponent("cam", isDirectory: true) }
    /// a run id is letters, digits and dashes only, so it can't reach outside tmp/cam
    static func runId(_ raw: String?) -> String {
        let r = String((raw ?? "").filter { $0.isLetter || $0.isNumber || $0 == "-" }.prefix(64))
        return r.isEmpty ? UUID().uuidString : r
    }
    static func files(_ run: String) -> [[String: Any]] {
        let names = (try? FileManager.default.contentsOfDirectory(atPath: camDir.path)) ?? []
        return names.compactMap { n -> [String: Any]? in
            guard n.hasPrefix(run + "-"), n.hasSuffix(".jpg"), let i = Int(n.dropFirst(run.count + 1).dropLast(4)) else { return nil }
            return ["i": i, "path": camDir.appendingPathComponent(n).path]
        }.sorted { ($0["i"] as! Int) < ($1["i"] as! Int) }
    }

    @objc func leftover(_ call: CAPPluginCall) { call.resolve(["shots": CameraPlugin.files(CameraPlugin.runId(call.getString("run")))]) }

    @objc func clear(_ call: CAPPluginCall) {
        let run = CameraPlugin.runId(call.getString("run"))
        for f in CameraPlugin.files(run) { if let p = f["path"] as? String { try? FileManager.default.removeItem(atPath: p) } }
        call.resolve()
    }

    @objc func capture(_ call: CAPPluginCall) {
        let prompts: [ShotCameraViewController.Prompt] = (call.getArray("shots") ?? []).compactMap { $0 as? JSObject }.map {
            .init(title: ($0["title"] as? String) ?? "Photo", tip: ($0["tip"] as? String) ?? "", place: ($0["place"] as? String) ?? "")
        }
        guard !prompts.isEmpty else { call.reject("Nothing to photograph."); return }
        let start = min(max(call.getInt("start") ?? 0, 0), prompts.count - 1)
        let maxSize = CGFloat(min(max(call.getInt("maxSize") ?? 2000, 640), 4000))
        let quality = CGFloat(min(max(call.getDouble("quality") ?? 0.8, 0.3), 0.95))
        let run = CameraPlugin.runId(call.getString("run"))
        let open = {
            DispatchQueue.main.async {
                guard AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: .back) != nil else { call.reject("No camera found."); return }
                var top = self.bridge?.viewController
                while let next = top?.presentedViewController, !next.isBeingDismissed { top = next }
                guard let host = top, host.view.window != nil else { call.reject("The camera couldn't open. Try again."); return }
                let cam = ShotCameraViewController()
                cam.prompts = prompts; cam.at = start; cam.maxSize = maxSize; cam.quality = quality; cam.run = run
                cam.finish = { shots, at, closed in
                    call.resolve(["shots": shots.keys.sorted().map { ["i": $0, "path": shots[$0]!] as [String: Any] }, "at": at, "closed": closed])
                }
                cam.modalPresentationStyle = .fullScreen
                host.present(cam, animated: true)
            }
        }
        switch AVCaptureDevice.authorizationStatus(for: .video) {
        case .authorized: open()
        case .notDetermined: AVCaptureDevice.requestAccess(for: .video) { ok in ok ? open() : call.reject("Camera access was not allowed.") }
        default: call.reject("Camera access is off for Point Survey: turn it on in the iPhone's Settings, Privacy, Camera.")
        }
    }
}

/// The viewfinder: prompt card at the top, Back, shutter and Skip at thumb height, Done top right. Portrait screen;
/// a photo taken with the phone on its side comes out landscape.
final class ShotCameraViewController: UIViewController, AVCapturePhotoCaptureDelegate {
    struct Prompt { let title: String; let tip: String; let place: String }
    var prompts: [Prompt] = []
    var at = 0
    var maxSize: CGFloat = 2000
    var quality: CGFloat = 0.8
    var run = ""
    var finish: (([Int: String], Int, Bool) -> Void)?
    private var shots: [Int: String] = [:] // prompt -> file path in tmp/cam
    private var doneAsked = false // Done tapped while a shot was processing: close once it has arrived
    private var lastOrientation: UIDeviceOrientation = .portrait // the last one that wasn't face up, face down or unknown (v57)
    private var observers: [NSObjectProtocol] = []
    private let session = AVCaptureSession()
    private let output = AVCapturePhotoOutput()
    private let queue = DispatchQueue(label: "pointsurvey.camera")
    private let preview = AVCaptureVideoPreviewLayer()
    private let countL = UILabel(), titleL = UILabel(), tipL = UILabel(), statusL = UILabel()
    private let shutter = UIButton(type: .custom), backB = UIButton(type: .system), skipB = UIButton(type: .system), doneB = UIButton(type: .system)
    private let flash = UIView()
    private let tap = UIImpactFeedbackGenerator(style: .light)
    private var busy = false, ended = false
    private var shotAt = 0 // the prompt the shot being processed belongs to (v58)
    private var bgAsked = false, bgTask: UIBackgroundTaskIdentifier = .invalid // sent to the background mid-shot: finish writing it first (v58)

    override var prefersStatusBarHidden: Bool { true }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .portrait }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black
        preview.session = session
        preview.videoGravity = .resizeAspect
        view.layer.addSublayer(preview)
        session.sessionPreset = .photo
        if let cam = AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: .back),
           let input = try? AVCaptureDeviceInput(device: cam), session.canAddInput(input), session.canAddOutput(output) {
            session.addInput(input); session.addOutput(output)
        }
        UIDevice.current.beginGeneratingDeviceOrientationNotifications()
        let centre = NotificationCenter.default
        observers.append(centre.addObserver(forName: UIDevice.orientationDidChangeNotification, object: nil, queue: .main) { [weak self] _ in
            let o = UIDevice.current.orientation
            if o.isPortrait || o.isLandscape { self?.lastOrientation = o } // pointing at a floor or ceiling keeps the way the phone was held
        })
        // sent to the background: viewDidDisappear doesn't run then, so end here and answer with the shots taken (PR 55 review).
        // v58 (engineering 5): a shot still being processed was dropped there. Now iOS is asked for a little time, the shot is written and
        // answered with the others, then the camera closes; if it doesn't arrive within 5 s (or iOS's time runs out) it closes without it
        observers.append(centre.addObserver(forName: UIApplication.didEnterBackgroundNotification, object: nil, queue: .main) { [weak self] _ in
            guard let self = self else { return }
            guard self.busy, !self.ended else { self.close(true); return }
            self.bgAsked = true
            self.bgTask = UIApplication.shared.beginBackgroundTask(withName: "PSCamera shot") { [weak self] in self?.close(true); self?.endBg() }
            DispatchQueue.main.asyncAfter(deadline: .now() + 5) { [weak self] in self?.close(true); self?.endBg() }
        })
        try? FileManager.default.createDirectory(at: CameraPlugin.camDir, withIntermediateDirectories: true)

        let card = UIStackView(arrangedSubviews: [countL, titleL, tipL, statusL])
        card.axis = .vertical; card.spacing = 4; card.isLayoutMarginsRelativeArrangement = true
        card.layoutMargins = UIEdgeInsets(top: 10, left: 14, bottom: 12, right: 14)
        card.backgroundColor = UIColor(white: 0, alpha: 0.6); card.layer.cornerRadius = 16
        let styles: [(UILabel, UIFont.TextStyle)] = [(countL, .footnote), (titleL, .title2), (tipL, .subheadline), (statusL, .footnote)]
        for (l, style) in styles {
            l.font = .preferredFont(forTextStyle: style); l.adjustsFontForContentSizeCategory = true
            l.textColor = .white; l.numberOfLines = 0
        }
        titleL.font = UIFontMetrics(forTextStyle: .title2).scaledFont(for: .boldSystemFont(ofSize: 22))
        countL.textColor = UIColor(white: 1, alpha: 0.75); statusL.textColor = .systemYellow

        shutter.layer.cornerRadius = 38; shutter.backgroundColor = .white
        shutter.layer.borderWidth = 6; shutter.layer.borderColor = UIColor(white: 1, alpha: 0.45).cgColor
        shutter.accessibilityLabel = "Take photo"
        for (b, t) in [(backB, "Back"), (skipB, "Skip"), (doneB, "Done")] {
            b.setTitle(t, for: .normal); b.setTitleColor(.white, for: .normal)
            b.titleLabel?.font = .preferredFont(forTextStyle: .headline); b.titleLabel?.adjustsFontForContentSizeCategory = true
            b.backgroundColor = UIColor(white: 0, alpha: 0.5); b.layer.cornerRadius = 22
            b.contentEdgeInsets = UIEdgeInsets(top: 10, left: 18, bottom: 10, right: 18)
        }
        shutter.addTarget(self, action: #selector(shoot), for: .touchUpInside)
        backB.addTarget(self, action: #selector(back), for: .touchUpInside)
        skipB.addTarget(self, action: #selector(skip), for: .touchUpInside)
        doneB.addTarget(self, action: #selector(done), for: .touchUpInside)
        flash.backgroundColor = .white; flash.alpha = 0; flash.isUserInteractionEnabled = false

        for v in [flash, card, shutter, backB, skipB, doneB] as [UIView] { v.translatesAutoresizingMaskIntoConstraints = false; view.addSubview(v) }
        let g = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            flash.topAnchor.constraint(equalTo: view.topAnchor), flash.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            flash.leadingAnchor.constraint(equalTo: view.leadingAnchor), flash.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            doneB.topAnchor.constraint(equalTo: g.topAnchor, constant: 8), doneB.trailingAnchor.constraint(equalTo: g.trailingAnchor, constant: -12),
            card.topAnchor.constraint(equalTo: doneB.bottomAnchor, constant: 8),
            card.leadingAnchor.constraint(equalTo: g.leadingAnchor, constant: 12), card.trailingAnchor.constraint(equalTo: g.trailingAnchor, constant: -12),
            shutter.widthAnchor.constraint(equalToConstant: 76), shutter.heightAnchor.constraint(equalToConstant: 76),
            shutter.centerXAnchor.constraint(equalTo: g.centerXAnchor), shutter.bottomAnchor.constraint(equalTo: g.bottomAnchor, constant: -20),
            backB.centerYAnchor.constraint(equalTo: shutter.centerYAnchor), backB.leadingAnchor.constraint(equalTo: g.leadingAnchor, constant: 16),
            skipB.centerYAnchor.constraint(equalTo: shutter.centerYAnchor), skipB.trailingAnchor.constraint(equalTo: g.trailingAnchor, constant: -16),
            backB.heightAnchor.constraint(greaterThanOrEqualToConstant: 44), skipB.heightAnchor.constraint(greaterThanOrEqualToConstant: 44),
        ])
        tap.prepare()
        show()
    }

    override func viewDidLayoutSubviews() { super.viewDidLayoutSubviews(); preview.frame = view.bounds }
    override func viewWillAppear(_ animated: Bool) { super.viewWillAppear(animated); queue.async { self.session.startRunning() } }
    /// Taken away by anything other than Done, Finish or the last shot (another screen over it): the same clean-up as close, so the
    /// camera stops, the notices end and the call still answers with the shots taken. Going to the background is handled by the
    /// didEnterBackground observer above. The shots are files in tmp/cam: the web app removes them (clear) once saved.
    override func viewDidDisappear(_ animated: Bool) {
        super.viewDidDisappear(animated)
        guard !ended, isBeingDismissed || presentingViewController == nil else { return }
        ended = true
        stop()
        finish?(shots, at, true); finish = nil
    }

    private func stop() {
        queue.async { self.session.stopRunning() }
        UIDevice.current.endGeneratingDeviceOrientationNotifications()
        observers.forEach { NotificationCenter.default.removeObserver($0) }; observers = []
    }

    private func show() {
        let p = prompts[at]
        countL.text = [p.place, "\(at + 1) of \(prompts.count)"].filter { !$0.isEmpty }.joined(separator: " · ")
        titleL.text = p.title
        tipL.text = p.tip; tipL.isHidden = p.tip.isEmpty
        statusL.text = shots[at] != nil ? "Taken. A new shot replaces it." : nil; statusL.isHidden = shots[at] == nil
        backB.isEnabled = at > 0; backB.alpha = at > 0 ? 1 : 0.4
        skipB.setTitle(at == prompts.count - 1 ? "Finish" : "Skip", for: .normal)
        UIAccessibility.post(notification: .screenChanged, argument: titleL)
    }

    private func move(_ by: Int) {
        if at + by >= prompts.count { close(false); return }
        at = max(0, at + by); show()
    }

    @objc private func shoot() {
        guard !busy, !ended, session.isRunning else { return }
        busy = true; shutter.isEnabled = false; shotAt = at
        if let c = output.connection(with: .video), c.isVideoOrientationSupported {
            switch lastOrientation { // the picture turns with the phone, the screen doesn't
            case .landscapeLeft: c.videoOrientation = .landscapeRight
            case .landscapeRight: c.videoOrientation = .landscapeLeft
            case .portraitUpsideDown: c.videoOrientation = .portraitUpsideDown
            default: c.videoOrientation = .portrait
            }
        }
        let settings = AVCapturePhotoSettings(format: [AVVideoCodecKey: AVVideoCodecType.jpeg])
        if output.supportedFlashModes.contains(.auto) { settings.flashMode = .auto } // dark rooms
        output.capturePhoto(with: settings, delegate: self)
        tap.impactOccurred()
        flash.alpha = 0.7
        UIView.animate(withDuration: 0.25) { self.flash.alpha = 0 }
    }

    func photoOutput(_ output: AVCapturePhotoOutput, didFinishProcessingPhoto photo: AVCapturePhoto, error: Error?) {
        let jpeg = error == nil ? photo.fileDataRepresentation().flatMap { Self.shrink($0, self.maxSize, self.quality) } : nil
        DispatchQueue.main.async {
            self.busy = false; self.shutter.isEnabled = true
            // v58 (engineering 5): written first, even when the camera has already closed, so a shot that finishes after that is still a file
            // in tmp/cam: leftover() hands it to the web app (camRecover) the next time, instead of it being lost
            let url = CameraPlugin.camDir.appendingPathComponent("\(self.run)-\(self.shotAt).jpg")
            let saved = jpeg.map { (try? $0.write(to: url, options: .completeFileProtectionUnlessOpen)) != nil } ?? false
            guard !self.ended else { self.endBg(); return }
            guard saved else {
                self.statusL.text = "That photo didn't save. Try again."; self.statusL.isHidden = false
                if self.doneAsked || self.bgAsked { self.close(true); self.endBg() }
                return
            }
            self.shots[self.shotAt] = url.path
            if self.doneAsked || self.bgAsked { // Done was tapped, or the app went to the background, while this shot was processing: keep it, then close on the next prompt
                defer { self.endBg() }
                if self.at < self.prompts.count - 1 { self.at += 1; self.close(true) } else { self.close(false) }
                return
            }
            self.move(1)
        }
    }

    /// longest side no more than maxSize, upright, as JPEG
    static func shrink(_ data: Data, _ maxSize: CGFloat, _ quality: CGFloat) -> Data? {
        guard let img = UIImage(data: data), img.size.width > 0, img.size.height > 0 else { return nil }
        let s = min(1, maxSize / max(img.size.width, img.size.height))
        let size = CGSize(width: (img.size.width * s).rounded(), height: (img.size.height * s).rounded())
        let f = UIGraphicsImageRendererFormat(); f.scale = 1; f.opaque = true
        return UIGraphicsImageRenderer(size: size, format: f).jpegData(withCompressionQuality: quality) { _ in img.draw(in: CGRect(origin: .zero, size: size)) }
    }

    private func endBg() { if bgTask != .invalid { UIApplication.shared.endBackgroundTask(bgTask); bgTask = .invalid } }

    @objc private func back() { guard !busy else { return }; move(-1) }
    @objc private func skip() { guard !busy else { return }; move(1) }
    @objc private func done() {
        if busy { doneAsked = true; doneB.isEnabled = false; return } // wait for the shot being processed
        close(at < prompts.count - 1 || shots[at] == nil)
    }

    private func close(_ early: Bool) {
        guard !ended else { return }
        ended = true
        stop()
        let shots = self.shots, at = early ? self.at : prompts.count - 1 // a normal finish stops on the last prompt (PR 55 review)
        // in the background the dismiss animation may not complete until the app returns: answer now, then dismiss
        let answer = { self.finish?(shots, at, early); self.finish = nil }
        if UIApplication.shared.applicationState == .background { answer(); dismiss(animated: false) } else { dismiss(animated: true, completion: answer) }
    }
}

// MARK: - Light taps and the phone's text size (v56)

/// JavaScript: Capacitor.Plugins.PSDevice
///   haptic({ style })  style: "light" (default), "success" or "warning". A light tap in the hand for a choice, a save or an Undo
///   textScale() -> { scale }  the phone's Larger Text setting as a multiple of the standard size (1 = standard)
@objc(DevicePlugin)
public class DevicePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "DevicePlugin"
    public let jsName = "PSDevice"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "haptic", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "textScale", returnType: CAPPluginReturnPromise),
    ]
    private lazy var light = UIImpactFeedbackGenerator(style: .light)
    private lazy var note = UINotificationFeedbackGenerator()

    @objc func haptic(_ call: CAPPluginCall) {
        let style = call.getString("style") ?? "light"
        DispatchQueue.main.async {
            switch style {
            case "success": self.note.notificationOccurred(.success)
            case "warning": self.note.notificationOccurred(.warning)
            default: self.light.impactOccurred()
            }
            call.resolve()
        }
    }

    @objc func textScale(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let body = UIFont.preferredFont(forTextStyle: .body).pointSize // 17 at the standard size
            call.resolve(["scale": Double(body / 17)])
        }
    }
}

// MARK: - App lock (v68)

/// Face ID (or Touch ID, or the iPhone's passcode) before the app can be seen. It is kept wholly on this side: a window of its own above
/// everything the app shows, the share sheet and the scanner included, so the web page can neither draw over it nor be read behind it.
/// The policy is .deviceOwnerAuthentication, which always offers the iPhone's passcode, so a face that isn't recognised never shuts the owner out.
///   - Opening the app afresh always asks. Coming back asks once it has been away longer than `after` seconds.
///   - The cover goes up whenever the app leaves the screen, so the app switcher's picture shows the cover and not a tenant's details.
///   - It is a lock on the screen. The data's own protection is the iPhone's passcode and encryption.
/// Settings are this phone's only (UserDefaults) and go when the app is deleted.
final class AppLock {
    static let shared = AppLock()
    static let waits = [0, 60, 300, 900]
    private let store = UserDefaults.standard
    private weak var home: UIWindow?
    private var cover: UIWindow?
    private var screen: LockViewController?
    private var started = false
    private(set) var locked = false // needs unlocking, not only covered
    private var asked = false  // offered without a tap since it last went up: cancelling leaves the button, it doesn't ask again by itself
    private var asking = false
    private var leftAt: UInt64?

    var on: Bool {
        get { store.bool(forKey: "psLock") }
        set { store.set(newValue, forKey: "psLock") }
    }
    var after: Int {
        get { let v = store.object(forKey: "psLockAfter") as? Int ?? 60; return AppLock.waits.contains(v) ? v : 60 }
        set { store.set(newValue, forKey: "psLockAfter") }
    }

    /// seconds on a clock that keeps going while the phone sleeps and that changing the phone's date doesn't move
    private var now: UInt64 { clock_gettime_nsec_np(CLOCK_MONOTONIC) / 1_000_000_000 }

    func start(over window: UIWindow) {
        home = window
        if started { return }
        started = true
        let c = NotificationCenter.default
        c.addObserver(forName: UIApplication.didEnterBackgroundNotification, object: nil, queue: .main) { [weak self] _ in self?.left() }
        c.addObserver(forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main) { [weak self] _ in self?.back() }
        guard on else { return }
        locked = true
        show()
        if UIApplication.shared.applicationState == .active { back() }
    }

    private func left() {
        guard on else { return }
        if !locked { leftAt = now }
        asked = false
        show()
    }

    private func back() {
        guard cover != nil else { return }
        if !locked {
            if let t = leftAt, now >= t, now - t < UInt64(after) { hide(); return }
            locked = true
        }
        screen?.lock()
        cover?.makeKeyAndVisible() // takes the keyboard away from the page behind
        if !asked { asked = true; ask() }
    }

    private func show() {
        guard cover == nil, let scene = home?.windowScene else { return }
        let w = UIWindow(windowScene: scene), s = LockViewController()
        s.unlock = { [weak self] in self?.ask() }
        w.windowLevel = UIWindow.Level.alert + 1
        w.rootViewController = s
        w.isHidden = false
        w.layoutIfNeeded() // drawn before iOS takes its picture for the app switcher
        cover = w
        screen = s
    }

    private func hide() {
        locked = false
        leftAt = nil
        cover?.isHidden = true
        cover = nil
        screen = nil
        home?.makeKey()
    }

    private func ask() {
        guard locked, !asking else { return }
        asking = true
        screen?.say("")
        AppLock.check("Open your property records") { [weak self] result in
            guard let self else { return }
            self.asking = false
            guard self.locked else { return }
            switch result {
            case .yes:
                if UIApplication.shared.applicationState != .background { self.hide() } // left again meanwhile: it asks on the way back
            case .noPasscode:
                // the phone's passcode was taken off, which takes the passcode to do. There is nothing left to check against, so the lock goes off
                self.on = false
                self.hide()
            case .no(let why):
                self.screen?.say(why)
            }
        }
    }

    enum Result { case yes, no(String), noPasscode }

    /// asks iOS, and answers on the main thread
    static func check(_ reason: String, _ done: @escaping (Result) -> Void) {
        let c = LAContext()
        var e: NSError?
        guard c.canEvaluatePolicy(.deviceOwnerAuthentication, error: &e) else {
            let none = e?.code == LAError.Code.passcodeNotSet.rawValue
            DispatchQueue.main.async { done(none ? .noPasscode : .no("This iPhone couldn't check it was you. Try again.")) }
            return
        }
        c.evaluatePolicy(.deviceOwnerAuthentication, localizedReason: reason) { ok, _ in
            DispatchQueue.main.async { done(ok ? .yes : .no("Not unlocked. Tap Unlock to try again.")) }
        }
    }

    /// "Face ID", "Touch ID", "passcode" (no face or finger set up, or not allowed for this app), or "none" (the phone has no passcode)
    static var kind: String {
        let c = LAContext()
        guard c.canEvaluatePolicy(.deviceOwnerAuthentication, error: nil) else { return "none" }
        guard LAContext().canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: nil) else { return "passcode" }
        _ = c.canEvaluatePolicy(.deviceOwnerAuthenticationWithBiometrics, error: nil) // biometryType is only filled in after asking
        switch c.biometryType {
        case .faceID: return "Face ID"
        case .touchID: return "Touch ID"
        default: return "passcode"
        }
    }
}

/// What is shown over the app: its name while it is only covered, and an Unlock button once it is locked
final class LockViewController: UIViewController {
    var unlock: (() -> Void)?
    private let note = UILabel()
    private let button = UIButton(type: .system)
    private let head = UILabel()

    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 8 / 255, green: 26 / 255, blue: 23 / 255, alpha: 1) // the app's own background
        view.accessibilityViewIsModal = true
        head.text = "Point Survey"
        head.font = .preferredFont(forTextStyle: .title1)
        head.textColor = .white
        note.font = .preferredFont(forTextStyle: .body)
        note.textColor = UIColor(white: 1, alpha: 0.8)
        for l in [head, note] { l.adjustsFontForContentSizeCategory = true; l.textAlignment = .center; l.numberOfLines = 0 }
        var c = UIButton.Configuration.filled()
        c.title = "Unlock"
        c.image = UIImage(systemName: "lock.fill")
        c.imagePadding = 8
        c.baseBackgroundColor = .white
        c.baseForegroundColor = UIColor(red: 8 / 255, green: 26 / 255, blue: 23 / 255, alpha: 1)
        c.contentInsets = NSDirectionalEdgeInsets(top: 14, leading: 28, bottom: 14, trailing: 28)
        button.configuration = c
        button.isHidden = true
        button.addAction(UIAction { [weak self] _ in self?.unlock?() }, for: .touchUpInside)
        let stack = UIStackView(arrangedSubviews: [head, note, button])
        stack.axis = .vertical
        stack.alignment = .center
        stack.spacing = 20
        stack.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(stack)
        NSLayoutConstraint.activate([
            stack.centerYAnchor.constraint(equalTo: view.centerYAnchor),
            stack.leadingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.leadingAnchor, constant: 24),
            stack.trailingAnchor.constraint(equalTo: view.safeAreaLayoutGuide.trailingAnchor, constant: -24),
        ])
    }

    func lock() {
        loadViewIfNeeded()
        button.isHidden = false
        UIAccessibility.post(notification: .screenChanged, argument: button)
    }

    func say(_ t: String) {
        loadViewIfNeeded()
        note.text = t
        if !t.isEmpty { UIAccessibility.post(notification: .announcement, argument: t) }
    }
}

/// JavaScript: Capacitor.Plugins.PSLock. Only the settings: the locking itself never goes through the web page
///   status() -> { on, after, kind }   after: seconds away before it asks (0, 60, 300 or 900). kind: see AppLock.kind
///   set({ on, after }) -> the same    turning it on or off, or a longer wait, asks for Face ID or the passcode first; rejects, changing nothing, if that fails
///   reset()  turns it off without asking: for "Erase this phone", when there is nothing left to lock. Refused while the app is locked
@objc(LockPlugin)
public class LockPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "LockPlugin"
    public let jsName = "PSLock"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "status", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "set", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "reset", returnType: CAPPluginReturnPromise),
    ]

    private func answer(_ call: CAPPluginCall) {
        call.resolve(["on": AppLock.shared.on, "after": AppLock.shared.after, "kind": AppLock.kind])
    }

    @objc func status(_ call: CAPPluginCall) { DispatchQueue.main.async { self.answer(call) } }

    @objc func set(_ call: CAPPluginCall) {
        let want = call.getBool("on"), after = call.getInt("after")
        DispatchQueue.main.async {
            let save = {
                if let after, AppLock.waits.contains(after) { AppLock.shared.after = after }
                if let want { AppLock.shared.on = want }
                self.answer(call)
            }
            let lock = AppLock.shared, turns = want != nil && want != lock.on
            // waiting longer weakens the lock as turning it off does, so somebody handed an unlocked phone can't do that either
            let longer = lock.on && (after ?? 0) > lock.after
            guard turns || longer else { save(); return }
            AppLock.check(!turns ? "Change the app lock" : want == true ? "Turn on the app lock" : "Turn off the app lock") { result in
                switch result {
                case .yes: save()
                case .noPasscode: call.reject("Set a passcode on this iPhone first.")
                case .no: call.reject("Nothing was changed.")
                }
            }
        }
    }

    @objc func reset(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard !AppLock.shared.locked else { call.reject("Unlock the app first."); return }
            AppLock.shared.on = false
            self.answer(call)
        }
    }
}

// MARK: - Talk it through (v70)

/// Turns speech into text while somebody walks round a house. The iPhone does it itself (requiresOnDeviceRecognition): the sound is never
/// recorded, kept or sent, and where the phone can't do it alone this says so instead of using Apple's servers.
/// The page asks for what has been heard every third of a second, and joins it up (hearing() in app.js): iOS gives its best guess at the current
/// words over and over, and from iOS 18 may start again from nothing after a pause.
final class Dictation {
    /// The recogniser's current request. The microphone hands over sound on a thread of its own, so the swap to a new request is locked
    private final class Feed {
        private let lock = NSLock()
        private var request: SFSpeechAudioBufferRecognitionRequest?
        func use(_ r: SFSpeechAudioBufferRecognitionRequest?) { lock.lock(); request = r; lock.unlock() }
        func take(_ b: AVAudioPCMBuffer) { lock.lock(); request?.append(b); lock.unlock() }
        func end() { lock.lock(); request?.endAudio(); request = nil; lock.unlock() }
    }

    private(set) var on = false
    private(set) var why = "" // why it stopped by itself
    private let recognizer = SFSpeechRecognizer(locale: Locale(identifier: "en-GB"))
    private let engine = AVAudioEngine(), feed = Feed()
    private var task: SFSpeechRecognitionTask?
    private var heard: [[String: Any]] = [], watching: [NSObjectProtocol] = []
    private var run = 0, begun = Date.distantPast, short = 0, tapped = false, starting = false
    private var ended: (() -> Void)?

    /// Everything heard since the last call
    func collect() -> [[String: Any]] { let h = heard; heard = []; return h }

    /// done(nil) once it is listening, or done(what to tell the person)
    func start(_ done: @escaping (String?) -> Void) {
        ended?() // a stop still waiting for its last words is over now, so its timer can't close the new session
        guard !on, !starting else { done(on ? nil : "The microphone is still starting. Try again."); return }
        starting = true
        let finish: (String?) -> Void = { self.starting = false; done($0) }
        SFSpeechRecognizer.requestAuthorization { status in
            DispatchQueue.main.async {
                guard status == .authorized else { finish("Speech recognition is off for Point Survey. Turn it on in the iPhone's Settings, under Point Survey."); return }
                AVAudioSession.sharedInstance().requestRecordPermission { yes in
                    DispatchQueue.main.async {
                        guard yes else { finish("The microphone is off for Point Survey. Turn it on in the iPhone's Settings, under Point Survey."); return }
                        guard let r = self.recognizer, r.supportsOnDeviceRecognition else { finish("This iPhone can't turn English (UK) speech into text by itself yet. In Settings, General, Keyboard, turn on Dictation for English (UK), then try again on Wi-Fi."); return }
                        do { try self.open() } catch { self.close(); finish("The microphone could not be started. If you're on a call, end it and try again."); return }
                        self.on = true; self.why = ""; self.heard = []; self.short = 0
                        self.watch(); self.listen(); finish(nil)
                    }
                }
            }
        }
    }

    /// Stops, waiting a moment for the last words to settle
    func stop(_ done: @escaping () -> Void) {
        guard on else { done(); return }
        on = false; unwatch(); quiet(); feed.end()
        var told = false
        let finish = { if told { return }; told = true; self.ended = nil; self.close(); done() }
        ended = finish
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) { finish() }
    }

    private func open() throws {
        let s = AVAudioSession.sharedInstance()
        try s.setCategory(.record, mode: .measurement, options: [])
        try? s.setAllowHapticsAndSystemSoundsDuringRecording(true) // the app's own taps still work
        try s.setActive(true, options: .notifyOthersOnDeactivation)
        try mic()
    }

    private func mic() throws {
        let input = engine.inputNode, format = input.outputFormat(forBus: 0)
        guard format.sampleRate > 0, format.channelCount > 0 else { throw NSError(domain: "Dictation", code: 1) }
        let feed = self.feed
        input.installTap(onBus: 0, bufferSize: 2048, format: format) { buffer, _ in feed.take(buffer) }
        tapped = true
        engine.prepare()
        try engine.start()
    }

    private func quiet() {
        if engine.isRunning { engine.stop() }
        if tapped { engine.inputNode.removeTap(onBus: 0); tapped = false }
    }

    private func close() {
        quiet(); feed.use(nil); run += 1; task?.cancel(); task = nil
        try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
    }

    private func listen() {
        guard let recognizer else { return }
        let request = SFSpeechAudioBufferRecognitionRequest()
        request.shouldReportPartialResults = true
        request.requiresOnDeviceRecognition = true
        request.addsPunctuation = true
        request.taskHint = .dictation
        request.contextualStrings = ["damp", "tide mark", "skirting", "architrave", "consumer unit", "fuse box", "artex", "lintel", "repoint", "gutters", "downpipe", "flashing", "chimney breast", "joists", "replaster", "skim", "radiator", "combi boiler", "extractor fan", "offshoot", "render", "UPVC"]
        run += 1; begun = Date()
        let mine = run
        feed.use(request)
        task = recognizer.recognitionTask(with: request) { [weak self] result, error in
            // read here: the result belongs to the recogniser
            let text = result?.bestTranscription.formattedString ?? "", final = (result?.isFinal ?? false) || error != nil, end = final || result?.speechRecognitionMetadata != nil
            DispatchQueue.main.async {
                guard let self, mine == self.run else { return }
                self.heard.append(["text": text, "end": end, "final": final])
                guard final else { return }
                if let ended = self.ended { ended(); return }
                guard self.on else { return }
                // it ends by itself after a while, or when nothing is said: start the next one. Ending at once, over and over, means it can't work
                self.short = Date().timeIntervalSince(self.begun) < 1 ? self.short + 1 : 0
                if self.short > 5 { self.halt("The iPhone stopped turning speech into text."); return }
                self.listen()
            }
        }
    }

    /// Stopped by something other than the person
    private func halt(_ reason: String) {
        guard on else { return }
        on = false; why = reason; unwatch()
        heard.append(["text": "", "end": true, "final": true]) // keeps the words not settled yet
        close()
    }

    private func watch() {
        let c = NotificationCenter.default
        watching = [
            c.addObserver(forName: AVAudioSession.interruptionNotification, object: nil, queue: .main) { [weak self] n in
                guard (n.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt) == AVAudioSession.InterruptionType.began.rawValue else { return }
                self?.halt("Something else took the microphone.")
            },
            c.addObserver(forName: UIApplication.didEnterBackgroundNotification, object: nil, queue: .main) { [weak self] _ in self?.halt("Listening stopped when you left the app.") },
            // headphones put in or taken out: the microphone is a different one, so open it again
            c.addObserver(forName: .AVAudioEngineConfigurationChange, object: engine, queue: .main) { [weak self] _ in
                guard let self, self.on else { return }
                self.quiet()
                do { try self.mic() } catch { self.halt("The microphone changed and could not be started again.") }
            },
        ]
    }

    private func unwatch() { watching.forEach { NotificationCenter.default.removeObserver($0) }; watching = [] }
}

/// JavaScript: Capacitor.Plugins.PSDictate
///   start() -> {}                      asks for the microphone and speech recognition the first time; rejects with what to tell the person
///   read()  -> { on, results, error }  what was heard since the last read: results [{ text, end, final }], and why it stopped, if it did
///   stop()  -> the same                once the last words have settled
@objc(DictatePlugin)
public class DictatePlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "DictatePlugin"
    public let jsName = "PSDictate"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "start", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "read", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stop", returnType: CAPPluginReturnPromise),
    ]
    private lazy var ear = Dictation()

    private func answer(_ call: CAPPluginCall) { call.resolve(["on": ear.on, "results": ear.collect(), "error": ear.why]) }

    @objc func start(_ call: CAPPluginCall) {
        DispatchQueue.main.async { self.ear.start { why in if let why { call.reject(why) } else { call.resolve() } } }
    }
    @objc func read(_ call: CAPPluginCall) { DispatchQueue.main.async { self.answer(call) } }
    @objc func stop(_ call: CAPPluginCall) { DispatchQueue.main.async { self.ear.stop { self.answer(call) } } }
}

// MARK: - LiDAR room scanner (Apple RoomPlan)

/// JavaScript: Capacitor.Plugins.RoomScan
///   isSupported() -> { supported: Bool, multiRoom: Bool }   LiDAR present; multiRoom needs iOS 17
///   scanRoom()    -> { walls, doors, windows, openings, objects, floor, floorY, label, height, usdzPath }
///                    rejects with "cancelled" if the person closes the scanner
///   scanHouse()   -> { rooms: [same shape as scanRoom, without usdzPath], usdzPath }
///                    one walk-through, room after room; all rooms share one coordinate space (iOS 17+)
///   preview({ path }) opens a saved .usdz in Apple's 3D/AR viewer (only files in the app's own scans folder)
///   deleteScans() removes every saved scan and any leftover model or capture files (used by "Erase this phone")
///   captureModel() -> { glbPath, triangles, photos }   photo-real 3D model: the LiDAR mesh with the
///                    camera's photos laid onto it, saved as a .glb the web app's 3D viewer opens
@objc(RoomScanPlugin)
public class RoomScanPlugin: CAPPlugin, CAPBridgedPlugin, QLPreviewControllerDataSource {
    public let identifier = "RoomScanPlugin"
    public let jsName = "RoomScan"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "isSupported", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "scanRoom", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "scanHouse", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "preview", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "deleteScans", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "captureModel", returnType: CAPPluginReturnPromise),
    ]
    private var previewURL: URL?

    @objc func isSupported(_ call: CAPPluginCall) {
        var multi = false
        if #available(iOS 17.0, *) { multi = true }
        call.resolve(["supported": RoomCaptureSession.isSupported, "multiRoom": multi && RoomCaptureSession.isSupported,
                      "model": ARWorldTrackingConfiguration.supportsSceneReconstruction(.mesh)])
    }

    @objc func scanRoom(_ call: CAPPluginCall) { present(call, multi: false) }

    @objc func scanHouse(_ call: CAPPluginCall) {
        guard #available(iOS 17.0, *) else {
            call.reject("Scanning a whole house needs iOS 17 or later. Update the phone, or scan one room at a time.", "unsupported")
            return
        }
        present(call, multi: true)
    }

    private func present(_ call: CAPPluginCall, multi: Bool) {
        guard RoomCaptureSession.isSupported else {
            call.reject("This device has no LiDAR scanner.", "unsupported")
            return
        }
        DispatchQueue.main.async {
            let scanner = RoomScanViewController()
            scanner.multi = multi
            scanner.modalPresentationStyle = .fullScreen
            scanner.onFinish = { result in
                switch result {
                case .success(let rooms):
                    Task {
                        do { call.resolve(try await RoomScanPlugin.package(rooms, multi: multi)) }
                        catch { call.reject("Could not save the scan: \(error.localizedDescription)") }
                    }
                case .failure(let error):
                    if case RoomScanError.cancelled = error { call.reject("cancelled", "cancelled") } else { call.reject(error.localizedDescription) }
                }
            }
            self.bridge?.viewController?.present(scanner, animated: true)
        }
    }

    @objc func captureModel(_ call: CAPPluginCall) {
        guard ARWorldTrackingConfiguration.supportsSceneReconstruction(.mesh) else {
            call.reject("This device has no LiDAR scanner.", "unsupported")
            return
        }
        DispatchQueue.main.async {
            let vc = MeshCaptureViewController()
            vc.modalPresentationStyle = .fullScreen
            vc.onFinish = { result in
                switch result {
                case .success(let out): call.resolve(out)
                case .failure(let error):
                    if case RoomScanError.cancelled = error { call.reject("cancelled", "cancelled") } else { call.reject(error.localizedDescription) }
                }
            }
            self.bridge?.viewController?.present(vc, animated: true)
        }
    }

    @objc func preview(_ call: CAPPluginCall) {
        // only the file's name is used, looked up in our own scans folder: no other file can be opened, and a scan
        // still opens after an app update, when iOS may have moved the app's folder
        let name = URL(fileURLWithPath: call.getString("path") ?? "").lastPathComponent
        let url = RoomScanPlugin.scansDir.appendingPathComponent(name)
        guard name.hasSuffix(".usdz"), FileManager.default.fileExists(atPath: url.path) else {
            call.reject("This scan's 3D file isn't on this phone any more.")
            return
        }
        // an empty or unreadable file makes the viewer open and shut at once: say so instead
        let bytes = ((try? FileManager.default.attributesOfItem(atPath: url.path))?[.size] as? NSNumber)?.intValue ?? 0
        guard bytes > 0, QLPreviewController.canPreview(url as NSURL) else {
            call.reject("This scan's 3D file can't be opened. Scan the room again to make a new one.")
            return
        }
        DispatchQueue.main.async {
            self.previewURL = url
            let ql = QLPreviewController()
            ql.dataSource = self
            // show it over whatever is on top, or iOS drops the viewer as soon as it appears
            var top = self.bridge?.viewController
            while let next = top?.presentedViewController, !next.isBeingDismissed { top = next }
            guard let host = top else { call.reject("The 3D viewer couldn't open. Try again."); return }
            host.present(ql, animated: true)
            call.resolve()
        }
    }

    @objc func deleteScans(_ call: CAPPluginCall) {
        let files = FileManager.default
        do {
            if files.fileExists(atPath: RoomScanPlugin.scansDir.path) { try files.removeItem(at: RoomScanPlugin.scansDir) }
            // captureModel writes its photos to capture-... and the finished model to model-....glb
            for url in try files.contentsOfDirectory(at: files.temporaryDirectory, includingPropertiesForKeys: nil) {
                let name = url.lastPathComponent
                if name.hasPrefix("capture-") || name.hasPrefix("model-") { try files.removeItem(at: url) }
            }
            call.resolve()
        } catch { call.reject("Could not remove the scan files: \(error.localizedDescription)") }
    }

    public func numberOfPreviewItems(in controller: QLPreviewController) -> Int { previewURL == nil ? 0 : 1 }
    public func previewController(_ controller: QLPreviewController, previewItemAt index: Int) -> QLPreviewItem { previewURL! as NSURL }

    static var scansDir: URL {
        FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0].appendingPathComponent("scans", isDirectory: true)
    }

    static func scanURL(_ kind: String, ext: String = "usdz") throws -> URL {
        // keep the 3D model with the app so it can be opened again later
        var dir = scansDir
        try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        // leave these files out of iCloud and computer backups (the web app keeps its own copy in its database)
        var noBackup = URLResourceValues()
        noBackup.isExcludedFromBackup = true
        try? dir.setResourceValues(noBackup)
        return dir.appendingPathComponent("\(kind)-\(Int(Date().timeIntervalSince1970)).\(ext)")
    }

    /// One room: its numbers plus its own 3D model. A house: every room's numbers plus one merged 3D model.
    static func package(_ rooms: [CapturedRoom], multi: Bool) async throws -> [String: Any] {
        if !multi, let room = rooms.first {
            var d = describe(room)
            let url = try scanURL("room")
            if #available(iOS 17.0, *) { try room.export(to: url, exportOptions: .parametric) } else { try room.export(to: url) }
            d["usdzPath"] = url.path
            return d
        }
        var out: [String: Any] = ["rooms": rooms.map(describe)]
        if #available(iOS 17.0, *) {
            // the merged model is a bonus: the sizes still come through if Apple can't stitch the rooms
            if let structure = try? await StructureBuilder(options: [.beautifyObjects]).capturedStructure(from: rooms) {
                let url = try scanURL("house")
                if (try? structure.export(to: url, exportOptions: .parametric)) != nil { out["usdzPath"] = url.path }
            }
        }
        return out
    }

    /// Turns a captured room into plain numbers for the web app, in metres, on the floor plane (x, z).
    static func describe(_ room: CapturedRoom) -> [String: Any] {
        func pos(_ t: simd_float4x4) -> SIMD3<Float> { SIMD3(t.columns.3.x, t.columns.3.y, t.columns.3.z) }
        func axis(_ t: simd_float4x4) -> SIMD3<Float> { simd_normalize(SIMD3(t.columns.0.x, t.columns.0.y, t.columns.0.z)) }
        func ends(_ s: CapturedRoom.Surface) -> [String: Any] {
            let c = pos(s.transform), d = axis(s.transform), h = s.dimensions.x / 2
            return ["x1": c.x - d.x * h, "z1": c.z - d.z * h, "x2": c.x + d.x * h, "z2": c.z + d.z * h,
                    "width": s.dimensions.x, "height": s.dimensions.y, "bottom": c.y - s.dimensions.y / 2]
        }
        let walls = room.walls.map(ends)
        var floor: [[Float]] = []
        var floorY: Float? = nil
        var label = ""
        if #available(iOS 17.0, *) {
            if let f = room.floors.first {
                for p in f.polygonCorners {
                    let w = f.transform * SIMD4<Float>(p.x, p.y, p.z, 1)
                    floor.append([w.x, w.z])
                }
                floorY = pos(f.transform).y
            }
            // Apple's own guess at the room type: bedroom, kitchen, livingRoom, bathroom, diningRoom
            if let sec = room.sections.first(where: { $0.label != .unidentified }) { label = String(describing: sec.label) }
        }
        let bottom = floorY ?? room.walls.map { pos($0.transform).y - $0.dimensions.y / 2 }.min() ?? 0
        let height = room.walls.map { pos($0.transform).y + $0.dimensions.y / 2 - bottom }.max() ?? 0
        let objects: [[String: Any]] = room.objects.map { o in
            ["category": String(describing: o.category), "width": o.dimensions.x, "height": o.dimensions.y, "depth": o.dimensions.z]
        }
        return [
            "walls": walls,
            "doors": room.doors.map(ends),
            "windows": room.windows.map(ends),
            "openings": room.openings.map(ends),
            "objects": objects,
            "floor": floor,
            "floorY": bottom,
            "label": label,
            "height": height,
        ]
    }
}

enum RoomScanError: Error { case cancelled }

/// Full-screen scanner: Apple's guided capture view with Cancel and Done buttons.
/// In house mode (iOS 17+) one AR session keeps running from room to room, so every room
/// lands in the same coordinate space and the rooms sit together on the plan.
/// A light tap in the hand each time the scan picks up something new, so the person can tell it is still adding
/// without watching the screen. Never more than about six taps a second.
final class ScanHaptics {
    private let soft = UIImpactFeedbackGenerator(style: .soft)
    private let firm = UIImpactFeedbackGenerator(style: .rigid)
    private var last: TimeInterval = 0
    func prepare() { soft.prepare(); firm.prepare() }
    /// the scan grew a little
    func tick() {
        let now = ProcessInfo.processInfo.systemUptime
        guard now - last > 0.16 else { return }
        last = now
        soft.impactOccurred(intensity: 0.7)
        soft.prepare()
    }
    /// something whole was added: a wall, a door, a photo
    func found() {
        let now = ProcessInfo.processInfo.systemUptime
        guard now - last > 0.16 else { return }
        last = now
        firm.impactOccurred(intensity: 0.9)
        firm.prepare()
    }
}

class RoomScanViewController: UIViewController, RoomCaptureViewDelegate, RoomCaptureSessionDelegate {
    private let haptics = ScanHaptics()
    private var seen = 0
    var multi = false
    var onFinish: ((Result<[CapturedRoom], Error>) -> Void)?
    private var captureView: RoomCaptureView!
    private var arSession: ARSession?
    private var rooms: [CapturedRoom] = []
    private var lastRoom: CapturedRoom?
    private var scanning = false
    private var processing = false // Room done was tapped and RoomPlan is still tidying that room
    private var keepAsked = false // Keep was tapped while it was: hand the rooms over once it has arrived
    private var finished = false
    private let doneButton = UIButton(type: .system)
    private let nextButton = UIButton(type: .system)
    private let cancelButton = UIButton(type: .system)
    private let hint = UILabel()

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black
        if multi, #available(iOS 17.0, *) {
            let session = ARSession()
            arSession = session
            captureView = RoomCaptureView(frame: view.bounds, arSession: session)
        } else {
            captureView = RoomCaptureView(frame: view.bounds)
        }
        captureView.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        captureView.delegate = self
        captureView.captureSession.delegate = self
        view.addSubview(captureView)

        style(cancelButton, title: "Cancel", filled: false)
        style(doneButton, title: multi ? "Room done" : "Done", filled: true)
        style(nextButton, title: "Next room", filled: false)
        nextButton.isHidden = true
        cancelButton.addTarget(self, action: #selector(cancelTapped), for: .touchUpInside)
        doneButton.addTarget(self, action: #selector(doneTapped), for: .touchUpInside)
        nextButton.addTarget(self, action: #selector(nextTapped), for: .touchUpInside)
        hint.textColor = .white
        hint.font = .systemFont(ofSize: 15, weight: .medium)
        hint.numberOfLines = 0
        hint.textAlignment = .center
        hint.backgroundColor = UIColor.black.withAlphaComponent(0.45)
        hint.layer.cornerRadius = 12
        hint.clipsToBounds = true
        setHint()
        for v in [cancelButton, doneButton, nextButton, hint] as [UIView] { v.translatesAutoresizingMaskIntoConstraints = false; view.addSubview(v) }
        let g = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            cancelButton.leadingAnchor.constraint(equalTo: g.leadingAnchor, constant: 16),
            cancelButton.topAnchor.constraint(equalTo: g.topAnchor, constant: 8),
            doneButton.trailingAnchor.constraint(equalTo: g.trailingAnchor, constant: -16),
            doneButton.topAnchor.constraint(equalTo: g.topAnchor, constant: 8),
            nextButton.trailingAnchor.constraint(equalTo: doneButton.leadingAnchor, constant: -10),
            nextButton.topAnchor.constraint(equalTo: g.topAnchor, constant: 8),
            hint.leadingAnchor.constraint(equalTo: g.leadingAnchor, constant: 24),
            hint.trailingAnchor.constraint(equalTo: g.trailingAnchor, constant: -24),
            hint.bottomAnchor.constraint(equalTo: g.bottomAnchor, constant: -24),
            hint.heightAnchor.constraint(greaterThanOrEqualToConstant: 52),
        ])
    }

    private func setHint() {
        if !multi { hint.text = "Walk slowly round the room, pointing at the walls, floor and corners."; return }
        hint.text = rooms.isEmpty
            ? "Start in the first room. Walk slowly round it, pointing at the walls, floor and corners, then tap Room done."
            : "Room \(rooms.count + 1): walk into it and scan it the same way, then tap Room done."
    }

    private func style(_ b: UIButton, title: String, filled: Bool) {
        b.setTitle(title, for: .normal)
        b.titleLabel?.font = .systemFont(ofSize: 17, weight: .semibold)
        b.setTitleColor(.white, for: .normal)
        b.backgroundColor = filled ? UIColor(red: 4 / 255, green: 120 / 255, blue: 87 / 255, alpha: 1) : UIColor.black.withAlphaComponent(0.45)
        b.layer.cornerRadius = 20
        b.contentEdgeInsets = UIEdgeInsets(top: 10, left: 18, bottom: 10, right: 18)
    }

    private var started = false
    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        // only once: if the screen appears again (after a system prompt, say) a finished room must not be thrown away
        guard !started else { return }
        started = true
        start()
    }

    private func start() {
        lastRoom = nil
        scanning = true
        seen = 0
        haptics.prepare()
        captureView.captureSession.run(configuration: RoomCaptureSession.Configuration())
    }

    private func stopRoom() {
        scanning = false
        if multi, #available(iOS 17.0, *) { captureView.captureSession.stop(pauseARSession: false) }
        else { captureView.captureSession.stop() }
    }

    /// everything scanned so far, the room just finished included
    private var kept: [CapturedRoom] { rooms + (lastRoom.map { [$0] } ?? []) }

    @objc private func cancelTapped() {
        // rooms already scanned are never thrown away without asking; the scan carries on behind the question
        if kept.isEmpty && !processing { leave(.failure(RoomScanError.cancelled)); return }
        let what = kept.count == 1 ? "room" : "rooms"
        let ask = UIAlertController(title: kept.isEmpty ? "Keep the room being tidied up?" : "Keep the \(kept.count) \(what) already scanned?", message: kept.isEmpty ? nil : processing ? "The room being tidied up is kept too, if it can be." : nil, preferredStyle: .alert)
        ask.addAction(UIAlertAction(title: "Keep", style: .default) { [weak self] _ in self?.keepRooms() })
        ask.addAction(UIAlertAction(title: "Throw away", style: .destructive) { [weak self] _ in self?.leave(.failure(RoomScanError.cancelled)) })
        // after Keep, this takes it back: the scanner no longer closes by itself when the last room arrives
        ask.addAction(UIAlertAction(title: "Carry on scanning", style: .cancel) { [weak self] _ in
            guard let self = self, self.keepAsked else { return }
            self.keepAsked = false
            if self.processing { self.hint.text = "Tidying up the scan…" }
        })
        present(ask, animated: true)
    }

    /// The rooms are counted now, not when the question was asked: one may have arrived since. One still being tidied is waited for;
    /// tapping Cancel and Keep again goes without it
    private func keepRooms() {
        if processing, !keepAsked || kept.isEmpty { keepAsked = true; hint.text = "Tidying up the last room, then saving…"; return }
        leave(.success(kept))
    }

    private func leave(_ result: Result<[CapturedRoom], Error>) {
        if scanning { captureView.captureSession.stop() }
        arSession?.pause()
        finish(result)
    }

    @objc private func doneTapped() {
        if let room = lastRoom {
            // "Use scan" / "Finish": hand over everything scanned so far
            if multi { rooms.append(room); lastRoom = nil }
            arSession?.pause()
            finish(.success(multi ? rooms : [room]))
            return
        }
        if !scanning, multi, !rooms.isEmpty { arSession?.pause(); finish(.success(rooms)); return }
        // first tap: stop scanning and let RoomPlan tidy the result; the button then saves it
        stopRoom()
        processing = true
        doneButton.isEnabled = false
        nextButton.isHidden = true
        doneButton.setTitle("Processing…", for: .normal)
        hint.text = "Tidying up the scan…"
    }

    @objc private func nextTapped() {
        if let room = lastRoom { rooms.append(room) }
        nextButton.isHidden = true
        nextButton.setTitle("Next room", for: .normal)
        doneButton.setTitle("Room done", for: .normal)
        setHint()
        start()
    }

    // RoomCaptureSessionDelegate: a tap, and a running count, each time RoomPlan finds another wall, door, window or fitting
    func captureSession(_ session: RoomCaptureSession, didUpdate room: CapturedRoom) {
        let walls = room.walls.count, gaps = room.doors.count + room.windows.count + room.openings.count
        let n = walls + gaps + room.objects.count
        DispatchQueue.main.async {
            guard self.scanning, n != self.seen else { return }
            if n > self.seen { self.haptics.found() }
            self.seen = n
            let w = "\(walls) wall\(walls == 1 ? "" : "s")", g = gaps == 1 ? "1 door or window" : "\(gaps) doors and windows"
            self.hint.text = "Found \(w)\(gaps > 0 ? ", \(g)" : ""). Keep going until every wall has a white outline, then tap \(self.multi ? "Room done" : "Done")."
        }
    }

    // RoomCaptureViewDelegate
    func captureView(shouldPresent roomDataForProcessing: CapturedRoomData, error: Error?) -> Bool { true }

    func captureView(didPresent processedResult: CapturedRoom, error: Error?) {
        processing = false
        if let error = error, processedResult.walls.isEmpty {
            if multi && !rooms.isEmpty {
                if keepAsked { leave(.success(kept)); return }
                // keep the rooms already scanned; this one can be tried again
                doneButton.isEnabled = true
                doneButton.setTitle("Finish", for: .normal)
                nextButton.setTitle("Try again", for: .normal)
                nextButton.isHidden = false
                hint.text = "That room didn't scan. Tap Try again, or Finish to keep the \(rooms.count) room\(rooms.count == 1 ? "" : "s") already done."
                return
            }
            finish(.failure(error)); return
        }
        lastRoom = processedResult
        if keepAsked { leave(.success(kept)); return }
        doneButton.isEnabled = true
        let found = "\(processedResult.walls.count) walls, \(processedResult.doors.count) doors, \(processedResult.windows.count) windows found."
        if multi {
            doneButton.setTitle("Finish", for: .normal)
            nextButton.isHidden = false
            hint.text = "Room \(rooms.count + 1): \(found) Tap Next room and walk through to it, or Finish to save."
        } else {
            doneButton.setTitle("Use scan", for: .normal)
            hint.text = "\(found) Tap Use scan to save the sizes."
        }
    }

    private func finish(_ result: Result<[CapturedRoom], Error>) {
        guard !finished else { return }
        finished = true
        // Asked of the screen that opened the scanner, so a question still open on top ("Keep the rooms already scanned?") goes with it. Asked of the scanner itself,
        // UIKit closes only that question, and the scanner, with nothing left running behind it, stays up for good
        (presentingViewController ?? self).dismiss(animated: true) { self.onFinish?(result) }
    }
}

// MARK: - Photo-real 3D model (LiDAR mesh + camera photos)

/// One photo kept while walking round, with where the camera was, so it can be laid onto the mesh.
struct CaptureFrame {
    let file: URL
    let transform: simd_float4x4      // camera to world
    let intrinsics: simd_float3x3     // for the full camera image (res)
    let res: SIMD2<Float>
    let depth: [Float]                // LiDAR depth in metres, dw x dh, empty if the phone gives none
    let dw: Int
    let dh: Int
}

/// Full-screen capture: the live LiDAR mesh is drawn over the camera while the person walks round.
/// A photo is kept each time the phone has moved or turned enough and is held steady.
class MeshCaptureViewController: UIViewController, ARSessionDelegate {
    var onFinish: ((Result<[String: Any], Error>) -> Void)?
    static let maxFrames = 150
    private var arView: ARView!
    private var frames: [CaptureFrame] = []
    private var lastPose: simd_float4x4?
    private var lastTime: TimeInterval = 0
    private var prevPose: simd_float4x4?
    private var prevTime: TimeInterval = 0
    private var busy = false
    private var stopping = false
    private var finished = false
    private var started = false
    private var taken = 0
    private let haptics = ScanHaptics()
    private var faces: [UUID: Int] = [:]   // triangles in each piece of the mesh
    private var facesFelt = 0
    private let queue = DispatchQueue(label: "uk.lettfolio.pointsurvey.capture")
    private let ci = CIContext()
    private let dir = FileManager.default.temporaryDirectory.appendingPathComponent("capture-\(UUID().uuidString)", isDirectory: true)
    private let doneButton = UIButton(type: .system)
    private let cancelButton = UIButton(type: .system)
    private let hint = UILabel()
    private let spinner = UIActivityIndicatorView(style: .large)

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black
        arView = ARView(frame: view.bounds, cameraMode: .ar, automaticallyConfigureSession: false)
        arView.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        arView.debugOptions.insert(.showSceneUnderstanding)
        view.addSubview(arView)
        for (b, t, f) in [(cancelButton, "Cancel", false), (doneButton, "Done", true)] {
            b.setTitle(t, for: .normal)
            b.titleLabel?.font = .systemFont(ofSize: 17, weight: .semibold)
            b.setTitleColor(.white, for: .normal)
            b.backgroundColor = f ? UIColor(red: 4 / 255, green: 120 / 255, blue: 87 / 255, alpha: 1) : UIColor.black.withAlphaComponent(0.45)
            b.layer.cornerRadius = 20
            b.contentEdgeInsets = UIEdgeInsets(top: 10, left: 18, bottom: 10, right: 18)
        }
        cancelButton.addTarget(self, action: #selector(cancelTapped), for: .touchUpInside)
        doneButton.addTarget(self, action: #selector(doneTapped), for: .touchUpInside)
        hint.textColor = .white
        hint.font = .systemFont(ofSize: 15, weight: .medium)
        hint.numberOfLines = 0
        hint.textAlignment = .center
        hint.backgroundColor = UIColor.black.withAlphaComponent(0.45)
        hint.layer.cornerRadius = 12
        hint.clipsToBounds = true
        spinner.color = .white
        spinner.hidesWhenStopped = true
        updateHint()
        for v in [cancelButton, doneButton, hint, spinner] as [UIView] { v.translatesAutoresizingMaskIntoConstraints = false; view.addSubview(v) }
        let g = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            cancelButton.leadingAnchor.constraint(equalTo: g.leadingAnchor, constant: 16),
            cancelButton.topAnchor.constraint(equalTo: g.topAnchor, constant: 8),
            doneButton.trailingAnchor.constraint(equalTo: g.trailingAnchor, constant: -16),
            doneButton.topAnchor.constraint(equalTo: g.topAnchor, constant: 8),
            hint.leadingAnchor.constraint(equalTo: g.leadingAnchor, constant: 24),
            hint.trailingAnchor.constraint(equalTo: g.trailingAnchor, constant: -24),
            hint.bottomAnchor.constraint(equalTo: g.bottomAnchor, constant: -24),
            hint.heightAnchor.constraint(greaterThanOrEqualToConstant: 52),
            spinner.centerXAnchor.constraint(equalTo: view.centerXAnchor),
            spinner.centerYAnchor.constraint(equalTo: view.centerYAnchor),
        ])
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        guard !started else { return }
        started = true
        try? FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        let config = ARWorldTrackingConfiguration()
        config.sceneReconstruction = .mesh
        if ARWorldTrackingConfiguration.supportsFrameSemantics(.sceneDepth) { config.frameSemantics.insert(.sceneDepth) }
        arView.session.delegate = self
        haptics.prepare()
        arView.session.run(config)
    }

    // The triangles drawn over the camera are the scan so far. A tap each time about 150 more of them are added.
    func session(_ session: ARSession, didAdd anchors: [ARAnchor]) { grew(anchors) }
    func session(_ session: ARSession, didUpdate anchors: [ARAnchor]) { grew(anchors) }
    func session(_ session: ARSession, didRemove anchors: [ARAnchor]) { for a in anchors { faces[a.identifier] = nil } }
    private func grew(_ anchors: [ARAnchor]) {
        guard !stopping else { return }
        var changed = false
        for case let m as ARMeshAnchor in anchors { faces[m.identifier] = m.geometry.faces.count; changed = true }
        guard changed else { return }
        let total = faces.values.reduce(0, +)
        if total < facesFelt { facesFelt = total }   // the mesh is tidied as it settles: don't wait for it to catch up
        if total - facesFelt >= 150 { facesFelt = total; haptics.tick() }
    }

    private func updateHint() {
        if frames.count >= Self.maxFrames { hint.text = "That's plenty of photos. Tap Done to build the 3D model."; return }
        hint.text = frames.isEmpty
            ? "Walk slowly round the room, about a metre from the walls. Paint every wall, the floor and the ceiling with triangles. You'll feel a tap as the scan grows."
            : "\(frames.count) photos. Anywhere without triangles hasn't been scanned yet. Tap Done when every surface is covered."
    }

    private static func moved(_ a: simd_float4x4, _ b: simd_float4x4) -> Float {
        simd_length(SIMD3(a.columns.3.x - b.columns.3.x, a.columns.3.y - b.columns.3.y, a.columns.3.z - b.columns.3.z))
    }
    private static func turned(_ a: simd_float4x4, _ b: simd_float4x4) -> Float {
        let fa = simd_normalize(SIMD3(a.columns.2.x, a.columns.2.y, a.columns.2.z)), fb = simd_normalize(SIMD3(b.columns.2.x, b.columns.2.y, b.columns.2.z))
        return acos(max(-1, min(1, simd_dot(fa, fb))))
    }

    func session(_ session: ARSession, didUpdate frame: ARFrame) {
        guard !stopping, case .normal = frame.camera.trackingState else { prevPose = nil; return }
        let t = frame.camera.transform, now = frame.timestamp
        defer { prevPose = t; prevTime = now }
        // skip blurred photos: the phone moving or turning fast
        if let p = prevPose, now - prevTime > 0.001 {
            let dt = Float(now - prevTime)
            if Self.turned(p, t) / dt > 0.7 || Self.moved(p, t) / dt > 0.5 { return }
        }
        if busy || frames.count >= Self.maxFrames { return }
        if let l = lastPose, now - lastTime < 0.4 || (Self.moved(l, t) < 0.25 && Self.turned(l, t) < 0.3) { return }
        busy = true
        lastPose = t
        lastTime = now
        var depth: [Float] = [], dw = 0, dh = 0
        if let d = frame.sceneDepth?.depthMap {
            CVPixelBufferLockBaseAddress(d, .readOnly)
            dw = CVPixelBufferGetWidth(d); dh = CVPixelBufferGetHeight(d)
            let row = CVPixelBufferGetBytesPerRow(d)
            if let base = CVPixelBufferGetBaseAddress(d) {
                depth = [Float](repeating: 0, count: dw * dh)
                for y in 0..<dh {
                    let line = base.advanced(by: y * row).assumingMemoryBound(to: Float32.self)
                    for x in 0..<dw { depth[y * dw + x] = line[x] }
                }
            }
            CVPixelBufferUnlockBaseAddress(d, .readOnly)
        }
        let buf = frame.capturedImage, k = frame.camera.intrinsics
        let res = SIMD2(Float(frame.camera.imageResolution.width), Float(frame.camera.imageResolution.height))
        taken += 1
        let url = dir.appendingPathComponent("f\(taken).jpg")
        queue.async { [weak self] in
            guard let self = self else { return }
            // 75% of the camera's size keeps the model small enough for the phone's 3D viewer
            let img = CIImage(cvPixelBuffer: buf).transformed(by: CGAffineTransform(scaleX: 0.75, y: 0.75))
            let opts = [CIImageRepresentationOption(rawValue: kCGImageDestinationLossyCompressionQuality as String): 0.75]
            var ok = false
            if let cs = CGColorSpace(name: CGColorSpace.sRGB), let data = self.ci.jpegRepresentation(of: img, colorSpace: cs, options: opts) {
                ok = (try? data.write(to: url)) != nil
            }
            DispatchQueue.main.async {
                self.busy = false
                // a photo still being saved when Done is tapped is kept: Done waits for it (only Cancel drops it)
                guard ok, !self.finished else { return }
                self.frames.append(CaptureFrame(file: url, transform: t, intrinsics: k, res: res, depth: depth, dw: dw, dh: dh))
                self.haptics.found()
                self.updateHint()
            }
        }
    }

    @objc private func cancelTapped() {
        stopping = true
        arView.session.pause()
        try? FileManager.default.removeItem(at: dir)
        finish(.failure(RoomScanError.cancelled))
    }

    @objc private func doneTapped() {
        if frames.count < 3 { hint.text = "Not enough yet. Walk slowly round the room, pointing at every wall."; return }
        stopping = true
        let anchors = arView.session.currentFrame?.anchors.compactMap { $0 as? ARMeshAnchor } ?? []
        arView.session.pause()
        doneButton.isEnabled = false
        cancelButton.isEnabled = false
        spinner.startAnimating()
        hint.text = "Building the 3D model. This can take a minute."
        let dir = self.dir
        // wait for the last photo to be written, then build away from the screen's thread
        queue.async {
            DispatchQueue.main.async {
                let frames = self.frames
                DispatchQueue.global(qos: .userInitiated).async {
                    let result: Result<[String: Any], Error>
                    do { result = .success(try MeshModelBuilder.build(anchors: anchors, frames: frames)) } catch { result = .failure(error) }
                    try? FileManager.default.removeItem(at: dir)
                    DispatchQueue.main.async { self.spinner.stopAnimating(); self.finish(result) }
                }
            }
        }
    }

    private func finish(_ result: Result<[String: Any], Error>) {
        guard !finished else { return }
        finished = true
        dismiss(animated: true) { self.onFinish?(result) }
    }
}

enum MeshModelError: LocalizedError {
    case empty
    var errorDescription: String? { "The scan didn't pick up any surfaces. Try again, walking slowly with the room well lit." }
}

/// Lays the photos onto the LiDAR mesh and writes a .glb.
/// Each triangle takes its colour from the photo that saw it best: square on, close, near the middle
/// of the picture and not hidden behind something (checked with that photo's LiDAR depth).
/// Neighbouring triangles are nudged to use the same photo, which hides most seams.
/// The photos themselves become the textures, so there is no resampling and no loss of detail.
enum MeshModelBuilder {
    struct Cam {
        let inv: simd_float4x4, pos: SIMD3<Float>, fx: Float, fy: Float, cx: Float, cy: Float, w: Float, h: Float
        let depth: [Float], dw: Int, dh: Int
        init(_ f: CaptureFrame) {
            inv = simd_inverse(f.transform)
            pos = SIMD3(f.transform.columns.3.x, f.transform.columns.3.y, f.transform.columns.3.z)
            fx = f.intrinsics.columns.0.x; fy = f.intrinsics.columns.1.y; cx = f.intrinsics.columns.2.x; cy = f.intrinsics.columns.2.y
            w = f.res.x; h = f.res.y; depth = f.depth; dw = f.dw; dh = f.dh
        }
        /// pixel position in the full camera image and distance in front of the camera, or nil if behind it
        func project(_ p: SIMD3<Float>) -> (u: Float, v: Float, z: Float)? {
            let c = inv * SIMD4(p, 1)
            let z = -c.z
            if z < 0.05 { return nil }
            return (cx + fx * c.x / z, cy - fy * c.y / z, z)
        }
        func inside(_ q: (u: Float, v: Float, z: Float), margin: Float) -> Bool {
            q.u >= margin && q.v >= margin && q.u <= w - margin && q.v <= h - margin
        }
        func hidden(_ q: (u: Float, v: Float, z: Float)) -> Bool {
            guard dw > 0, dh > 0, depth.count == dw * dh else { return false }
            let x = min(dw - 1, max(0, Int(q.u / w * Float(dw)))), y = min(dh - 1, max(0, Int(q.v / h * Float(dh))))
            let d = depth[y * dw + x]
            return d > 0 && q.z > d + 0.08 + 0.03 * q.z
        }
    }

    static func build(anchors: [ARMeshAnchor], frames: [CaptureFrame]) throws -> [String: Any] {
        // 1. the whole mesh in world coordinates
        var pts: [SIMD3<Float>] = []
        var tris: [UInt32] = []
        for a in anchors {
            let g = a.geometry, base = UInt32(pts.count)
            let vs = g.vertices, vp = vs.buffer.contents().advanced(by: vs.offset)
            for i in 0..<vs.count {
                let f = vp.advanced(by: i * vs.stride).assumingMemoryBound(to: Float.self)
                let w = a.transform * SIMD4(f[0], f[1], f[2], 1)
                pts.append(SIMD3(w.x, w.y, w.z))
            }
            let fs = g.faces, fp = fs.buffer.contents(), n = fs.indexCountPerPrimitive
            guard n == 3 else { continue }
            for i in 0..<(fs.count * 3) {
                let idx: UInt32 = fs.bytesPerIndex == 2
                    ? UInt32(fp.advanced(by: i * 2).assumingMemoryBound(to: UInt16.self).pointee)
                    : fp.advanced(by: i * 4).assumingMemoryBound(to: UInt32.self).pointee
                tris.append(base + idx)
            }
        }
        let nt = tris.count / 3
        if nt == 0 { throw MeshModelError.empty }
        let cams = frames.map(Cam.init)

        // 2. the best three photos for each triangle
        let K = 3
        var cand = [Int32](repeating: -1, count: nt * K), score = [Float](repeating: 0, count: nt * K)
        for t in 0..<nt {
            let a = pts[Int(tris[t * 3])], b = pts[Int(tris[t * 3 + 1])], c = pts[Int(tris[t * 3 + 2])]
            let cr = simd_cross(b - a, c - a), area = simd_length(cr)
            if area < 1e-9 { continue }
            let nrm = cr / area, mid = (a + b + c) / 3
            for (ci, cam) in cams.enumerated() {
                let to = cam.pos - mid, d = simd_length(to)
                if d < 0.15 || d > 6 { continue }
                let facing = abs(simd_dot(nrm, to / d))
                if facing < 0.2 { continue }
                guard let q = cam.project(mid), cam.inside(q, margin: 8) else { continue }
                if cam.hidden(q) { continue }
                guard let qa = cam.project(a), let qb = cam.project(b), let qc = cam.project(c),
                      cam.inside(qa, margin: 1), cam.inside(qb, margin: 1), cam.inside(qc, margin: 1) else { continue }
                let r = min(1, hypot((q.u - cam.cx) / cam.w, (q.v - cam.cy) / cam.h) * 2)
                let s = facing * (1 - 0.4 * r) / (0.5 + d)
                // keep the top K, best first
                var j = K - 1
                if s <= score[t * K + j] && cand[t * K + j] >= 0 { continue }
                while j > 0 && (cand[t * K + j - 1] < 0 || score[t * K + j - 1] < s) {
                    cand[t * K + j] = cand[t * K + j - 1]; score[t * K + j] = score[t * K + j - 1]; j -= 1
                }
                cand[t * K + j] = Int32(ci); score[t * K + j] = s
            }
        }

        // 3. smooth: triangles that share a corner prefer the same photo, if it saw them nearly as well
        var choice = (0..<nt).map { cand[$0 * K] }
        var start = [Int](repeating: 0, count: pts.count + 1)
        for v in tris { start[Int(v) + 1] += 1 }
        for i in 0..<pts.count { start[i + 1] += start[i] }
        var fill = start, adj = [Int32](repeating: 0, count: tris.count)
        for (i, v) in tris.enumerated() { adj[fill[Int(v)]] = Int32(i / 3); fill[Int(v)] += 1 }
        for _ in 0..<2 {
            var next = choice
            for t in 0..<nt where cand[t * K] >= 0 {
                var votes = [Int32: Int](), total = 0
                for k in 0..<3 {
                    let v = Int(tris[t * 3 + k])
                    for e in start[v]..<start[v + 1] { let o = Int(adj[e]); if o != t, choice[o] >= 0 { votes[choice[o], default: 0] += 1; total += 1 } }
                }
                var best = choice[t], bestV: Float = -1
                for j in 0..<K where cand[t * K + j] >= 0 {
                    let c = cand[t * K + j], share = total > 0 ? Float(votes[c] ?? 0) / Float(total) : 0
                    let v = score[t * K + j] * (0.6 + 0.8 * share)
                    if v > bestV { bestV = v; best = c }
                }
                next[t] = best
            }
            choice = next
        }

        // 4. one part per photo, with each corner's place in that photo as its texture coordinate
        var groups = [Int32: [Int]]()
        for t in 0..<nt { groups[choice[t], default: []].append(t) }
        let glb = GLBWriter()
        var prims: [[String: Any]] = [], materials: [[String: Any]] = [], textures: [[String: Any]] = [], images: [[String: Any]] = []
        var used = 0
        for key in groups.keys.sorted() {
            let list = groups[key]!
            var local = [UInt32: UInt32](), pos: [Float] = [], uv: [Float] = [], idx: [UInt32] = []
            let cam: Cam? = key >= 0 ? cams[Int(key)] : nil
            for t in list {
                for k in 0..<3 {
                    let gv = tris[t * 3 + k]
                    if let l = local[gv] { idx.append(l); continue }
                    let p = pts[Int(gv)], l = UInt32(pos.count / 3)
                    local[gv] = l; idx.append(l)
                    pos += [p.x, p.y, p.z]
                    if let cam = cam, let q = cam.project(p) { uv += [q.u / cam.w, q.v / cam.h] } else { uv += [0, 0] }
                }
            }
            var attrs: [String: Any] = ["POSITION": glb.floats(pos, type: "VEC3", target: 34962, bounds: true)]
            var mat: [String: Any] = ["doubleSided": true, "extensions": ["KHR_materials_unlit": [String: Any]()]]
            if let _ = cam, let jpg = try? Data(contentsOf: frames[Int(key)].file) {
                attrs["TEXCOORD_0"] = glb.floats(uv, type: "VEC2", target: 34962, bounds: false)
                images.append(["bufferView": glb.view(jpg, target: nil), "mimeType": "image/jpeg"])
                textures.append(["source": images.count - 1, "sampler": 0])
                mat["pbrMetallicRoughness"] = ["baseColorTexture": ["index": textures.count - 1], "metallicFactor": 0, "roughnessFactor": 1]
                used += 1
            } else {
                // seen by no photo: plain grey
                mat["pbrMetallicRoughness"] = ["baseColorFactor": [0.72, 0.72, 0.72, 1], "metallicFactor": 0, "roughnessFactor": 1]
            }
            materials.append(mat)
            prims.append(["attributes": attrs, "indices": glb.uints(idx), "material": materials.count - 1])
        }
        var json: [String: Any] = [
            "asset": ["version": "2.0", "generator": "Point Survey 3D capture"],
            "scene": 0, "scenes": [["nodes": [0]]],
            "nodes": [["mesh": 0, "name": "3D capture"]],
            "meshes": [["name": "3D capture", "primitives": prims]],
            "materials": materials,
            "extensionsUsed": ["KHR_materials_unlit"],
        ]
        if !images.isEmpty {
            json["images"] = images; json["textures"] = textures
            json["samplers"] = [["magFilter": 9729, "minFilter": 9987, "wrapS": 33071, "wrapT": 33071]]
        }
        // a temporary file: the app copies it into its own storage straight away, and iOS clears what's left
        let url = FileManager.default.temporaryDirectory.appendingPathComponent("model-\(Int(Date().timeIntervalSince1970)).glb")
        try glb.write(json: json, to: url)
        return ["glbPath": url.path, "triangles": nt, "photos": used]
    }
}

/// Minimal binary glTF (.glb) writer: one buffer, packed views, accessors.
final class GLBWriter {
    private var bin = Data()
    private var views: [[String: Any]] = []
    private var accessors: [[String: Any]] = []

    private func pad() { while bin.count % 4 != 0 { bin.append(0) } }

    func view(_ d: Data, target: Int?) -> Int {
        pad()
        var v: [String: Any] = ["buffer": 0, "byteOffset": bin.count, "byteLength": d.count]
        if let target = target { v["target"] = target }
        bin.append(d)
        views.append(v)
        return views.count - 1
    }

    func floats(_ a: [Float], type: String, target: Int, bounds: Bool) -> Int {
        let n = type == "VEC3" ? 3 : 2
        let d = a.withUnsafeBufferPointer { Data(buffer: $0) }
        var acc: [String: Any] = ["bufferView": view(d, target: target), "componentType": 5126, "count": a.count / n, "type": type]
        if bounds, a.count >= n {
            var lo = [Float](repeating: .greatestFiniteMagnitude, count: n), hi = [Float](repeating: -.greatestFiniteMagnitude, count: n)
            for (i, x) in a.enumerated() { lo[i % n] = min(lo[i % n], x); hi[i % n] = max(hi[i % n], x) }
            acc["min"] = lo; acc["max"] = hi
        }
        accessors.append(acc)
        return accessors.count - 1
    }

    func uints(_ a: [UInt32]) -> Int {
        let d = a.withUnsafeBufferPointer { Data(buffer: $0) }
        accessors.append(["bufferView": view(d, target: 34963), "componentType": 5125, "count": a.count, "type": "SCALAR"])
        return accessors.count - 1
    }

    func write(json j: [String: Any], to url: URL) throws {
        pad()
        var json = j
        json["buffers"] = [["byteLength": bin.count]]
        json["bufferViews"] = views
        json["accessors"] = accessors
        var jd = try JSONSerialization.data(withJSONObject: json)
        while jd.count % 4 != 0 { jd.append(0x20) }
        var out = Data()
        func u32(_ v: UInt32) { var x = v.littleEndian; withUnsafeBytes(of: &x) { out.append(contentsOf: $0) } }
        u32(0x46546C67); u32(2); u32(UInt32(12 + 8 + jd.count + 8 + bin.count))
        u32(UInt32(jd.count)); u32(0x4E4F534A); out.append(jd)
        u32(UInt32(bin.count)); u32(0x004E4942); out.append(bin)
        try out.write(to: url)
    }
}
