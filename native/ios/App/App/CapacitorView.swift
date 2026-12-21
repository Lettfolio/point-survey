import SwiftUI
import UIKit
import Capacitor
import RoomPlan
import QuickLook
import simd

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
///   isSupported() -> { supported: Bool }   true on iPhones/iPads with LiDAR
///   scanRoom()    -> { walls, doors, windows, openings, objects, floor, height, usdzPath }
///                    rejects with "cancelled" if the person closes the scanner
///   preview({ path }) opens a saved .usdz in Apple's 3D/AR viewer
@objc(RoomScanPlugin)
public class RoomScanPlugin: CAPPlugin, CAPBridgedPlugin, QLPreviewControllerDataSource {
    public let identifier = "RoomScanPlugin"
    public let jsName = "RoomScan"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "isSupported", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "scanRoom", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "preview", returnType: CAPPluginReturnPromise),
    ]
    private var previewURL: URL?

    @objc func isSupported(_ call: CAPPluginCall) {
        call.resolve(["supported": RoomCaptureSession.isSupported])
    }

    @objc func scanRoom(_ call: CAPPluginCall) {
        guard RoomCaptureSession.isSupported else {
            call.reject("This device has no LiDAR scanner.", "unsupported")
            return
        }
        DispatchQueue.main.async {
            let scanner = RoomScanViewController()
            scanner.modalPresentationStyle = .fullScreen
            scanner.onFinish = { result in
                switch result {
                case .success(let room):
                    do { call.resolve(try RoomScanPlugin.describe(room)) } catch { call.reject("Could not save the scan: \(error.localizedDescription)") }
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

    /// Turns a captured room into plain numbers for the web app, in metres, on the floor plane (x, z).
    static func describe(_ room: CapturedRoom) throws -> [String: Any] {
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
        if #available(iOS 17.0, *), let f = room.floors.first {
            for p in f.polygonCorners {
                let w = f.transform * SIMD4<Float>(p.x, p.y, p.z, 1)
                floor.append([w.x, w.z])
            }
            floorY = pos(f.transform).y
        }
        let bottom = floorY ?? room.walls.map { pos($0.transform).y - $0.dimensions.y / 2 }.min() ?? 0
        let height = room.walls.map { pos($0.transform).y + $0.dimensions.y / 2 - bottom }.max() ?? 0
        let objects: [[String: Any]] = room.objects.map { o in
            ["category": String(describing: o.category), "width": o.dimensions.x, "height": o.dimensions.y, "depth": o.dimensions.z]
        }
        // keep the 3D model with the app so it can be opened again later
        let dir = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0].appendingPathComponent("scans", isDirectory: true)
        try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        let url = dir.appendingPathComponent("room-\(Int(Date().timeIntervalSince1970)).usdz")
        if #available(iOS 17.0, *) { try room.export(to: url, exportOptions: .parametric) } else { try room.export(to: url) }
        return [
            "walls": walls,
            "doors": room.doors.map(ends),
            "windows": room.windows.map(ends),
            "openings": room.openings.map(ends),
            "objects": objects,
            "floor": floor,
            "height": height,
            "usdzPath": url.path,
        ]
    }
}

enum RoomScanError: Error { case cancelled }

/// Full-screen scanner: Apple's guided capture view with Cancel and Done buttons.
class RoomScanViewController: UIViewController, RoomCaptureViewDelegate, RoomCaptureSessionDelegate {
    var onFinish: ((Result<CapturedRoom, Error>) -> Void)?
    private var captureView: RoomCaptureView!
    private var finalRoom: CapturedRoom?
    private var finished = false
    private let doneButton = UIButton(type: .system)
    private let cancelButton = UIButton(type: .system)
    private let hint = UILabel()

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = .black
        captureView = RoomCaptureView(frame: view.bounds)
        captureView.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        captureView.delegate = self
        captureView.captureSession.delegate = self
        view.addSubview(captureView)

        style(cancelButton, title: "Cancel", filled: false)
        style(doneButton, title: "Done", filled: true)
        cancelButton.addTarget(self, action: #selector(cancelTapped), for: .touchUpInside)
        doneButton.addTarget(self, action: #selector(doneTapped), for: .touchUpInside)
        hint.text = "Walk slowly round the room, pointing at the walls, floor and corners."
        hint.textColor = .white
        hint.font = .systemFont(ofSize: 15, weight: .medium)
        hint.numberOfLines = 0
        hint.textAlignment = .center
        hint.backgroundColor = UIColor.black.withAlphaComponent(0.45)
        hint.layer.cornerRadius = 12
        hint.clipsToBounds = true
        for v in [cancelButton, doneButton, hint] as [UIView] { v.translatesAutoresizingMaskIntoConstraints = false; view.addSubview(v) }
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
        ])
    }

    private func style(_ b: UIButton, title: String, filled: Bool) {
        b.setTitle(title, for: .normal)
        b.titleLabel?.font = .systemFont(ofSize: 17, weight: .semibold)
        b.setTitleColor(.white, for: .normal)
        b.backgroundColor = filled ? UIColor.systemBlue : UIColor.black.withAlphaComponent(0.45)
        b.layer.cornerRadius = 20
        b.contentEdgeInsets = UIEdgeInsets(top: 10, left: 18, bottom: 10, right: 18)
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        captureView.captureSession.run(configuration: RoomCaptureSession.Configuration())
    }

    @objc private func cancelTapped() {
        captureView.captureSession.stop()
        finish(.failure(RoomScanError.cancelled))
    }

    @objc private func doneTapped() {
        if let room = finalRoom { finish(.success(room)); return }
        // first tap: stop scanning and let RoomPlan tidy the result; the button then saves it
        captureView.captureSession.stop()
        doneButton.isEnabled = false
        doneButton.setTitle("Processing…", for: .normal)
        hint.text = "Tidying up the scan…"
    }

    // RoomCaptureViewDelegate
    func captureView(shouldPresent roomDataForProcessing: CapturedRoomData, error: Error?) -> Bool { true }

    func captureView(didPresent processedResult: CapturedRoom, error: Error?) {
        if let error = error, processedResult.walls.isEmpty { finish(.failure(error)); return }
        finalRoom = processedResult
        doneButton.isEnabled = true
        doneButton.setTitle("Use scan", for: .normal)
        hint.text = "\(processedResult.walls.count) walls, \(processedResult.doors.count) doors, \(processedResult.windows.count) windows found. Tap Use scan to save the sizes."
    }

    private func finish(_ result: Result<CapturedRoom, Error>) {
        guard !finished else { return }
        finished = true
        dismiss(animated: true) { self.onFinish?(result) }
    }
}
