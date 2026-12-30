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
for route in ['/', '/pricing', '/demo', '/demo#profile', '/demo#coach','/demo#meals','/demo#weekly-plan','/demo#supplements','/demo#nutrition-trends','/demo#family', '/demo#history', '/demo#performance', '/demo#settings', '/demo#rewards', '/admin/demo', '/forgot', '/privacy', '/reset']:
    p.goto(local + route)
    p.wait_for_timeout(450)
    if route.startswith('/demo'): p.locator('.dashbar').wait_for()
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

award = {'title':'Fixture prize','month':'2026-10','name':'Tester','id':'sample','value':120,'receipt':'','claimed':None,'delivered':None}
def handle(r):
    d = r.request.post_data_json
    req = d['request']
    a = req['action']
    out = {}
    if a == 'check':
        out={'admin':True,'seat':1,'settings':me.get('settings')}
    if a == 'overview':
        out=dict(month=req['month'],users=[],receipts=[],income=[],candidates=[],winners=[],grants=[],budget=1000)
    if a == 'board':
        out=dict(rows=[],rank=0,points=0,count=0)
    if a == 'operations':
        out=dict(billing=[],sent=0,failed=0,assigned=1)
    if a in ['claims','claim','fulfill']:
        if a=='claim': award['claimed']=today
        if a=='fulfill':
            award['delivered']=today
            award['receipt']=req['receipt']
        out=[award]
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
c.route('**/functions/v1/lifesync-services', lambda r: r.fulfill(json={'mail': False,'plans':[]}))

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
    press('Meals')
    see('Indian kitchen')
    p.get_by_label('Food search').fill('இட்லி')
    p.locator('.foods17 .add17').first.click()
    press('Less Idli')
    press('Save · +75 kcal')
    p.wait_for_timeout(400)
    assert me['log'][today]['calories'] == 75 and 'Idli' in me['log'][today]['breakfast']
    press('Favourite Idli')
    p.wait_for_timeout(420)
    assert 'f0' in me['settings']['pantry']['stars']
    press('More Idli')
    press('Update plate')
    p.wait_for_timeout(470)
    assert me['log'][today]['calories']==150
    press('Save as recipe')
    p.locator('dialog [name="name"]').fill('Breakfast special')
    p.locator('dialog [name="yield"]').fill('2')
    p.locator('dialog .btn').last.click()
    see('Breakfast special')
    assert me['settings']['pantry']['custom'][0]['values']['calories']==75
    press('Diet & targets')
    p.locator('dialog select[name=diet]').select_option('Vegetarian')
    p.locator('dialog [name=protein]').fill('65')
    p.locator('dialog .btn').last.click()
    p.wait_for_timeout(400)
    assert me['settings']['pantry']['goals']['protein']==65
    press('Weekly plan')
    press('Fill week')
    press('Fill empty slots')
    p.wait_for_timeout(620)
    assert len(me['settings']['pantry']['menu'])==28
    press('Prep list')
    p.locator('dialog .tick17 input').first.check()
    p.keyboard.press('Escape')
    assert me['log'][today]['calories']==150
    press('Food diary')
    p.locator('.mealSlots button').nth(1).click()
    press('Use planned meal')
    p.locator('.plate17 .btn').click()
    p.wait_for_timeout(550)
    assert me['log'][today]['calories']>150
    print('favourites, editing, recipe yields and weekly prep OK')
    press('Supplements')
    press('Add supplement')
    p.locator('dialog [name=name]').fill('Test supplement')
    p.locator('dialog [name=amount]').fill('1 label serving')
    p.locator('dialog [name=stock]').fill('5')
    p.locator('dialog [name=notify]').check()
    p.locator('dialog .btn').last.click()
    press('Taken')
    see('4 servings left')
    assert me['settings']['reminders'][0]['routineId']
    press('Undo')
    see('5 servings left')
    press('Skipped')
    see('Skipped ·')
    assert 'Skipped' in me['log'][today]['suppChecks']
    press('Trends')
    see('Daily average')
    press('Protein')
    p.reload()
    see('Nutrition trends')
    press('Food diary')
    see('Indian kitchen')
    print('supplement schedule, inventory, undo and saved trends OK')
    press('Coach')
    see('Weekly routine')
    p.get_by_label('Session', exact=True).select_option('Strength')
    press('Save')
    p.wait_for_timeout(400)
    assert 'Strength' in me['settings']['weekPlan']
    press('Start')
    p.wait_for_timeout(1300)
    press('Pause')
    assert '04:' in p.locator('.timer16').inner_text()
    p.get_by_text('Completed offline?',exact=False).first.click()
    p.wait_for_timeout(500)
    assert me['log'][today]['active']==97 and me['log'][today]['coachSession']=='Strength · 5 min'
    print('meals, plan, timer and logging OK')
    p.goto(local+'/demo#family')
    p.get_by_label('Nickname').fill('Nila')
    p.get_by_label('Challenge', exact=True).fill('Evening walks')
    press('Create · Challenge')
    press('Check in · Today')
    see('Undo')
    press('Undo · Today')
    see('Check in')
    print('family check-in OK')
    for language in ['ta','hi','en']:
        p.locator('select[aria-label=Language]').first.select_option(language)
        for route in ['#coach','#meals','#family','#today']:
            p.goto(local+'/demo'+route)
            p.wait_for_timeout(130)
            for width in [280,390,768,1024,1440]:
                p.set_viewport_size(dict(width=width,height=830))
                p.wait_for_timeout(60)
                assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1'), (language,route,width)
            assert p.locator('html').get_attribute('lang')==language
    print('three languages OK')
    p.goto(local + '/pricing')
    press('Annual')
    see('₹799')
    see('₹1,499')
    p.get_by_role('link', name='Choose Plus').click()
    see('Save preference')
    press('Save preference')
    p.wait_for_timeout(400)
    assert me['plan'] == 'Plus Annual'
    p.goto(local+'/app#rewards')
    press('Claim reward')
    see('awaiting delivery')
    p.goto(local+'/admin')
    see('Launch readiness')
    p.goto(local+'/admin#revenue')
    see('Subscription sandbox')
    assert p.get_by_role('button',name='Create test checkout').is_disabled()
    p.goto(local+'/admin#rewards')
    p.get_by_label('Delivery reference').fill('TEST-101')
    p.once('dialog',lambda d:d.accept())
    press('Mark delivered')
    see('Delivered · TEST-101')
    p.goto(local+'/app#rewards')
    see('Delivered · TEST-101')
    print('admin readiness, checkout gate, reward fulfillment OK')
    assert not errors, errors
    print('annual pricing + preference OK', flush=True)
except Exception as e:
    print('URL', p.url, p.locator('body').inner_text()[:490], flush=True)
    raise
finally:
    b.close()
