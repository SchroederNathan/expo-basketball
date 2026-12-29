import ExpoModulesCore
import UIKit

// A transparent view covering the tab area, in the same coordinates as its panes.
final class WindowRegionsView: ExpoView {
  let onRegionsChange = EventDispatcher()
  private var lastSize: CGSize = .zero
  private var lastDivision: CGRect?
  private var transitioning = false

  override func didMoveToWindow() {
    super.didMoveToWindow()
    setNeedsLayout()
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    guard let window, !bounds.isEmpty else { return }

    // Reading the region here also subscribes this view to crease changes
    // that leave the window size unchanged.
    var division: CGRect?
    #if compiler(>=6.4)
    if #available(iOS 27.1, *) {
      division = reservedRegions(kind: .division).first(where: { $0.isActive })?.frame
    }
    #endif

    guard !transitioning, lastSize != bounds.size || lastDivision != division else { return }
    // Don't move a detail controller between panes while UIKit is iterating
    // the tab controller's children during a display change.
    if let coordinator = window.rootViewController?.transitionCoordinator, coordinator.isAnimated {
      transitioning = true
      if coordinator.animate(alongsideTransition: nil, completion: { [weak self] _ in
        self?.transitioning = false
        self?.setNeedsLayout()
      }) { return }
      transitioning = false
    }

    lastSize = bounds.size
    lastDivision = division
    var payload: [String: Any] = ["width": bounds.width, "height": bounds.height]
    if let frame = division {
      payload["division"] = [
        "x": frame.minX, "y": frame.minY, "width": frame.width, "height": frame.height
      ]
    }
    onRegionsChange(payload)
  }
}
