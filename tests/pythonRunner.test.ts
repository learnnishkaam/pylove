import { describe, expect, it } from 'vitest';
import { runPythonCode } from '@/python/runtime/runner';

describe('pythonRunner (Pyodide runtime & private _pylove_sandbox)', () => {
  it('executes real Python with isolated namespaces and does not pollute globals', async () => {
    const first = await runPythonCode('secret = 42\nprint(secret * 2)');
    expect(first.runtime).toBe('pyodide');
    expect(first.error).toBeNull();
    expect(first.stdout.trim()).toBe('84');

    const second = await runPythonCode('print(secret)');
    expect(second.runtime).toBe('pyodide');
    expect(second.error).toContain("NameError: name 'secret' is not defined");

    const cleanNs = await runPythonCode('print("_pylove_execute" in globals(), "_AST_PREDICATES" in globals())');
    expect(cleanNs.error).toBeNull();
    expect(cleanNs.stdout.trim()).toBe('False False');
  }, 20000);

  it('supports stdin for input() calls and setupCode/callCode test harnesses', async () => {
    const ioRes = await runPythonCode('name = input()\nage = int(input())\nprint(f"{name}:{age + 1}")', {
      stdin: 'Ada\n29\n',
    });
    expect(ioRes.error).toBeNull();
    expect(ioRes.stdout.trim()).toBe('Ada:30');

    const harnessRes = await runPythonCode('def double(x):\n    return x * 2', {
      setupCode: 'val = 21',
      callCode: 'print(double(val))',
    });
    expect(harnessRes.error).toBeNull();
    expect(harnessRes.stdout.trim()).toBe('42');
  });

  it('provides isolated virtual filesystem fixtures and blocks path traversal', async () => {
    const res = await runPythonCode('with open("notes.txt") as f:\n    print(f.read().strip())', {
      files: { 'notes.txt': 'PyLove offline files work' },
    });
    expect(res.error).toBeNull();
    expect(res.stdout.trim()).toBe('PyLove offline files work');

    const next = await runPythonCode('open("notes.txt")');
    expect(next.error).toContain('FileNotFoundError');

    const traversal = await runPythonCode('print("hi")', {
      files: { '../escape.txt': 'nope' },
    });
    expect(traversal.error).toContain('Unsafe fixture path');
  });

  it('supports in-app stateful requests sandbox API, Session, sqlite3, subprocess input/argv, and asyncio.run', async () => {
    const reqRes = await runPythonCode(
      [
        'import requests',
        'with requests.Session() as s:',
        '    s.headers["X-Test"] = "1"',
        '    r1 = s.get("https://haydermuhib.me/api/users/1")',
        '    r2 = s.post("https://haydermuhib.me/api/users", json={"name": "Ada"})',
        '    r3 = s.patch(f"https://haydermuhib.me/api/users/{r2.json()[\'id\']}", json={"name": "Ada L."})',
        '    r4 = s.get("https://haydermuhib.me/api/users/999")',
        'print(r1.status_code, r1.json()["name"], "|", r2.status_code, r3.json()["name"], "|", r4.status_code)',
      ].join('\n'),
    );
    expect(reqRes.error).toBeNull();
    expect(reqRes.stdout.trim()).toBe('200 Leanne Graham | 201 Ada L. | 404');

    const sqlRes = await runPythonCode(
      'import sqlite3\nc = sqlite3.connect(":memory:")\nc.execute("CREATE TABLE t (n INT)")\nc.execute("INSERT INTO t VALUES (7)")\nprint(c.execute("SELECT n FROM t").fetchone()[0])',
    );
    expect(sqlRes.error).toBeNull();
    expect(sqlRes.stdout.trim()).toBe('7');

    const subRes = await runPythonCode(
      'import subprocess, sys\nr = subprocess.run([sys.executable, "-c", "import sys; print(sys.argv[1], sys.stdin.read().strip())", "arg1"], input="from-stdin", capture_output=True, text=True, check=True)\nprint(r.stdout.strip())',
    );
    expect(subRes.error).toBeNull();
    expect(subRes.stdout.trim()).toBe('arg1 from-stdin');

    const asyncRes = await runPythonCode(
      'import asyncio\nasync def task(n):\n    await asyncio.sleep(0)\n    return n * 10\nasync def main():\n    return await asyncio.gather(task(1), task(2))\nprint(asyncio.run(main()))',
    );
    expect(asyncRes.error).toBeNull();
    expect(asyncRes.stdout.trim()).toBe('[10, 20]');
  });
});
