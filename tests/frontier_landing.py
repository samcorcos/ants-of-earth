"""Land a late arrival through public HTTP with its own session."""
from time import monotonic


def land(client, base, *, first_after_day=False):
    def send(command=None):
        path = '/api/join' if command is None else '/api/order'
        result = client.post(base+path, timeout=240_000 if first_after_day and command is None else 30_000,
                             headers={'X-Ants-Region':'home'},
                             data={} if command is None else dict(command, key=state['me']['orderKey']))
        assert result.ok, result.text()
        return result.json()

    # Only the very first request settles 24 hours of offline AI. Keep
    # its wall cost separate from choosing a charter and walking the yard.
    start = monotonic()
    state = send()
    if first_after_day:
        print(f'24h cold join took {monotonic()-start:.2f} wall seconds', flush=True)
    for action in ['forage','defend','defend','nurse','nurse','nurse']:
        state = send(dict(type='yard', action=action))
    state = send(dict(type='found', to=state['me']['landing']['id']))
    return send(dict(type='outpost', enabled=True))['me']['id']
