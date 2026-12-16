import builtins
import io
import json
import os
import shutil
import sys
import tempfile
import traceback

from _pylove_sandbox.constraints import check_constraints

_RUN_SEQ = 0


def _format_clean_traceback(exc_type, exc_value, exc_tb):
    tb_entries = traceback.extract_tb(exc_tb)
    filtered = [frame for frame in tb_entries if frame.filename in ("main.py", "<setup>", "<test>", "<string>")]
    if filtered:
        lines = ["Traceback (most recent call last):"]
        for frame in filtered:
            lines.append(f'  File "{frame.filename}", line {frame.lineno}, in {frame.name}')
            if frame.line:
                lines.append(f"    {frame.line}")
        lines.extend(traceback.format_exception_only(exc_type, exc_value))
        return "".join(line if line.endswith("\n") else line + "\n" for line in lines).rstrip()
    return "".join(traceback.format_exception(exc_type, exc_value, exc_tb)).rstrip()


def _write_fixture_files(run_dir, files):
    root_real = os.path.realpath(run_dir)
    for rel_name, content in files.items():
        dest = os.path.realpath(os.path.join(root_real, rel_name))
        if not (dest == root_real or dest.startswith(root_real + os.sep)):
            raise ValueError(f"Unsafe fixture path outside sandbox: {rel_name!r}")
        parent = os.path.dirname(dest)
        if parent:
            os.makedirs(parent, exist_ok=True)
        with open(dest, "w", encoding="utf-8") as fh:
            fh.write(str(content))


def execute(code, stdin_text="", setup_code="", call_code="", files_json="null", constraints_json="null"):
    global _RUN_SEQ
    _RUN_SEQ += 1

    prev_cwd = os.getcwd()
    prev_stdin = sys.stdin
    prev_stdout = sys.stdout
    prev_stderr = sys.stderr
    prev_input = builtins.input

    run_dir = tempfile.mkdtemp(prefix=f"pylove_{_RUN_SEQ}_")
    out_buf = io.StringIO()
    err_buf = io.StringIO()
    error_text = None

    try:
        if "requests" in sys.modules and hasattr(sys.modules["requests"], "_reset_sandbox_api"):
            sys.modules["requests"]._reset_sandbox_api()

        constraints = json.loads(constraints_json) if constraints_json else None
        if constraints:
            constraint_err = check_constraints(code or "", constraints)
            if constraint_err:
                return json.dumps({
                    "stdout": "",
                    "stderr": constraint_err,
                    "error": constraint_err,
                })

        files = json.loads(files_json) if files_json else None
        if isinstance(files, dict):
            _write_fixture_files(run_dir, files)

        os.chdir(run_dir)
        stdin_stream = io.StringIO(stdin_text or "")
        sys.stdin = stdin_stream
        sys.stdout = out_buf
        sys.stderr = err_buf

        def _sandbox_input(prompt=""):
            if prompt:
                out_buf.write(str(prompt))
            line = stdin_stream.readline()
            if line == "":
                raise EOFError("EOF when reading a line (provide input in Stdin or run tests)")
            return line.rstrip("\r\n")

        builtins.input = _sandbox_input

        ns = {"__name__": "__main__", "__file__": os.path.join(run_dir, "main.py")}

        if setup_code and setup_code.strip():
            exec(compile(setup_code, "<setup>", "exec"), ns)

        if code and code.strip():
            exec(compile(code, "main.py", "exec"), ns)

        if call_code and call_code.strip():
            exec(compile(call_code, "<test>", "exec"), ns)

    except SystemExit as exc:
        if exc.code not in (None, 0):
            error_text = f"SystemExit: {exc.code}"
    except BaseException:
        exc_type, exc_value, exc_tb = sys.exc_info()
        error_text = _format_clean_traceback(exc_type, exc_value, exc_tb)
    finally:
        builtins.input = prev_input
        sys.stdin = prev_stdin
        sys.stdout = prev_stdout
        sys.stderr = prev_stderr
        try:
            os.chdir(prev_cwd)
        except OSError:
            pass
        shutil.rmtree(run_dir, ignore_errors=True)

    return json.dumps({
        "stdout": out_buf.getvalue(),
        "stderr": err_buf.getvalue(),
        "error": error_text,
    })
