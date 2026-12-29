"""Read-only, separately reviewed, one-time exact repository transition gate."""
import json
from pathlib import Path

HERE=Path(__file__).resolve().parent
SEAL=json.loads((HERE/'transition-seal.json').read_text())
CFG='.mina/publication.json'

def authorized_transition(before,after):
    # A content PR must rely on the already-reviewed gate, not change it.
    for k in SEAL['guards']:
        if not before.get(k) or before[k]!=after.get(k):return False
    changed={k for k in before.keys()|after.keys() if before.get(k)!=after.get(k)}
    if changed != set(SEAL['delta']):return False
    if CFG not in changed:return False
    # Each path and bytes are pinned to the independently-reviewed exact one-time diff.
    for k,pair in SEAL['delta'].items():
        if before.get(k)!=pair['before'] or after.get(k)!=pair['after']:return False
    old=SEAL['old_contract'];new=SEAL['new_contract']
    if old['analytics_mode']!='search-only' or new['analytics_mode']!='consent':return False
    if old.keys()-new.keys():return False
    permitted={'analytics_mode','required_files','required_repo_files','live_samples'}
    if any(old[k]!=new[k] for k in old if k not in permitted):return False
    if set(new)-set(old):return False
    for key in permitted-{'analytics_mode'}:
        if key in old and new[key][:len(old[key])]!=old[key]:return False
    return True

def self_test():
    gates={k:'reviewed' for k in SEAL['guards']}
    before=dict(gates)
    after=dict(gates)
    for k,pair in SEAL['delta'].items():
        if pair['before'] is not None:before[k]=pair['before']
        if pair['after'] is not None:after[k]=pair['after']
    assert authorized_transition(before,after)
    assert not authorized_transition(after,after),'one-time transition must be consumed'
    for k in SEAL['guards']:
        for altered in ({**after,k:'changed'},{x:v for x,v in after.items() if x!=k}):
            assert not authorized_transition(before,altered)
        assert not authorized_transition({x:v for x,v in before.items() if x!=k},after)
    for k in SEAL['delta']:
        assert not authorized_transition(before,{**after,k:'different'})
        assert not authorized_transition({**before,k:'different'},after)
    assert not authorized_transition(before,{**after,'other.html':'unaudited'})
    assert not authorized_transition({**before,'lost.html':'gone'},after)
    print('Exact one-time privacy contract transition: 1 allowed, missing/changed gates, repeated migration, wrong content/config, unrelated and removed paths rejected')
if __name__=='__main__':self_test()
