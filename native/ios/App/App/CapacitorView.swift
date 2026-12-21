import SwiftUI
import UIKit
import Capacitor
import RoomPlan
import QuickLook
import simd
import ARKit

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
    }
}

// MARK: - LiDAR room scanner (Apple RoomPlan)

/// JavaScript: Capacitor.Plugins.RoomScan
///   isSupported() -> { supported: Bool, multiRoom: Bool }   LiDAR present; multiRoom needs iOS 17
///   scanRoom()    -> { walls, doors, windows, openings, objects, floor, floorY, label, height, usdzPath }
///                    rejects with "cancelled" if the person closes the scanner
///   scanHouse()   -> { rooms: [same shape as scanRoom, without usdzPath], usdzPath }
///                    one walk-through, room after room; all rooms share one coordinate space (iOS 17+)
///   preview({ path }) opens a saved .usdz in Apple's 3D/AR viewer
@objc(RoomScanPlugin)
public class RoomScanPlugin: CAPPlugin, CAPBridgedPlugin, QLPreviewControllerDataSource {
    public let identifier = "RoomScanPlugin"
    public let jsName = "RoomScan"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "isSupported", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "scanRoom", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "scanHouse", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "preview", returnType: CAPPluginReturnPromise),
    ]
    private var previewURL: URL?

    @objc func isSupported(_ call: CAPPluginCall) {
        var multi = false
        if #available(iOS 17.0, *) { multi = true }
        call.resolve(["supported": RoomCaptureSession.isSupported, "multiRoom": multi && RoomCaptureSession.isSupported])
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

    @objc func preview(_ call: CAPPluginCall) {
        guard let path = call.getString("path"), FileManager.default.fileExists(atPath: path) else {
            call.reject("This scan's 3D file isn't on this phone any more.")
            return
        }
        DispatchQueue.main.async {
            self.previewURL = URL(fileURLWithPath: path)
            let ql = QLPreviewController()
            ql.dataSource = self
            self.bridge?.viewController?.present(ql, animated: true)
            call.resolve()
        }
    }

    public func numberOfPreviewItems(in controller: QLPreviewController) -> Int { previewURL == nil ? 0 : 1 }
    public func previewController(_ controller: QLPreviewController, previewItemAt index: Int) -> QLPreviewItem { previewURL! as NSURL }

    private static func scanURL(_ kind: String) throws -> URL {
        // keep the 3D model with the app so it can be opened again later
        let dir = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0].appendingPathComponent("scans", isDirectory: true)
        try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        return dir.appendingPathComponent("\(kind)-\(Int(Date().timeIntervalSince1970)).usdz")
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
class RoomScanViewController: UIViewController, RoomCaptureViewDelegate, RoomCaptureSessionDelegate {
    var multi = false
    var onFinish: ((Result<[CapturedRoom], Error>) -> Void)?
    private var captureView: RoomCaptureView!
    private var arSession: ARSession?
    private var rooms: [CapturedRoom] = []
    private var lastRoom: CapturedRoom?
    private var scanning = false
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
        captureView.captureSession.run(configuration: RoomCaptureSession.Configuration())
    }

    private func stopRoom() {
        scanning = false
        if multi, #available(iOS 17.0, *) { captureView.captureSession.stop(pauseARSession: false) }
        else { captureView.captureSession.stop() }
    }

    @objc private func cancelTapped() {
        if scanning { captureView.captureSession.stop() }
        arSession?.pause()
        finish(.failure(RoomScanError.cancelled))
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

    // RoomCaptureViewDelegate
    func captureView(shouldPresent roomDataForProcessing: CapturedRoomData, error: Error?) -> Bool { true }

    func captureView(didPresent processedResult: CapturedRoom, error: Error?) {
        if let error = error, processedResult.walls.isEmpty {
            if multi && !rooms.isEmpty {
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
        dismiss(animated: true) { self.onFinish?(result) }
    }
}
