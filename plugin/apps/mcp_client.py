"""A small MCP client pool: one persistent session per server, on one private asyncio loop thread.

The plugin is an MCP Apps *host* for the room, so it connects to the owner's MCP servers itself:
Hermes registers MCP tools for the model, but does not read ``ui://`` resources or let a View call
app-only tools. Sessions advertise the ``io.modelcontextprotocol/ui`` extension. Every result leaves
here as plain JSON (``_meta`` keys by their wire names).
"""
from __future__ import annotations

import asyncio
import concurrent.futures
import contextlib
import logging
import os
import re
import threading
from typing import Any, Callable, Optional

logger = logging.getLogger(__name__)

EXTENSION_ID = "io.modelcontextprotocol/ui"
APP_MIME = "text/html;profile=mcp-app"
CONNECT_TIMEOUT = 60.0
CALL_TIMEOUT = 120.0
_ENV_REF = re.compile(r"\$\{(?:env:)?([A-Za-z_][A-Za-z0-9_]*)\}")


class McpError(RuntimeError):
    """A server could not be reached or answered with an error. ``str`` never holds secrets."""


def _expand(value: Any, environ: dict) -> Any:
    """``${VAR}`` / ``${env:VAR}`` as Hermes resolves them (process environment only; unset stays literal)."""
    if isinstance(value, str):
        return _ENV_REF.sub(lambda m: environ.get(m.group(1), m.group(0)), value)
    if isinstance(value, list):
        return [_expand(v, environ) for v in value]
    if isinstance(value, dict):
        return {k: _expand(v, environ) for k, v in value.items()}
    return value


def _dump(obj: Any) -> Any:
    if hasattr(obj, "model_dump"):
        return obj.model_dump(by_alias=True, exclude_none=True, mode="json")
    return obj


class _Session:
    def __init__(self, name: str, config: dict):
        self.name, self.config = name, config
        self.stack: Optional[contextlib.AsyncExitStack] = None
        self.session = None
        self.lock = asyncio.Lock()

    async def open(self):
        from mcp import ClientSession

        config = _expand(self.config, dict(os.environ))
        stack = contextlib.AsyncExitStack()
        try:
            if config.get("command"):
                from mcp.client.stdio import StdioServerParameters, stdio_client

                env = config.get("env") or {}
                params = StdioServerParameters(command=str(config["command"]), args=[str(a) for a in config.get("args") or []],
                                               env={**_base_env(), **{str(k): str(v) for k, v in env.items()}},
                                               cwd=config.get("cwd") or None)
                read, write = await stack.enter_async_context(stdio_client(params))
            elif config.get("url"):
                read, write = await self._http(stack, config)
            else:
                raise McpError(f"MCP server {self.name!r} has neither command nor url")
            kwargs = {"extensions": {EXTENSION_ID: {"mimeTypes": [APP_MIME]}}}
            try:
                session = ClientSession(read, write, **kwargs)
            except TypeError:  # older SDKs: no extension negotiation
                session = ClientSession(read, write)
            self.session = await stack.enter_async_context(session)
            await asyncio.wait_for(self.session.initialize(), float(config.get("connect_timeout") or CONNECT_TIMEOUT))
        except BaseException:
            await stack.aclose()
            raise
        self.stack = stack

    async def _http(self, stack, config):
        if config.get("auth"):
            raise McpError(f"MCP server {self.name!r} uses auth={config['auth']!r}; Ripple cannot reuse Hermes's OAuth "
                           "tokens yet, so it is not available as an app")
        if config.get("transport") == "sse":
            from mcp.client.sse import sse_client
            streams = await stack.enter_async_context(sse_client(config["url"], headers=config.get("headers") or None))
            return streams[0], streams[1]
        from mcp.client import streamable_http as http
        opener = getattr(http, "streamable_http_client", None) or getattr(http, "streamablehttp_client")
        try:
            streams = await stack.enter_async_context(opener(config["url"], headers=config.get("headers") or None))
        except TypeError:
            streams = await stack.enter_async_context(opener(config["url"]))
        return streams[0], streams[1]

    async def close(self):
        if self.stack:
            with contextlib.suppress(BaseException):
                await self.stack.aclose()
        self.stack = self.session = None


def _base_env() -> dict:
    keep = ("PATH", "HOME", "LANG", "LC_ALL", "TERM", "USER", "LOGNAME", "SHELL", "TMPDIR", "SYSTEMROOT")
    return {k: os.environ[k] for k in keep if k in os.environ}


class McpPool:
    """``servers()`` returns ``{name: config}`` (Hermes ``mcp_servers`` shape) and is read on every call."""

    def __init__(self, servers: Callable[[], dict]):
        self.servers = servers
        self._loop: Optional[asyncio.AbstractEventLoop] = None
        self._thread: Optional[threading.Thread] = None
        self._sessions: dict[str, _Session] = {}
        self._start_lock = threading.Lock()

    def _ensure_loop(self) -> asyncio.AbstractEventLoop:
        with self._start_lock:
            if self._loop is None or not self._thread or not self._thread.is_alive():
                loop = asyncio.new_event_loop()
                ready = threading.Event()

                def run():
                    asyncio.set_event_loop(loop)
                    loop.call_soon(ready.set)
                    loop.run_forever()

                self._thread = threading.Thread(target=run, name="hermes-ripple-mcp", daemon=True)
                self._thread.start()
                ready.wait(5)
                self._loop = loop
            return self._loop

    def _run(self, coro, timeout: float):
        future = asyncio.run_coroutine_threadsafe(coro, self._ensure_loop())
        try:
            return future.result(timeout=timeout)
        except concurrent.futures.TimeoutError:
            future.cancel()
            raise McpError("the MCP server did not answer in time") from None

    async def _session(self, name: str):
        config = (self.servers() or {}).get(name)
        if not isinstance(config, dict) or config.get("enabled") is False:
            raise McpError(f"no enabled MCP server named {name!r}")
        current = self._sessions.get(name)
        if current and current.config == config and current.session is not None:
            return current
        if current:
            await current.close()
        fresh = _Session(name, config)
        try:
            await fresh.open()
        except McpError:
            raise
        except BaseException as exc:
            logger.warning("hermes-ripple: cannot connect to MCP server %s (%s)", name, type(exc).__name__)
            raise McpError(f"cannot connect to MCP server {name!r} ({type(exc).__name__})") from None
        self._sessions[name] = fresh
        return fresh

    async def _do(self, name: str, op: Callable, retry: bool = True):
        holder = await self._session(name)
        async with holder.lock:
            try:
                return await op(holder.session)
            except McpError:
                raise
            except Exception as exc:
                await holder.close()
                self._sessions.pop(name, None)
                if not retry:  # a write may already have happened: never run it twice
                    raise McpError(f"MCP server {name!r} failed ({type(exc).__name__}); not retried") from None
                # One reconnect for a dropped stdio child or an expired HTTP session (reads only).
                logger.info("hermes-ripple: MCP %s: %s; reconnecting once", name, type(exc).__name__)
        holder = await self._session(name)
        async with holder.lock:
            try:
                return await op(holder.session)
            except Exception as exc:
                raise McpError(f"MCP server {name!r} failed ({type(exc).__name__})") from None

    def list_tools(self, name: str) -> list[dict]:
        async def op(session):
            tools, cursor = [], None
            for _ in range(50):
                page = await (session.list_tools(cursor=cursor) if cursor else session.list_tools())
                tools += [_dump(t) for t in page.tools]
                cursor = getattr(page, "nextCursor", None) or getattr(page, "next_cursor", None)
                if not cursor:
                    break
            return tools
        return self._run(self._do(name, op), CONNECT_TIMEOUT + 30)

    def read_resource(self, name: str, uri: str) -> dict:
        async def op(session):
            return _dump(await session.read_resource(uri))
        return self._run(self._do(name, op), CALL_TIMEOUT)

    def call_tool(self, name: str, tool: str, arguments: dict, timeout: float = CALL_TIMEOUT,
                  read_only: bool = False) -> dict:
        async def op(session):
            return _dump(await session.call_tool(tool, arguments))
        return self._run(self._do(name, op, retry=read_only), timeout + 5)

    def close(self) -> None:
        loop = self._loop
        if loop is None or not loop.is_running():
            return

        async def shutdown():
            for holder in list(self._sessions.values()):
                await holder.close()
            self._sessions.clear()

        with contextlib.suppress(Exception):
            asyncio.run_coroutine_threadsafe(shutdown(), loop).result(10)
        loop.call_soon_threadsafe(loop.stop)
        if self._thread:
            self._thread.join(5)
        self._loop = None
