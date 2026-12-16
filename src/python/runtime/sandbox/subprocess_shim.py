import contextlib
import io
import subprocess
import sys
import traceback


def install():
    if getattr(subprocess, "_pylove_patched", False):
        return

    _orig_run = subprocess.run

    def _safe_run(
        args,
        *pargs,
        capture_output=False,
        text=False,
        check=False,
        stdout=None,
        stderr=None,
        input=None,
        **kwargs,
    ):
        if isinstance(args, (list, tuple)) and len(args) >= 3 and args[1] == "-c":
            child_code = str(args[2])
            out_buf = io.StringIO()
            err_buf = io.StringIO()
            rc = 0

            prev_stdin = sys.stdin
            prev_argv = sys.argv
            try:
                if input is not None:
                    stdin_text = input.decode("utf-8") if isinstance(input, (bytes, bytearray)) else str(input)
                    sys.stdin = io.StringIO(stdin_text)
                sys.argv = ["-c", *[str(a) for a in args[3:]]]
                child_ns = {"__name__": "__main__"}
                with contextlib.redirect_stdout(out_buf), contextlib.redirect_stderr(err_buf):
                    exec(compile(child_code, "<subprocess>", "exec"), child_ns)
            except SystemExit as exc:
                rc = exc.code if isinstance(exc.code, int) else 1
            except Exception:
                rc = 1
                err_buf.write(traceback.format_exc())
            finally:
                sys.stdin = prev_stdin
                sys.argv = prev_argv

            out_val = out_buf.getvalue()
            err_val = err_buf.getvalue()
            want_out = capture_output or stdout == subprocess.PIPE
            want_err = capture_output or stderr == subprocess.PIPE
            if not want_out and out_val:
                sys.stdout.write(out_val)
            if not want_err and err_val:
                sys.stderr.write(err_val)

            res_out = (out_val if text else out_val.encode("utf-8")) if want_out else None
            res_err = (err_val if text else err_val.encode("utf-8")) if want_err else None
            if check and rc != 0:
                raise subprocess.CalledProcessError(rc, args, output=res_out, stderr=res_err)
            return subprocess.CompletedProcess(args, rc, res_out, res_err)

        return _orig_run(
            args,
            *pargs,
            capture_output=capture_output,
            text=text,
            check=check,
            stdout=stdout,
            stderr=stderr,
            input=input,
            **kwargs,
        )

    subprocess.run = _safe_run
    subprocess._pylove_patched = True
