import ast


def _has_kwarg(node):
    return isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef, ast.Lambda)) and node.args.kwarg is not None


_AST_PREDICATES = {
    "For": lambda n: isinstance(n, (ast.For, ast.AsyncFor)),
    "While": lambda n: isinstance(n, ast.While),
    "ListComp": lambda n: isinstance(n, ast.ListComp),
    "DictComp": lambda n: isinstance(n, ast.DictComp),
    "SetComp": lambda n: isinstance(n, ast.SetComp),
    "GeneratorExp": lambda n: isinstance(n, ast.GeneratorExp),
    "Lambda": lambda n: isinstance(n, ast.Lambda),
    "Try": lambda n: isinstance(n, ast.Try),
    "With": lambda n: isinstance(n, (ast.With, ast.AsyncWith)),
    "Yield": lambda n: isinstance(n, ast.Yield),
    "YieldFrom": lambda n: isinstance(n, ast.YieldFrom),
    "AsyncFunctionDef": lambda n: isinstance(n, ast.AsyncFunctionDef),
    "Await": lambda n: isinstance(n, ast.Await),
    "FunctionDef": lambda n: isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef)),
    "ClassDef": lambda n: isinstance(n, ast.ClassDef),
    "IfExp": lambda n: isinstance(n, ast.IfExp),
    "Kwarg": _has_kwarg,
}

_AST_LABELS = {
    "For": "a for loop",
    "While": "a while loop",
    "ListComp": "a list comprehension",
    "DictComp": "a dictionary comprehension",
    "SetComp": "a set comprehension",
    "GeneratorExp": "a generator expression",
    "Lambda": "a lambda expression",
    "Try": "a try/except block",
    "With": "a with context manager",
    "Yield": "a yield generator",
    "YieldFrom": "yield from",
    "AsyncFunctionDef": "an async def function",
    "Await": "await",
    "FunctionDef": "def",
    "ClassDef": "a class definition",
    "IfExp": "a conditional expression",
    "Kwarg": "**kwargs",
}


def _is_always_false(test_node):
    return isinstance(test_node, ast.Constant) and not test_node.value


def _walk_reachable(node):
    """Walk AST skipping statically dead branches like 'if False:'."""
    yield node
    for field, value in ast.iter_fields(node):
        if isinstance(node, (ast.If, ast.While)) and field == "body" and _is_always_false(node.test):
            continue
        if isinstance(value, list):
            for item in value:
                if isinstance(item, ast.AST):
                    yield from _walk_reachable(item)
        elif isinstance(value, ast.AST):
            yield from _walk_reachable(value)


def _extract_called_names(nodes):
    names = set()
    for node in nodes:
        if isinstance(node, ast.Call):
            if isinstance(node.func, ast.Name):
                names.add(node.func.id)
            elif isinstance(node.func, ast.Attribute):
                names.add(node.func.attr)
    return names


def _collect_scoped_functions(node, scope_prefix=""):
    """Collect defined functions keyed by lexical scope so unrelated methods do not collide."""
    defs = {}
    for child in ast.iter_child_nodes(node):
        if isinstance(child, ast.ClassDef):
            defs.update(_collect_scoped_functions(child, f"{scope_prefix}{child.name}."))
        elif isinstance(child, (ast.FunctionDef, ast.AsyncFunctionDef)):
            key = f"{scope_prefix}{child.name}"
            defs[key] = (child, scope_prefix)
            defs.update(_collect_scoped_functions(child, f"{key}."))
        elif not (isinstance(child, (ast.If, ast.While)) and _is_always_false(child.test)):
            defs.update(_collect_scoped_functions(child, scope_prefix))
    return defs


def _has_recursion(tree):
    scoped = _collect_scoped_functions(tree)
    if not scoped:
        return False

    by_bare = {}
    for key in scoped:
        bare = key.rsplit(".", 1)[-1]
        by_bare.setdefault(bare, []).append(key)

    graph = {}
    for key, (fnode, scope_prefix) in scoped.items():
        callees = set()
        for sub in _walk_reachable(fnode):
            if sub is fnode or not isinstance(sub, ast.Call):
                continue
            if isinstance(sub.func, ast.Name):
                name = sub.func.id
                # Match same scope, nested helper, or enclosing module-level function
                for candidate in (f"{scope_prefix}{name}", f"{key}.{name}", name):
                    if candidate in scoped:
                        callees.add(candidate)
            elif (
                isinstance(sub.func, ast.Attribute)
                and isinstance(sub.func.value, ast.Name)
                and sub.func.value.id in ("self", "cls")
                and scope_prefix
            ):
                candidate = f"{scope_prefix}{sub.func.attr}"
                if candidate in scoped:
                    callees.add(candidate)
        graph[key] = callees

    for start in graph:
        visited = set()
        stack = list(graph[start])
        while stack:
            curr = stack.pop()
            if curr == start:
                return True
            if curr not in visited:
                visited.add(curr)
                stack.extend(graph.get(curr, ()))
    return False


def check_constraints(code, constraints):
    if not constraints or not isinstance(constraints, dict):
        return None
    try:
        tree = ast.parse(code)
    except SyntaxError:
        return None

    reachable_nodes = list(_walk_reachable(tree))
    all_nodes = list(ast.walk(tree))
    reachable_calls = _extract_called_names(reachable_nodes)
    all_calls = _extract_called_names(all_nodes)

    for req in constraints.get("requireAst") or []:
        pred = _AST_PREDICATES.get(req)
        if pred and not any(pred(n) for n in reachable_nodes):
            label = _AST_LABELS.get(req, req)
            return f"ConstraintError: This lesson requires using {label} (comments and strings do not count)."

    req_any = constraints.get("requireAnyAst") or []
    if req_any:
        matched = any(
            (pred := _AST_PREDICATES.get(req)) is not None and any(pred(n) for n in reachable_nodes)
            for req in req_any
        )
        if not matched:
            labels = " or ".join(_AST_LABELS.get(r, r) for r in req_any)
            return f"ConstraintError: This lesson requires using {labels} (comments and strings do not count)."

    for forb in constraints.get("forbidAst") or []:
        pred = _AST_PREDICATES.get(forb)
        if pred and any(pred(n) for n in all_nodes):
            label = _AST_LABELS.get(forb, forb)
            return f"ConstraintError: Do not use {label} in this lesson."

    for cname in constraints.get("requireCalls") or []:
        if cname not in reachable_calls:
            return f"ConstraintError: This lesson requires calling '{cname}()' (comments and strings do not count)."

    for cname in constraints.get("forbidCalls") or []:
        if cname in all_calls:
            return f"ConstraintError: Do not use '{cname}()' in this lesson."

    if constraints.get("requireRecursion") and not _has_recursion(tree):
        return "ConstraintError: This lesson requires a recursive function (a function that calls itself)."

    if constraints.get("requireDecorator"):
        has_dec = any(
            isinstance(n, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)) and len(n.decorator_list) > 0
            for n in reachable_nodes
        )
        if not has_dec:
            return "ConstraintError: This lesson requires applying a @decorator."

    if constraints.get("requireTupleSwap"):
        has_swap = any(
            isinstance(n, ast.Assign)
            and isinstance(n.value, ast.Tuple)
            and len(n.value.elts) >= 2
            and any(isinstance(t, ast.Tuple) and len(t.elts) == len(n.value.elts) for t in n.targets)
            for n in reachable_nodes
        )
        if not has_swap:
            return "ConstraintError: Swap variables using tuple unpacking (e.g. x, y = y, x) without a temporary variable."

    return None
