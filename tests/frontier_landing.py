"""Land a late arrival through public HTTP with its own session."""


def land(client, base, *, join_timeout=30_000):
    def send(command=None):
        path = '/api/join' if command is None else '/api/order'
        result = client.post(base+path, timeout=join_timeout if command is None else 30_000,
                             headers={'X-Ants-Region':'home'},
                             data={} if command is None else dict(command, key=state['me']['orderKey']))
        assert result.ok, result.text()
        return result.json()

    state = send()
    for action in ['forage','defend','defend','nurse','nurse','nurse']:
        state = send(dict(type='yard', action=action))
    state = send(dict(type='found', to=state['me']['landing']['id']))
    return send(dict(type='outpost', enabled=True))['me']['id']
