"""Exercise the registered publish handler and real RoomHub without a listening socket."""
import base64
import json
from unittest.mock import Mock

import pytest

from fakes import ORIGIN, PEER, ROOM
from hermes_room.rooms import Tab
from hermes_room.tools import make_handler


@pytest.fixture
def publisher(service_factory, monkeypatch):
    service = service_factory()
    monkeypatch.setattr(service, 'ensure_server', lambda: None)
    link = Mock()
    service.hub.attach(Tab(link, dict(roomId=ROOM, peerId=PEER, origin=ORIGIN, shell='own', v=0)))
    link.reset_mock()
    handler = make_handler(service, 'room_publish_artifact')

    def publish(**args):
        return json.loads(handler({'title': 'Results', **args}))

    return publish, link.send


@pytest.mark.parametrize('args', [{'html': ''}, {'html_path': ''}])
def test_empty_input_is_a_tool_error(publisher, args):
    publish, send = publisher
    assert not publish(**args)['ok']
    send.assert_not_called()


RUN = {'run': 'train <A>', 'source': 'rev & step', 'metrics': {'loss': 0}}


def test_experiment_revision_does_not_inherit_passing_checks(publisher):
    publish, send = publisher
    first = publish(experiment=RUN, checks=[{'name': 'measured', 'ok': True}], done=True)
    assert first['done'] and first['rev'] == 0
    second = publish(experiment={**RUN, 'metrics': {'loss': -0.25}}, cardId=first['cardId'])
    assert second['rev'] == 1 and second['cardId'] == first['cardId']
    assert not second['done'] and second['checks'] == '0/0'
    assert second['sha256'] != first['sha256']
    message = send.call_args.args[0]
    html = base64.b64decode(message['blobs'][second['sha256']]).decode()
    assert 'train &lt;A&gt;' in html and 'rev &amp; step' in html and '<td>-0.25</td>' in html
    assert message['card']['state'] == 'ghost'


@pytest.mark.parametrize('change', [
    {'run': ' '}, {'source': '\t'}, {'metrics': {' ': 1}}, {'metrics': {}},
    {'metrics': {'loss': float('nan')}}, {'metrics': {'loss': float('inf')}},
    {'metrics': {'loss': True}}, {'metrics': {'loss': '0.5'}},
    {'metrics': {str(i): i for i in range(51)}},
])
def test_bad_experiment_never_reaches_room(publisher, change):
    publish, send = publisher
    assert not publish(experiment={**RUN, **change})['ok']
    send.assert_not_called()


@pytest.mark.parametrize('extra', [{'html': ''}, {'html_path': ''}, {'html': '<html></html>'},
                                  {'done': True}, {'cardId': 'unknown'}])
def test_snapshot_does_not_bypass_artifact_rules(publisher, extra):
    publish, send = publisher
    assert not publish(experiment=RUN, **extra)['ok']
    send.assert_not_called()
