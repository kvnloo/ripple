"""ripple: Ripple as a Hermes plugin (docs/HERMES.md, docs/APPS.md).

One package, three halves:

- Room and apps (``bridge/``, ``service.py``): the Room bridge from hermes-meetings #15 (vendored at
  b0cb26f) registers its seven ``room_*`` tools unchanged; ``ripple_show``/``ripple_apps``/
  ``ripple_request_call`` put MCP Apps and ephemeral-ui cards on a shared room. Calls into an app from
  anyone in the room run only on this machine, under the owner's sharing and approval policy. Gated
  by ``owner_only``. Deliberately absent here: system prompt sections, ``pre_llm_call`` context and
  ``dispatch_tool``; room data reaches the model only as the result of a tool the agent called.
- The canvas (``canvas_tools.py``, ``canvas_server.py``, ``dashboard/``): the agent opens, splits and
  writes on the user's own Ripple canvas, and answers what is said there.
- The desktop half (``desktop/plugin.js``, built from canvas/src/hosts/desktop.tsx): widget, split
  widgets, fullscreen talk canvas, and ``::ripple`` cards in chat. Off until the user turns it on.
"""
from __future__ import annotations

from pathlib import Path

from . import canvas_tools, command
from .bridge.consent import HermesApprover
from .bridge.tools import TOOLS as ROOM_TOOLS
from .bridge.tools import TOOLSET as ROOM_TOOLSET
from .bridge.tools import make_handler as room_handler
from .service import TOOLS as RIPPLE_TOOLS
from .service import TOOLSET as RIPPLE_TOOLSET
from .service import RippleService
from .service import make_handler as ripple_handler

PLUGIN = "ripple"
SKILL = Path(__file__).with_name("skills") / "canvas" / "SKILL.md"


def register(ctx):
    def config(name, default=None):
        return ctx.get_config(name, default)

    def state_dir():
        from plugins.plugin_storage import plugin_data_dir
        return plugin_data_dir(PLUGIN)

    def session_cwd():
        resolve = getattr(ctx, "session_cwd", None)
        return (resolve() or "") if resolve else ""

    approver = HermesApprover()
    service = RippleService(config, approver, state_dir=state_dir, session_cwd=session_cwd)

    for tools, toolset, handler in ((ROOM_TOOLS, ROOM_TOOLSET, room_handler),
                                    (RIPPLE_TOOLS, RIPPLE_TOOLSET, ripple_handler)):
        for name, (description, parameters) in tools.items():
            ctx.register_tool(name=name, toolset=toolset, check_fn=service.enabled,
                              schema={"name": name, "description": description, "parameters": parameters},
                              handler=handler(service, name))
    ctx.register_hook("post_approval_response", approver.observe)
    ctx.register_hook("pre_tool_call", service.guard.pre_tool_call)
    canvas_tools.register(ctx)
    if hasattr(ctx, "register_skill"):
        ctx.register_skill("canvas", SKILL, description="Use when showing the user a Ripple canvas card inline: write ::ripple{card=\"<id>\"} on its own line.")
    ctx.register_cli_command(name="ripple", help="Ripple: open the canvas, join a room, apps",
                             setup_fn=command.setup, handler_fn=command.handler(config))
    if hasattr(ctx, "on_unload"):
        ctx.on_unload(service.stop)
    return service
