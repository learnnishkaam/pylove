import asyncio


class _SyncYield:
    def __init__(self, delay=0, result=None):
        self.delay = delay
        self.result = result

    def __await__(self):
        yield self
        return self.result


class _GatherYield:
    def __init__(self, coros, return_exceptions=False):
        self.coros = coros
        self.return_exceptions = return_exceptions

    def __await__(self):
        res = yield self
        return res


def _close_remaining(coros, start_index):
    for item in coros[start_index:]:
        close_fn = getattr(item, "close", None)
        if callable(close_fn):
            close_fn()


def _drive_coro(coro):
    stack = [coro]
    send_val = None
    throw_exc = None
    while stack:
        top = stack[-1]
        try:
            if throw_exc is not None:
                exc = throw_exc
                throw_exc = None
                yielded = top.throw(exc)
            else:
                yielded = top.send(send_val)
                send_val = None
        except StopIteration as stop:
            stack.pop()
            send_val = stop.value
            continue
        except Exception as exc:
            stack.pop()
            if not stack:
                raise
            throw_exc = exc
            continue

        if isinstance(yielded, _SyncYield):
            send_val = yielded.result
        elif isinstance(yielded, _GatherYield):
            results = []
            for idx, item in enumerate(yielded.coros):
                try:
                    results.append(_drive_coro(item))
                except Exception as exc:
                    if yielded.return_exceptions:
                        results.append(exc)
                    else:
                        _close_remaining(yielded.coros, idx + 1)
                        throw_exc = exc
                        break
            if throw_exc is None:
                send_val = results
        elif hasattr(yielded, "send"):
            stack.append(yielded)
        else:
            send_val = None
    return send_val


def install():
    if getattr(asyncio, "_pylove_patched", False):
        return

    _orig_sleep = asyncio.sleep
    _orig_gather = asyncio.gather
    _orig_wait_for = asyncio.wait_for

    def _pylove_sleep(delay, result=None):
        if getattr(asyncio, "_pylove_sync_mode", False):
            return _SyncYield(delay, result)
        return _orig_sleep(delay, result=result)

    def _pylove_gather(*coros_or_futures, return_exceptions=False):
        if getattr(asyncio, "_pylove_sync_mode", False):
            return _GatherYield(list(coros_or_futures), return_exceptions=return_exceptions)
        return _orig_gather(*coros_or_futures, return_exceptions=return_exceptions)

    def _pylove_wait_for(fut, timeout):
        if getattr(asyncio, "_pylove_sync_mode", False):
            if timeout is not None and timeout <= 0:
                close_fn = getattr(fut, "close", None)
                if callable(close_fn):
                    close_fn()
                raise asyncio.TimeoutError()
            return fut
        return _orig_wait_for(fut, timeout)

    def _pylove_run(main, *, debug=None, loop_factory=None):
        del debug, loop_factory
        prev = getattr(asyncio, "_pylove_sync_mode", False)
        asyncio._pylove_sync_mode = True
        try:
            return _drive_coro(main)
        finally:
            asyncio._pylove_sync_mode = prev

    asyncio.sleep = _pylove_sleep
    asyncio.gather = _pylove_gather
    asyncio.wait_for = _pylove_wait_for
    asyncio.run = _pylove_run
    asyncio._pylove_patched = True
