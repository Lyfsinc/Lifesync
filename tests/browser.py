"""Local production build checks. All account and journal records are simulated."""
from playwright.sync_api import sync_playwright
import os, datetime
errors = []
pw = sync_playwright().start()
b = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
local = 'http://127.0.0.1:4194'

def page(w=390, h=844, sw=False):
    c = b.new_context(viewport=dict(width=w, height=h), service_workers='allow' if sw else 'block')
    p = c.new_page()
    p.on('pageerror', lambda e: errors.append(str(e)))
    p.add_init_script('localStorage.setItem(\'lifesync-world11\',JSON.stringify({access_token:"fixture",refresh_token:"fixture",expires_at:Math.floor(Date.now()/1000)+3600,token_type:\'bearer\',user:{id:\'tester\'}}))')
    c.route('**/rest/v1/rpc/lifesync', lambda r: r.fulfill(json={'admin': True, 'seat': 1, 'settings': None}))
    return p
p = page()
for route in ['/', '/pricing', '/demo', '/demo#profile', '/demo#history', '/demo#performance', '/demo#settings', '/demo#rewards', '/admin/demo', '/forgot', '/privacy', '/reset']:
    p.goto(local + route)
    p.wait_for_timeout(450)
    assert 'Welcome back.' not in p.locator('body').inner_text()
    for w, h in [(280, 653), (320, 568), (360, 740), (390, 844), (414, 896), (568, 320), (740, 360), (768, 1024), (820, 1180), (912, 600), (1024, 768), (1280, 720), (1440, 900), (1920, 1080), (2560, 1080), (3840, 2160), (667, 375), (375, 667)]:
        p.set_viewport_size(dict(width=w, height=h))
        p.wait_for_timeout(80)
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1'), (route, w, h)
p.context.close()
p = page(390, 844, True)
p.set_default_timeout(14500)
c = p.context
today = (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=5.5)).date().isoformat()
me = {'uid': 'tester', 'seat': 2, 'settings': None, 'name': '', 'profile': dict(name='Taylor', mode='Standard', goals=['Movement', 'Sleep'], habits=['Read'], steps=8000, glass=250, water=2000, active=30, sleep=8), 'log': {}, 'imports': {}, 'rev': 1, 'settingsRev': 0, 'revisions': {}, 'alias': '', 'awards': [], 'plan': 'Free'}

def handle(r):
    d = r.request.post_data_json
    req = d['request']
    a = req['action']
    out = {}
    if a == 'load':
        out = me
    if a == 'entry':
        me['log'][req['day']] = req['data']
        me['revisions'][req['day']] = req['rev'] + 1
        out = {'rev': req['rev'] + 1}
    if a == 'settings':
        me['settings'] = req['settings']
        me['settingsRev'] += 1
        out = {'rev': me['settingsRev'], 'settings': me['settings']}
    if a == 'importFile':
        me['imports']['file'] = req['rows']
    if a == 'plan':
        me['plan'] = req['plan']
    r.fulfill(json=out)
c.route('**/rest/v1/rpc/lifesync', handle)
c.route('**/functions/v1/lifesync-connect', lambda r: r.fulfill(json={'ready': False}))

def press(label):
    p.get_by_role('button', name=label, exact=True).first.click()

def see(what):
    p.get_by_text(what, exact=False).first.wait_for()
p.goto(local + '/app')
try:
    see('Hello, Taylor')
    p.wait_for_function('!!navigator.serviceWorker.controller')
    print('installed', flush=True)
    assert not p.evaluate('async()=> (await Promise.all((await caches.keys()).map(async k=> (await (await caches.open(k)).keys()).map(x=>x.url)))).flat().filter(s=>s.includes("supabase")||s.includes("api/"))')
    press('Settings')
    press('Dark')
    press('Teal')
    p.wait_for_timeout(400)
    assert p.locator('html').get_attribute('data-color') == 'Teal'
    assert p.locator('html').get_attribute('data-theme') == 'dark'
    p.locator('.widgetControl button').nth(3).click()
    p.locator('.widgetControl button').nth(4).click()
    p.wait_for_timeout(350)
    assert me['settings']['widgets'][-1] == 'active'
    press('Today')
    see('Active time')
    print('theme widgets OK', flush=True)
    press('+250 ml')
    p.wait_for_timeout(350)
    assert me['log'][today]['water'] == 250
    c.set_offline(True)
    see('Offline · entries')
    press('+250 ml')
    see('1 pending')
    assert me['log'][today]['water'] == 250
    window_id = p.evaluate("performance.timeOrigin")
    c.set_offline(False)
    see('Offline edits synced')
    assert p.evaluate("performance.timeOrigin") == window_id
    assert me['log'][today]['water'] == 500
    print('offline replay OK', flush=True)
    c.set_offline(True)
    see("Offline · entries")
    p.wait_for_function("!navigator.onLine")
    p.reload()
    see("You're offline")
    p.locator('textarea').fill('3333 steps, mood 4')
    press('Save offline')
    see('Encrypted draft')
    c.set_offline(False)
    see('Hello, Taylor')
    see('Offline edits synced')
    assert me['log'][today]['steps'] == 3333
    print('offline cold start OK', flush=True)
    c.set_offline(True)
    see('Offline · entries')
    press('+250 ml')
    see('1 pending')
    me['log'][today]['water'] = 1250
    c.set_offline(False)
    see('Keep online')
    press('Keep online')
    p.locator(".syncBanner").wait_for(state="detached")
    assert me['log'][today]['water'] == 1250
    print('conflict resolution OK', flush=True)
    press('Profile')
    see('Connected data')
    p.locator('input[type=file]').set_input_files(dict(name='activity.csv', mimeType='text/csv', buffer=('date,steps,distance,active\n' + today + ',6000,6,92').encode()))
    press('Import totals')
    p.wait_for_timeout(1100)
    see('Clear 1 imported file days')
    press('Today')
    see('3,333')
    see('92')
    press('+250 ml')
    p.wait_for_timeout(320)
    assert 'active' not in me['log'][today] and me['log'][today]['steps'] == 3333
    print('file precedence OK', flush=True)
    p.goto(local + '/pricing')
    press('Annual')
    see('₹799')
    see('₹1,499')
    p.get_by_role('link', name='Choose Plus').click()
    see('Save preference')
    press('Save preference')
    p.wait_for_timeout(400)
    assert me['plan'] == 'Plus Annual'
    assert not errors, errors
    print('annual pricing + preference OK', flush=True)
except Exception as e:
    print('URL', p.url, p.locator('body').inner_text()[:490], flush=True)
    raise
finally:
    b.close()
