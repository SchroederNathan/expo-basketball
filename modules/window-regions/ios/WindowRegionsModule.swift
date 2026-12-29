import ExpoModulesCore

public class WindowRegionsModule: Module {
  public func definition() -> ModuleDefinition {
    Name("WindowRegions")

    View(WindowRegionsView.self) {
      Events("onRegionsChange")
    }
  }
}
