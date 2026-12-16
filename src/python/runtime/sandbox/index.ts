import requestsShimPy from './requests_shim.py?raw';
import subprocessShimPy from './subprocess_shim.py?raw';
import asyncioShimPy from './asyncio_shim.py?raw';
import constraintsPy from './constraints.py?raw';
import executorPy from './executor.py?raw';

/**
 * Private Python package sources loaded into `_pylove_sandbox` inside Pyodide.
 * Loading as isolated modules avoids polluting `__main__` globals and keeps
 * every `.py` file valid, lintable, and testable standalone.
 */
export const SANDBOX_PACKAGE_MODULES: Readonly<Record<string, string>> = {
  requests_shim: requestsShimPy,
  subprocess_shim: subprocessShimPy,
  asyncio_shim: asyncioShimPy,
  constraints: constraintsPy,
  executor: executorPy,
};

/**
 * Builds the one-time bootstrap script that registers `_pylove_sandbox.*`
 * in `sys.modules`, installs the shims, and returns `(version, execute_fn)`.
 */
export function buildSandboxBootstrapScript(): string {
  const payloadJson = JSON.stringify(SANDBOX_PACKAGE_MODULES);
  return `
def _pylove_init():
    import json, sys, types

    sources = json.loads(${JSON.stringify(payloadJson)})
    pkg = types.ModuleType("_pylove_sandbox")
    pkg.__path__ = []
    sys.modules["_pylove_sandbox"] = pkg

    for name in ("requests_shim", "subprocess_shim", "asyncio_shim", "constraints", "executor"):
        mod_name = f"_pylove_sandbox.{name}"
        mod = types.ModuleType(mod_name)
        mod.__package__ = "_pylove_sandbox"
        sys.modules[mod_name] = mod
        setattr(pkg, name, mod)
        exec(compile(sources[name], f"<sandbox/{name}.py>", "exec"), mod.__dict__)

    sys.modules["_pylove_sandbox.requests_shim"].install()
    sys.modules["_pylove_sandbox.subprocess_shim"].install()
    sys.modules["_pylove_sandbox.asyncio_shim"].install()

    version = f"{sys.version_info.major}.{sys.version_info.minor}.{sys.version_info.micro}"
    return (version, sys.modules["_pylove_sandbox.executor"].execute)

_pylove_init()
`;
}
