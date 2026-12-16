import type { MindMapConfig } from './mindMap';

const FUNDAMENTALS_MIND_MAP: MindMapConfig = {
  id: 'fundamentals',
  rootTitle: 'Python Fundamentals',
  title: 'Python Fundamentals & Built-ins Mind Map',
  buttonLabel: 'Python Fundamentals Mind Map',
  shortLabel: 'Fundamentals Map',
  tooltip: 'Interactive visual reference for Python syntax, loops, functions, strings, and lists',
  detailSectionLabel: 'Key Syntax & Methods',
  theme: {
    accent: '#2B6CB0',
    accentBorder: '#1E4E8C',
    codeBg: '#EFF6FF',
    codeText: '#1E40AF',
    codeBorder: '#BFDBFE',
    palette: ['#2B6CB0', '#0F766E', '#D97706', '#7C3AED', '#DC2626', '#15803D'],
  },
  categories: [
    {
      id: 'types-vars',
      title: 'Variables & Primitive Types',
      color: '#2B6CB0',
      description: 'Core scalar types, type casting, and print formatting.',
      items: [
        {
          key: 'int / float / str / bool',
          label: 'Core Scalar Types',
          summary: 'Store numbers, text, truth values, and None using snake_case names.',
          details: [
            { name: 'int(x, base)', values: 'str, base=10', note: 'Convert text or binary/hex strings into integers.' },
            { name: 'round(n, d)', values: 'float, int', note: 'Round numeric values to d decimal places.' },
            { name: 'divmod(a, b)', values: 'int, int', note: 'Return (quotient, remainder) in one call.' },
          ],
          example: 'score = int("42")\nq, r = divmod(score, 5)\nprint(f"q={q}, r={r}")',
        },
        {
          key: 'print() & input()',
          label: 'Console I/O',
          summary: 'Read user text and format output with sep, end, and f-strings.',
          details: [
            { name: 'sep', values: 'str (default " ")', note: 'Separator placed between multiple arguments.' },
            { name: 'end', values: 'str (default "\\n")', note: 'Trailing text appended after the output.' },
          ],
          example: 'print("Py", "Love", sep="-", end="!\n")',
        },
      ],
    },
    {
      id: 'control-loops',
      title: 'Control Flow & Loops',
      color: '#0F766E',
      description: 'Branching conditions, iteration helpers, and loop control.',
      items: [
        {
          key: 'if / elif / else',
          label: 'Conditional Branching',
          summary: 'Run code blocks based on boolean comparisons and logical operators.',
          details: [
            { name: 'and / or / not', values: 'short-circuit', note: 'Combine boolean expressions cleanly.' },
            { name: 'in / not in', values: 'membership', note: 'Test membership in strings, lists, and tuples.' },
          ],
          example: 'grade = "A" if score >= 90 else "B"',
        },
        {
          key: 'for / while / range',
          label: 'Iteration & Sequence Helpers',
          summary: 'Loop over sequences with index tracking and paired iteration.',
          details: [
            { name: 'range(start, stop, step)', values: 'lazy ints', note: 'Generate integer sequences without allocating a list.' },
            { name: 'enumerate(seq, start=0)', values: '(idx, val)', note: 'Yield index-item pairs during iteration.' },
            { name: 'zip(a, b, strict=True)', values: 'paired tuples', note: 'Iterate multiple sequences in lockstep.' },
          ],
          example: 'for i, name in enumerate(["Ada", "Grace"], start=1):\n    print(i, name)',
        },
      ],
    },
    {
      id: 'functions',
      title: 'Functions & Parameters',
      color: '#D97706',
      description: 'Reusable functions, defaults, keyword arguments, and safe patterns.',
      items: [
        {
          key: 'def & return',
          label: 'Function Contracts',
          summary: 'Define pure, testable functions with explicit parameters and docstrings.',
          details: [
            { name: 'default=None', values: 'avoid mutable defaults', note: 'Never use [] or {} as default argument values.' },
            { name: '*, kw_only', values: 'keyword-only', note: 'Force callers to pass flags by name.' },
            { name: 'pos_only, /', values: 'positional-only', note: 'Lock leading parameter positions.' },
          ],
          example: 'def add_tag(tag: str, tags=None):\n    tags = [] if tags is None else list(tags)\n    tags.append(tag)\n    return tags',
        },
      ],
    },
    {
      id: 'strings-lists',
      title: 'Strings, Lists & Tuples',
      color: '#7C3AED',
      description: 'Slicing, built-in string utilities, and list mutation methods.',
      items: [
        {
          key: 'str methods',
          label: 'Text Processing',
          summary: 'Transform, split, join, and inspect immutable strings.',
          details: [
            { name: 'strip / split / join', values: 'str <-> list[str]', note: 'Clean whitespace and convert between text and tokens.' },
            { name: 'replace / find / startswith', values: 'search & replace', note: 'Match prefixes, suffixes, and substrings.' },
            { name: 'casefold / zfill', values: 'normalization', note: 'Normalize casing and pad numeric strings.' },
          ],
          example: 'words = "  py,love  ".strip().split(",")\nprint("-".join(words).upper())',
        },
        {
          key: 'list & slicing',
          label: 'Mutable Sequences',
          summary: 'Slice with [start:stop:step] and update lists in place.',
          details: [
            { name: 'append / extend / pop', values: 'mutation', note: 'Add items or remove from an index.' },
            { name: 'sort(key=..., reverse=...)', values: 'in-place', note: 'Sort lists with custom key functions.' },
          ],
          example: 'nums = [3, 1, 2]\nnums.sort(reverse=True)\nprint(nums[:2])',
        },
      ],
    },
  ],
};

const COLLECTIONS_MIND_MAP: MindMapConfig = {
  id: 'collections',
  rootTitle: 'Collections & Logic',
  title: 'Collections, Comprehensions & Logic Mind Map',
  buttonLabel: 'Collections & Logic Mind Map',
  shortLabel: 'Collections Map',
  tooltip: 'Interactive reference for dicts, sets, comprehensions, sorting, and error handling',
  detailSectionLabel: 'Core Operations',
  theme: {
    accent: '#0F766E',
    accentBorder: '#115E59',
    codeBg: '#F0FDFA',
    codeText: '#115E59',
    codeBorder: '#99F6E4',
    palette: ['#0F766E', '#2B6CB0', '#D97706', '#7C3AED', '#DC2626'],
  },
  categories: [
    {
      id: 'dicts',
      title: 'Dictionaries',
      color: '#0F766E',
      description: 'O(1) key-value lookup, safe defaults, and merging.',
      items: [
        {
          key: 'dict methods',
          label: 'Safe Lookups & Merging',
          summary: 'Read, group, and combine key-value mappings cleanly.',
          details: [
            { name: 'get(k, default)', values: 'safe read', note: 'Avoid KeyError when a key is absent.' },
            { name: 'setdefault(k, val)', values: 'init once', note: 'Initialize nested lists or counters cleanly.' },
            { name: 'd1 | d2', values: 'Python 3.9+', note: 'Return a new merged dictionary without mutating inputs.' },
          ],
          example: 'counts = {}\nfor ch in "pylove":\n    counts[ch] = counts.get(ch, 0) + 1',
        },
      ],
    },
    {
      id: 'sets',
      title: 'Sets & frozenset',
      color: '#2B6CB0',
      description: 'Unique collections and set algebra.',
      items: [
        {
          key: 'set algebra',
          label: 'Union, Intersection & Difference',
          summary: 'Deduplicate collections and compare memberships in O(1).',
          details: [
            { name: 'a | b / a & b', values: 'union / intersect', note: 'Combine or find shared elements.' },
            { name: 'a - b / a ^ b', values: 'diff / sym-diff', note: 'Find items in one set or exclusively in either.' },
            { name: 'frozenset(iter)', values: 'immutable', note: 'Hashable set usable as a dict key.' },
          ],
          example: 'viewed = {"a", "b", "c"}\nbought = {"b"}\nrecommended = viewed - bought',
        },
      ],
    },
    {
      id: 'comprehensions',
      title: 'Comprehensions & Aggregators',
      color: '#D97706',
      description: 'Concise transformations and built-in reductions.',
      items: [
        {
          key: '[expr for x in seq if cond]',
          label: 'List & Dict Comprehensions',
          summary: 'Map and filter data into new lists, sets, or dicts in one readable expression.',
          details: [
            { name: 'sorted(seq, key=fn)', values: 'returns list', note: 'Sort any iterable without mutating the original.' },
            { name: 'any() / all()', values: 'short-circuit bool', note: 'Check if any or all predicates hold.' },
          ],
          example: 'evens = [n * n for n in range(10) if n % 2 == 0]',
        },
      ],
    },
    {
      id: 'higher-order-errors',
      title: 'Lambdas, Map/Filter & Try/Except',
      color: '#7C3AED',
      description: 'Inline functions and defensive exception handling.',
      items: [
        {
          key: 'lambda & map / filter',
          label: 'Functional Helpers',
          summary: 'Pass short anonymous functions into sorted(), map(), and filter().',
          details: [
            { name: 'lambda x: expr', values: 'single expression', note: 'Compact key or transform callback.' },
            { name: 'try / except / else', values: 'error guard', note: 'Catch specific exceptions like ValueError or KeyError.' },
          ],
          example: 'pairs = [("b", 2), ("a", 1)]\nprint(sorted(pairs, key=lambda item: item[1]))',
        },
      ],
    },
  ],
};

const OOP_MIND_MAP: MindMapConfig = {
  id: 'oop',
  rootTitle: 'OOP & Design Patterns',
  title: 'Object-Oriented Python & Design Patterns Mind Map',
  buttonLabel: 'OOP & Patterns Mind Map',
  shortLabel: 'OOP Map',
  tooltip: 'Interactive reference for classes, inheritance, encapsulation, dunder methods, and GoF patterns',
  detailSectionLabel: 'Core Concepts',
  theme: {
    accent: '#7C3AED',
    accentBorder: '#5B21B6',
    codeBg: '#F5F3FF',
    codeText: '#5B21B6',
    codeBorder: '#DDD6FE',
    palette: ['#7C3AED', '#2B6CB0', '#0F766E', '#D97706', '#DC2626'],
  },
  categories: [
    {
      id: 'classes-encapsulation',
      title: 'Classes & Encapsulation',
      color: '#7C3AED',
      description: 'State, constructors, properties, and access conventions.',
      items: [
        {
          key: 'class & __init__',
          label: 'Constructors & Attributes',
          summary: 'Bundle instance state and behavior around self.',
          details: [
            { name: '@property', values: 'getter / setter', note: 'Validate reads and writes without breaking attribute syntax.' },
            { name: '_protected / __private', values: 'name mangling', note: 'Signal internal state and prevent accidental subclass clashes.' },
            { name: 'Enum / IntEnum', values: 'named constants', note: 'Replace magic strings and numbers with explicit enum members.' },
          ],
          example: 'class Account:\n    def __init__(self, balance: int):\n        self._balance = balance\n    @property\n    def balance(self) -> int:\n        return self._balance',
        },
      ],
    },
    {
      id: 'inheritance-abc',
      title: 'Inheritance, MRO & ABC',
      color: '#2B6CB0',
      description: 'Subclassing, super(), polymorphism, and abstract contracts.',
      items: [
        {
          key: 'super() & ABC',
          label: 'Polymorphism & Interfaces',
          summary: 'Share base behavior with super() and enforce contracts with @abstractmethod.',
          details: [
            { name: 'Class.__mro__', values: 'C3 linearization', note: 'Inspect exact method lookup order in multiple inheritance.' },
            { name: 'ABC & @abstractmethod', values: 'abc module', note: 'Prevent instantiating incomplete base classes.' },
            { name: 'getattr / hasattr / repr', values: 'introspection', note: 'Inspect and debug objects dynamically.' },
          ],
          example: 'from abc import ABC, abstractmethod\n\nclass Shape(ABC):\n    @abstractmethod\n    def area(self) -> float: ...',
        },
      ],
    },
    {
      id: 'dunder-composition',
      title: 'Dunder Methods & Composition',
      color: '#0F766E',
      description: 'Operator overloading, containers, and composition over inheritance.',
      items: [
        {
          key: '__repr__ / __len__ / __getitem__',
          label: 'Python Data Model',
          summary: 'Make custom classes work natively with print(), len(), +, and indexing.',
          details: [
            { name: '__eq__ / __lt__ / __add__', values: 'operators', note: 'Enable equality, sorting, and arithmetic.' },
            { name: 'Composition', values: 'has-a', note: 'Inject collaborator objects instead of deep inheritance trees.' },
          ],
          example: 'class Bag:\n    def __init__(self, items): self._items = list(items)\n    def __len__(self): return len(self._items)',
        },
      ],
    },
    {
      id: 'design-patterns',
      title: 'Design Patterns',
      color: '#D97706',
      description: 'Creational, structural, and behavioral patterns in Python.',
      items: [
        {
          key: 'Factory / Strategy / Observer',
          label: 'Core GoF Patterns',
          summary: 'Decouple object creation, interchangeable algorithms, and event subscribers.',
          details: [
            { name: 'Factory / Singleton', values: 'creational', note: 'Centralize construction or share one instance.' },
            { name: 'Adapter / Decorator / Composite', values: 'structural', note: 'Bridge interfaces, wrap behavior, or model trees.' },
            { name: 'Observer / Strategy / State / Command', values: 'behavioral', note: 'Swap policies cleanly without giant if/elif chains.' },
          ],
          example: 'class Notifier:\n    def __init__(self, strategy): self.strategy = strategy\n    def send(self, msg): return self.strategy(msg)',
        },
      ],
    },
  ],
};

const ESSENTIALS_MIND_MAP: MindMapConfig = {
  id: 'essentials',
  rootTitle: 'Everyday Python Essentials',
  title: 'Exceptions, Files, Stdlib, JSON & Regex Mind Map',
  buttonLabel: 'Everyday Essentials Mind Map',
  shortLabel: 'Essentials Map',
  tooltip: 'Interactive reference for exceptions, file I/O, Python standard library, JSON, and regex',
  detailSectionLabel: 'Key APIs',
  theme: {
    accent: '#D97706',
    accentBorder: '#B45309',
    codeBg: '#FFFBEB',
    codeText: '#B45309',
    codeBorder: '#FDE68A',
    palette: ['#D97706', '#2B6CB0', '#0F766E', '#7C3AED', '#DC2626'],
  },
  categories: [
    {
      id: 'exceptions',
      title: 'Exception Handling',
      color: '#DC2626',
      description: 'Structured error handling, chaining, and custom exceptions.',
      items: [
        {
          key: 'try / except / else / finally',
          label: 'Error Flow & Custom Exceptions',
          summary: 'Catch specific exception types, chain root causes, and always release resources.',
          details: [
            { name: 'raise CustomError(...) from err', values: 'chaining', note: 'Preserve original traceback context.' },
            { name: 'else / finally', values: 'post-blocks', note: 'else runs on success; finally always runs.' },
          ],
          example: 'class ConfigError(ValueError): pass\ntry:\n    port = int("abc")\nexcept ValueError as err:\n    raise ConfigError("invalid port") from err',
        },
      ],
    },
    {
      id: 'files-json',
      title: 'File I/O & JSON',
      color: '#2B6CB0',
      description: 'Context-managed file streams and deterministic JSON serialization.',
      items: [
        {
          key: 'with open() & json',
          label: 'Files & JSON Serialization',
          summary: 'Always open files inside a with block and serialize with json.dumps/loads.',
          details: [
            { name: 'open(path, mode, encoding="utf-8")', values: 'r / w / a / x', note: 'Auto-close file handles on exit.' },
            { name: 'json.dumps(..., indent=2, sort_keys=True)', values: 'encode', note: 'Produce clean, deterministic JSON text.' },
            { name: 'json.loads(text)', values: 'decode', note: 'Parse JSON strings into Python dicts and lists.' },
          ],
          example: 'import json\npayload = json.loads(\'{"ok": true}\')\nprint(json.dumps(payload, indent=2, sort_keys=True))',
        },
      ],
    },
    {
      id: 'stdlib',
      title: 'Standard Library Essentials',
      color: '#0F766E',
      description: 'Built-in batteries: os, csv, sqlite3, argparse, hashlib, urllib.parse.',
      items: [
        {
          key: 'csv / sqlite3 / hashlib / argparse',
          label: 'Zero-Dependency Batteries',
          summary: 'Solve CLI, database, hashing, and URL tasks with Python stdlib.',
          details: [
            { name: 'sqlite3.connect(":memory:")', values: 'parameterized SQL', note: 'Always bind values with ? placeholders.' },
            { name: 'csv.DictReader / DictWriter', values: 'tabular text', note: 'Read and write header-mapped CSV rows.' },
            { name: 'hashlib.sha256 / secrets', values: 'hashing & tokens', note: 'Generate cryptographic hashes and secure tokens.' },
          ],
          example: 'import hashlib\nprint(hashlib.sha256(b"pylove").hexdigest()[:8])',
        },
      ],
    },
    {
      id: 'regex',
      title: 'Regular Expressions (re)',
      color: '#7C3AED',
      description: 'Compiled patterns, named groups, quantifiers, and lookarounds.',
      items: [
        {
          key: 're.compile / finditer / sub',
          label: 'Pattern Extraction & Redaction',
          summary: 'Use raw strings r"..." with named groups (?P<name>...) for readable regex.',
          details: [
            { name: 're.IGNORECASE / re.MULTILINE', values: 'flags', note: 'Control case sensitivity and line anchors.' },
            { name: '(?=...) / (?<=...)', values: 'lookarounds', note: 'Assert surrounding context without consuming characters.' },
          ],
          example: 'import re\npat = re.compile(r"(?P<user>[\\w.]+)@haydermuhib\\.me")\nprint(pat.sub("***@haydermuhib.me", "ada@haydermuhib.me"))',
        },
      ],
    },
  ],
};

const FUNCTIONAL_MIND_MAP: MindMapConfig = {
  id: 'functional',
  rootTitle: 'Functional & Recursion',
  title: 'Lambdas, Iterators, Decorators & Recursion Mind Map',
  buttonLabel: 'Functional & Recursion Mind Map',
  shortLabel: 'Functional Map',
  tooltip: 'Interactive reference for lambdas, iterator protocol, decorators, and recursive algorithms',
  detailSectionLabel: 'Key Patterns',
  theme: {
    accent: '#059669',
    accentBorder: '#047857',
    codeBg: '#ECFDF5',
    codeText: '#047857',
    codeBorder: '#A7F3D0',
    palette: ['#059669', '#2B6CB0', '#7C3AED', '#D97706'],
  },
  categories: [
    {
      id: 'iterators',
      title: 'Iterator Protocol & itertools',
      color: '#059669',
      description: 'Lazy evaluation with __iter__, __next__, and itertools.',
      items: [
        {
          key: '__iter__ & __next__',
          label: 'Custom Iterators',
          summary: 'Implement __iter__ returning self and __next__ raising StopIteration when exhausted.',
          details: [
            { name: 'iter(obj) / next(it, default)', values: 'built-ins', note: 'Advance iterators manually and safely.' },
            { name: 'itertools.islice / cycle / chain', values: 'lazy combinators', note: 'Compose infinite and finite streams without copying.' },
          ],
          example: 'from itertools import islice, count\nprint(list(islice(count(10, 2), 4)))',
        },
      ],
    },
    {
      id: 'decorators',
      title: 'Decorators & Closures',
      color: '#7C3AED',
      description: 'Wrap functions cleanly with @functools.wraps.',
      items: [
        {
          key: '@decorator & @wraps',
          label: 'Function Wrappers',
          summary: 'Add timing, caching, validation, or rate limiting without changing function internals.',
          details: [
            { name: '@functools.wraps(fn)', values: 'metadata', note: 'Preserve __name__ and __doc__ on wrapped functions.' },
            { name: 'decorator factory', values: '3-level closure', note: 'Accept configuration arguments like @rate_limit(5).' },
          ],
          example: 'from functools import wraps\n\ndef log_calls(fn):\n    @wraps(fn)\n    def wrapper(*args, **kwargs):\n        return fn(*args, **kwargs)\n    return wrapper',
        },
      ],
    },
    {
      id: 'recursion',
      title: 'Recursion, Memoization & Backtracking',
      color: '#2B6CB0',
      description: 'Base cases, call stack depth, dynamic programming, and divide-and-conquer.',
      items: [
        {
          key: 'base case + @lru_cache',
          label: 'Safe Recursive Design',
          summary: 'Always define a terminating base case and shrink the problem toward it each call.',
          details: [
            { name: '@functools.lru_cache', values: 'memoization', note: 'Cache overlapping subproblems in O(1).' },
            { name: 'backtracking', values: 'choose -> explore -> undo', note: 'Search combinations and permutations cleanly.' },
          ],
          example: 'from functools import lru_cache\n\n@lru_cache(maxsize=None)\ndef fib(n: int) -> int:\n    return n if n < 2 else fib(n - 1) + fib(n - 2)',
        },
      ],
    },
  ],
};

const APIS_DATA_MIND_MAP: MindMapConfig = {
  id: 'apis_data',
  rootTitle: 'APIs & Stdlib Data Types',
  title: 'Stdlib Data Types & HTTP APIs Mind Map',
  buttonLabel: 'APIs & Data Types Mind Map',
  shortLabel: 'APIs & Data Map',
  tooltip: 'Interactive reference for Decimal, collections, datetime, HTTP requests, and JSON search',
  detailSectionLabel: 'Key Tools',
  theme: {
    accent: '#0284C7',
    accentBorder: '#0369A1',
    codeBg: '#F0F9FF',
    codeText: '#0369A1',
    codeBorder: '#BAE6FD',
    palette: ['#0284C7', '#0F766E', '#D97706', '#7C3AED'],
  },
  categories: [
    {
      id: 'numeric-binary',
      title: 'Binary & Exact Numeric Types',
      color: '#0284C7',
      description: 'bytes, bytearray, math.isclose, and Decimal.',
      items: [
        {
          key: 'Decimal & bytes',
          label: 'Precision & Raw Bytes',
          summary: 'Use Decimal for money and bytes/bytearray for UTF-8 and binary buffers.',
          details: [
            { name: 'Decimal("0.1") + Decimal("0.2")', values: 'exact base-10', note: 'Avoid binary floating-point rounding drift.' },
            { name: 'text.encode("utf-8")', values: 'str -> bytes', note: 'Convert text explicitly at I/O boundaries.' },
          ],
          example: 'from decimal import Decimal\nprint(Decimal("0.10") + Decimal("0.20"))',
        },
      ],
    },
    {
      id: 'collections-datetime',
      title: 'collections & datetime',
      color: '#0F766E',
      description: 'Specialized containers and calendar arithmetic.',
      items: [
        {
          key: 'Counter / defaultdict / deque',
          label: 'Everyday Data Containers',
          summary: 'Count items, group records, and push/pop queues in O(1).',
          details: [
            { name: 'Counter.most_common(k)', values: 'frequencies', note: 'Rank top-k occurrences in one call.' },
            { name: 'deque(maxlen=n)', values: 'ring buffer', note: 'Fast appendleft() and popleft().' },
            { name: 'date + timedelta(days=n)', values: 'ISO dates', note: 'Compute due dates and durations safely.' },
          ],
          example: 'from collections import Counter\nprint(Counter(["py", "go", "py"]).most_common(1))',
        },
      ],
    },
    {
      id: 'http-apis',
      title: 'HTTP APIs & JSON Responses',
      color: '#D97706',
      description: 'HTTP verbs, status codes, timeouts, and JSON decoding.',
      items: [
        {
          key: 'GET / POST & status_code',
          label: 'Defensive API Clients',
          summary: 'Check status codes, pass explicit timeouts, and guard JSON decoding.',
          details: [
            { name: '2xx / 4xx / 5xx', values: 'status classes', note: 'Distinguish success, client errors, and retryable server failures.' },
            { name: 'response.json()', values: 'JSON decode', note: 'Catch decoding errors on non-JSON error pages.' },
          ],
          example: 'url = "https://haydermuhib.me/api/tracks"\n# Always check status_code == 200 before reading JSON keys',
        },
      ],
    },
  ],
};

const MODERN_CRAFT_MIND_MAP: MindMapConfig = {
  id: 'modern_craft',
  rootTitle: 'Modern Python & Engineering Craft',
  title: 'Modern Python, Clean Code & Interview Mind Map',
  buttonLabel: 'Modern Python & Craft Mind Map',
  shortLabel: 'Modern Python Map',
  tooltip: 'Interactive reference for generators, dataclasses, typing, asyncio, SOLID, and interview patterns',
  detailSectionLabel: 'Key Practices',
  theme: {
    accent: '#2B6CB0',
    accentBorder: '#1E4E8C',
    codeBg: '#EFF6FF',
    codeText: '#1E40AF',
    codeBorder: '#BFDBFE',
    palette: ['#2B6CB0', '#7C3AED', '#059669', '#D97706', '#DC2626'],
  },
  categories: [
    {
      id: 'generators-pathlib',
      title: 'Generators, Context Managers & pathlib',
      color: '#059669',
      description: 'Streaming pipelines, @contextmanager, and object-oriented paths.',
      items: [
        {
          key: 'yield & @contextmanager & Path',
          label: 'Resource-Safe Streams',
          summary: 'Stream items lazily with yield and join paths cleanly with Path / "file.py".',
          details: [
            { name: 'yield from subgen', values: 'delegation', note: 'Flatten nested generators cleanly.' },
            { name: 'Path.read_text(encoding="utf-8")', values: 'pathlib', note: 'Cross-platform file operations without string concatenation.' },
          ],
          example: 'from pathlib import PurePosixPath\nprint(PurePosixPath("/var/log/app.log").name)',
        },
      ],
    },
    {
      id: 'typing-dataclasses',
      title: 'Type Hints & Dataclasses',
      color: '#2B6CB0',
      description: 'Modern 3.10+ type annotations and immutable data records.',
      items: [
        {
          key: '@dataclass(frozen=True) & X | None',
          label: 'Typed Data Models',
          summary: 'Eliminate boilerplate __init__/__repr__/__eq__ while keeping models immutable.',
          details: [
            { name: 'Protocol', values: 'structural typing', note: 'Type duck-typed interfaces without inheritance.' },
            { name: 'list[T] / dict[K, V]', values: 'PEP 585', note: 'Use built-in generic syntax directly.' },
          ],
          example: 'from dataclasses import dataclass\n\n@dataclass(frozen=True)\nclass Release:\n    version: str\n    notes: tuple[str, ...]',
        },
      ],
    },
    {
      id: 'testing-async',
      title: 'Testing, Logging & Async',
      color: '#7C3AED',
      description: 'unittest assertions, structured logging, and asyncio concurrency.',
      items: [
        {
          key: 'unittest & asyncio.gather',
          label: 'Verification & Concurrency',
          summary: 'Verify edge cases with unittest and run I/O coroutines concurrently.',
          details: [
            { name: 'async def / await', values: 'coroutines', note: 'Yield control during I/O waits.' },
            { name: 'logging.getLogger(__name__)', values: 'structured logs', note: 'Replace stray print() calls with log levels.' },
          ],
          example: 'import asyncio\n\nasync def ping(name: str) -> str:\n    await asyncio.sleep(0)\n    return f"{name}: UP"',
        },
      ],
    },
    {
      id: 'solid-interviews',
      title: 'SOLID & Interview Algorithms',
      color: '#D97706',
      description: 'Clean architecture principles and core complexity patterns.',
      items: [
        {
          key: 'SOLID & O(1) / O(n log n)',
          label: 'Architecture & Problem Solving',
          summary: 'Keep classes focused, inject dependencies, and pick optimal data structures.',
          details: [
            { name: 'SRP / OCP / DIP', values: 'SOLID', note: 'Small focused classes that depend on contracts, not concrete details.' },
            { name: 'Hash Map / Two Pointers / LRU', values: 'interview patterns', note: 'Reduce O(n^2) loops to O(n) or O(1) lookups.' },
          ],
          example: 'from collections import OrderedDict\n# OrderedDict gives O(1) move_to_end() and popitem(last=False) for LRU caches',
        },
      ],
    },
  ],
};

export function getMindMapForModule(levelId: string, trackId: string): MindMapConfig {
  const id = `${levelId} ${trackId}`.toLowerCase();

  if (
    id.includes('level_2') ||
    id.includes('collections_and_logic') ||
    id.includes('dictionar') ||
    id.includes('sets') ||
    id.includes('comprehension')
  ) {
    return COLLECTIONS_MIND_MAP;
  }

  if (id.includes('oop') || id.includes('branch_d')) {
    return OOP_MIND_MAP;
  }

  if (
    id.includes('level_4') ||
    id.includes('exception') ||
    id.includes('file_handling') ||
    id.includes('stdlib_essentials') ||
    id.includes('py_json') ||
    id.includes('regex')
  ) {
    return ESSENTIALS_MIND_MAP;
  }

  if (
    id.includes('branch_b') ||
    id.includes('lambda') ||
    id.includes('iterator') ||
    id.includes('decorator') ||
    id.includes('recursion')
  ) {
    return FUNCTIONAL_MIND_MAP;
  }

  if (
    id.includes('branch_c') ||
    id.includes('http_apis') ||
    id.includes('stdlib_types') ||
    id.includes('json_search')
  ) {
    return APIS_DATA_MIND_MAP;
  }

  if (
    id.includes('branch_e') ||
    id.includes('branch_f') ||
    id.includes('branch_g') ||
    id.includes('modern') ||
    id.includes('clean_code') ||
    id.includes('interview')
  ) {
    return MODERN_CRAFT_MIND_MAP;
  }

  return FUNDAMENTALS_MIND_MAP;
}
