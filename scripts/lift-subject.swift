import Foundation
import Vision
import CoreImage
import AppKit

let args = CommandLine.arguments
let ctx = CIContext()
for i in stride(from: 1, to: args.count, by: 2) {
    let inURL = URL(fileURLWithPath: args[i]); let outURL = URL(fileURLWithPath: args[i+1])
    guard let ci = CIImage(contentsOf: inURL) else { print("skip", args[i]); continue }
    let handler = VNImageRequestHandler(ciImage: ci)
    let req = VNGenerateForegroundInstanceMaskRequest()
    do {
        try handler.perform([req])
        guard let obs = req.results?.first else { print("no subject", args[i]); continue }
        let buf = try obs.generateMaskedImage(ofInstances: obs.allInstances, from: handler, croppedToInstancesExtent: true)
        let out = CIImage(cvPixelBuffer: buf)
        let cs = CGColorSpace(name: CGColorSpace.sRGB)!
        try ctx.writePNGRepresentation(of: out, to: outURL, format: .RGBA8, colorSpace: cs)
        print("ok", outURL.lastPathComponent, Int(out.extent.width), Int(out.extent.height))
    } catch { print("err", args[i], error) }
}
